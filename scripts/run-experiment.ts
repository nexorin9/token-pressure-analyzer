#!/usr/bin/env node

import { Command } from 'commander';
import dotenv from 'dotenv';
import { promptGenerator } from '../src/prompt-generator.js';
import { DataCollector, collectMultiplePrompts } from '../src/collector.js';
import { visualizeResults } from '../src/visualizer.js';
import { saveAnalysisResults } from '../src/analyzer.js';

dotenv.config();

const program = new Command();

program
  .name('run-experiment')
  .description('运行完整的 Token Pressure 实验')

  // 基础参数
  .option('-p, --prompt <text>', '基础提示词（用于生成变体）')
  .option('-f, --prompt-file <path>', '从文件读取基础提示词')
  .option('-m, --model <model>', 'LLM 模型（默认: gpt-4）', 'gpt-4')
  .option('-k, --max-tokens <number>', '最大生成 token 数（默认: 10）', '10')
  .option('-v, --verbose', '启用详细调试模式')

  // 变体生成参数
  .option('--variant-count <number>', '变体数量（默认: 5）', '5')
  .option('--no-synonyms', '禁用同义词替换')
  .option('--no-syntax', '禁用句式变换')
  .option('--no-tones', '禁用语气变换')

  // 输出参数
  .option('--output-dir <path>', '输出目录（默认: data/experiments）', 'data/experiments')
  .option('--no-visualize', '禁用可视化')
  .option('--no-report', '禁用生成实验报告')

  // 进度参数
  .option('--progress-interval <number>', '进度更新间隔（秒，默认: 10）', '10')

  .action(async (options) => {
    const verbose = options.verbose || false;
    const collector = new DataCollector(verbose);

    // 设置基础 prompt
    let basePrompt: string | null = null;

    // 从文件读取
    if (options.promptFile) {
      const fs = await import('fs/promises');
      basePrompt = await fs.readFile(options.promptFile, 'utf-8').catch(() => null);
      if (basePrompt) {
        console.log(`从文件读取提示词: ${options.promptFile}`);
      }
    }

    // 从命令行参数读取
    if (!basePrompt && options.prompt) {
      basePrompt = options.prompt;
    }

    // 如果没有提供 prompt，使用示例
    if (!basePrompt) {
      basePrompt = '请分析以下内容的语义压力';
      console.log('使用默认提示词: ' + basePrompt);
    }

    console.log('\n========================================');
    console.log('Token Pressure Analyzer - 实验开始');
    console.log('========================================\n');

    console.log(`基础提示词: ${basePrompt.substring(0, 60)}...`);
    console.log(`模型: ${options.model}`);
    console.log(`最大 tokens: ${options.maxTokens}`);
    console.log(`变体数量: ${options.variantCount}`);
    console.log(`详细模式: ${verbose}\n`);

    // 步骤 1: 生成 prompt 变体
    console.log('步骤 1: 生成 prompt 变体...');
    const variants = promptGenerator.generateAllVariants(basePrompt, {
      maxTotal: parseInt(options.variantCount, 10),
    });
    console.log(`  生成了 ${variants.length} 个变体\n`);

    // 步骤 2: 保存变体
    console.log('步骤 2: 保存 prompt 变体...');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const promptOutputDir = `${options.outputDir}/prompts`;
    const promptFilePath = `${promptOutputDir}/variants-${timestamp}.txt`;
    console.log(`  保存到: ${promptFilePath}\n`);

    // 步骤 3: 收集数据
    console.log('步骤 3: 收集 Token 概率数据...');
    console.log(`  处理 ${variants.length} 个 prompts...\n`);

    const startTime = Date.now();
    const results = await collectMultiplePrompts(
      variants,
      options.model,
      parseInt(options.maxTokens, 10),
      verbose
    );
    const CollectTime = Date.now() - startTime;

    console.log(`\n数据收集完成: ${CollectTime / 1000} 秒\n`);

    // 步骤 4: 保存原始数据
    console.log('步骤 4: 保存原始数据...');
    const rawOutputDir = `${options.outputDir}/raw`;
    const rawFilePath = `${rawOutputDir}/raw-data-${timestamp}.json`;
    await collector.saveRawData(results, 'raw-data', rawOutputDir);
    console.log(`  保存到: ${rawFilePath}\n`);

    // 步骤 5: 保存分析结果
    console.log('步骤 5: 保存分析结果...');
    const analysisOutputDir = `${options.outputDir}/analysis`;
    const analysisFilePath = `${analysisOutputDir}/metrics-${timestamp}.json`;
    await collector.saveAnalysisResults(results, 'metrics', analysisOutputDir);
    console.log(`  保存到: ${analysisFilePath}\n`);

    // 步骤 6: 保存 CSV
    console.log('步骤 6: 导出 CSV...');
    const csvOutputDir = `${options.outputDir}/csv`;
    const csvFilePath = `${csvOutputDir}/metrics-${timestamp}.csv`;
    await collector.saveCSV(results, 'metrics', csvOutputDir);
    console.log(`  保存到: ${csvFilePath}\n`);

    // 步骤 7: 生成实验报告
    if (options.report !== false) {
      console.log('步骤 7: 生成实验报告...');
      const reportOutputDir = `${options.outputDir}/reports`;
      const reportFilePath = `${reportOutputDir}/report-${timestamp}.md`;
      await collector.saveReport(results, 'report', reportOutputDir);
      console.log(`  保存到: ${reportFilePath}\n`);
    }

    // 步骤 8: 生成可视化
    if (options.visualize !== false) {
      console.log('步骤 8: 生成可视化图表...');
      const vizOutputDir = `${options.outputDir}/visualizations`;
      const { entropyTrend, top5Comparison, heatmap } = await visualizeResults(
        results,
        verbose
      );
      console.log(`  熵值趋势图: ${entropyTrend}`);
      console.log(`  Top-5 对比图: ${top5Comparison}`);
      console.log(`  热力图: ${heatmap}\n`);
    }

    // 完成统计
    const totalTime = Date.now() - startTime;
    console.log('\n========================================');
    console.log('实验完成!');
    console.log('========================================');
    console.log(`总耗时: ${totalTime / 1000} 秒`);
    console.log(`成功处理: ${results.length} 个 prompts`);
    console.log(`平均耗时: ${(totalTime / results.length / 1000).toFixed(2)} 秒/prompt`);

    // 输出摘要统计
    console.log('\n摘要统计:');
    const entropies = results.map((r) => r.analysis.entropy);
    const giniValues = results.map((r) => r.analysis.gini);
    const confidenceValues = results.map((r) => r.analysis.confidenceScore);

    const mean = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;
    const std = (arr: number[], meanVal: number) =>
      Math.sqrt(mean(arr.map((x) => Math.pow(x - meanVal, 2))));

    console.log(`  熵值: ${mean(entropies).toFixed(4)} ± ${std(entropies, mean(entropies)).toFixed(4)}`);
    console.log(`  Gini: ${mean(giniValues).toFixed(4)} ± ${std(giniValues, mean(giniValues)).toFixed(4)}`);
    console.log(`  信心度: ${mean(confidenceValues).toFixed(4)} ± ${std(confidenceValues, mean(confidenceValues)).toFixed(4)}`);

    // 如果有实验失败，显示警告
    const failed = results.filter((r) => !r.llmResult).length;
    if (failed > 0) {
      console.log(`\n警告: ${failed} 个 prompts 处理失败`);
    }

    console.log(`\n所有输出保存在: ${options.outputDir}/`);
  });

// 解析命令行参数
program.parse();
