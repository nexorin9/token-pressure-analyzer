import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateWithLogprobs } from './llm.js';
import { analyzeTokenProb, calculateEntropy, calculateGini, calculateTopKConsistency, calculateConfidenceScore, calculateTop1Probability, AnalysisResult } from './analyzer.js';
import { PromptGenerator } from './prompt-generator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * 数据收集器
 */
export class DataCollector {
  private promptGenerator: PromptGenerator;
  private results: CollectionResult[] = [];
  private verbose: boolean;

  constructor(verbose: boolean = false) {
    this.promptGenerator = new PromptGenerator();
    this.verbose = verbose;
  }

  /**
   * 收集单个 prompt 的数据
   */
  async collectPromptData(
    prompt: string,
    model: string = 'gpt-4',
    maxTokens: number = 10
  ): Promise<CollectionResult> {
    if (this.verbose) {
      console.log(`收集数据: ${prompt.substring(0, 50)}...`);
    }

    // 生成响应
    const llmResult = await generateWithLogprobs(prompt, model, maxTokens);

    // 分析数据
    const analysis = this.analyzeTokens(llmResult.tokens);

    const result: CollectionResult = {
      prompt: prompt,
      model: model,
      timestamp: new Date().toISOString(),
      llmResult: llmResult,
      analysis: analysis,
    };

    this.results.push(result);
    return result;
  }

  /**
   * 分析 tokens
   */
  private analyzeTokens(tokens: any[]): AnalysisResult {
    const entropy = calculateEntropy(tokens);
    const gini = calculateGini(tokens);
    const topKConsistency = calculateTopKConsistency(tokens);
    const confidenceScore = calculateConfidenceScore(tokens);
    const top1Probability = calculateTop1Probability(tokens);

    return {
      tokens: tokens.map((t) => analyzeTokenProb(t)),
      entropy: entropy,
      gini: gini,
      topKConsistency: topKConsistency,
      confidenceScore: confidenceScore,
      top1Probability: top1Probability,
    };
  }

  /**
   * 批量处理多个 prompts
   */
  async collectBatchData(
    prompts: string[],
    model: string = 'gpt-4',
    maxTokens: number = 10
  ): Promise<CollectionResult[]> {
    const results: CollectionResult[] = [];

    for (let i = 0; i < prompts.length; i++) {
      const prompt = prompts[i];
      if (this.verbose) {
        console.log(`[${i + 1}/${prompts.length}] 处理中...`);
      }

      const result = await this.collectPromptData(prompt, model, maxTokens);
      results.push(result);
    }

    return results;
  }

  /**
   * 收集 prompt 变体的数据
   */
  async collectVariantsData(
    basePrompt: string,
    model: string = 'gpt-4',
    maxTokens: number = 10,
    variantCount: number = 5
  ): Promise<CollectionResult[]> {
    // 生成变体
    const variants = this.promptGenerator.generateAllVariants(
      basePrompt,
      { maxTotal: variantCount }
    );

    if (this.verbose) {
      console.log(`生成 ${variants.length} 个变体`);
    }

    // 收集每个变体的数据
    return this.collectBatchData(variants, model, maxTokens);
  }

  /**
   * 保存原始数据到 JSON
   */
  async saveRawData(
    results: CollectionResult[],
    filename: string = 'raw-data',
    outputDir: string = 'data/raw'
  ): Promise<string> {
    const dirPath = path.join(__dirname, '../../', outputDir);
    await fs.mkdir(dirPath, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filePath = path.join(dirPath, `${filename}-${timestamp}.json`);

    const data = {
      timestamp: timestamp,
      count: results.length,
      results: results,
    };

    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
    return filePath;
  }

  /**
   * 保存分析结果
   */
  async saveAnalysisResults(
    results: CollectionResult[],
    filename: string = 'analysis',
    outputDir: string = 'data/analysis'
  ): Promise<string> {
    const dirPath = path.join(__dirname, '../../', outputDir);
    await fs.mkdir(dirPath, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filePath = path.join(dirPath, `${filename}-${timestamp}.json`);

    // 提取关键指标
    const summary = results.map((r) => ({
      prompt: r.prompt,
      model: r.model,
      timestamp: r.timestamp,
      metrics: {
        entropy: r.analysis.entropy,
        gini: r.analysis.gini,
        topKConsistency: r.analysis.topKConsistency,
        confidenceScore: r.analysis.confidenceScore,
        top1Probability: r.analysis.top1Probability,
      },
    }));

    await fs.writeFile(filePath, JSON.stringify(summary, null, 2), 'utf-8');
    return filePath;
  }

  /**
   * 导出为 CSV 格式
   */
  async saveCSV(
    results: CollectionResult[],
    filename: string = 'metrics',
    outputDir: string = 'data/csv'
  ): Promise<string> {
    const dirPath = path.join(__dirname, '../../', outputDir);
    await fs.mkdir(dirPath, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filePath = path.join(dirPath, `${filename}-${timestamp}.csv`);

    // CSV header
    const headers = [
      'prompt',
      'model',
      'timestamp',
      'entropy',
      'gini',
      'topKConsistency',
      'confidenceScore',
      'top1Probability',
      'totalTokens',
    ];

    // CSV rows
    const rows = results.map((r) => [
      `"${r.prompt.replace(/"/g, '""')}"`,
      r.model,
      r.timestamp,
      r.analysis.entropy.toFixed(4),
      r.analysis.gini.toFixed(4),
      r.analysis.topKConsistency.toFixed(4),
      r.analysis.confidenceScore.toFixed(4),
      r.analysis.top1Probability.toFixed(4),
      r.llmResult.tokens.length,
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.join(',')),
    ].join('\n');

    await fs.writeFile(filePath, csvContent, 'utf-8');
    return filePath;
  }

  /**
   * 生成并保存实验报告
   */
  async saveReport(
    results: CollectionResult[],
    filename: string = 'report',
    outputDir: string = 'data/reports'
  ): Promise<string> {
    const dirPath = path.join(__dirname, '../../', outputDir);
    await fs.mkdir(dirPath, { recursive: true });

    const timestamp = new Date().toISOString();
    const filePath = path.join(dirPath, `${filename}-${timestamp.replace(/[:.]/g, '-')}.md`);

    // 计算统计信息
    const entropies = results.map((r) => r.analysis.entropy);
    const giniValues = results.map((r) => r.analysis.gini);
    const confidenceValues = results.map((r) => r.analysis.confidenceScore);

    const mean = (arr: number[]) =>
      arr.reduce((a, b) => a + b, 0) / arr.length;

    const std = (arr: number[], meanVal: number) =>
      Math.sqrt(mean(arr.map((x) => Math.pow(x - meanVal, 2))));

    const report = `# Token Pressure Analysis Report

## Summary
- **Generated**: ${timestamp}
- **Total Prompts**: ${results.length}
- **Model**: ${results[0]?.model || 'N/A'}

## Statistics

### Entropy
- Mean: ${mean(entropies).toFixed(4)}
- Std: ${std(entropies, mean(entropies)).toFixed(4)}
- Min: ${Math.min(...entropies).toFixed(4)}
- Max: ${Math.max(...entropies).toFixed(4)}

### Gini Coefficient
- Mean: ${mean(giniValues).toFixed(4)}
- Std: ${std(giniValues, mean(giniValues)).toFixed(4)}
- Min: ${Math.min(...giniValues).toFixed(4)}
- Max: ${Math.max(...giniValues).toFixed(4)}

### Confidence Score
- Mean: ${mean(confidenceValues).toFixed(4)}
- Std: ${std(confidenceValues, mean(confidenceValues)).toFixed(4)}
- Min: ${Math.min(...confidenceValues).toFixed(4)}
- Max: ${Math.max(...confidenceValues).toFixed(4)}

## Results

${results
  .map(
    (r, i) => `
### ${i + 1}. Prompt

\`\`\`text
${r.prompt}
\`\`\`

#### Metrics
- **Entropy**: ${r.analysis.entropy.toFixed(4)}
- **Gini**: ${r.analysis.gini.toFixed(4)}
- **Top-K Consistency**: ${r.analysis.topKConsistency.toFixed(4)}
- **Confidence Score**: ${r.analysis.confidenceScore.toFixed(4)}
- **Top-1 Probability**: ${r.analysis.top1Probability.toFixed(4)}

#### Top Tokens
${r.llmResult.tokens
  .slice(0, 5)
  .map(
    (t: { token: string; logprob: number }) => `- ${t.token}: ${Math.exp(t.logprob).toFixed(4)}`
  )
  .join('\n')}

---
`
  )
  .join('\n')}

## End of Report
`;

    await fs.writeFile(filePath, report, 'utf-8');
    return filePath;
  }

  /**
   * 获取收集的数据
   */
  getResults(): CollectionResult[] {
    return this.results;
  }

  /**
   * 清空收集的数据
   */
  clear(): void {
    this.results = [];
  }
}

/**
 * 集合结果类型
 */
export interface CollectionResult {
  prompt: string;
  model: string;
  timestamp: string;
  llmResult: any;
  analysis: AnalysisResult;
}

/**
 * 便捷函数：收集单个 prompt
 */
export async function collectSinglePrompt(
  prompt: string,
  model: string = 'gpt-4',
  verbose: boolean = false
): Promise<CollectionResult> {
  const collector = new DataCollector(verbose);
  return collector.collectPromptData(prompt, model);
}

/**
 * 便捷函数：收集多个 prompts
 */
export async function collectMultiplePrompts(
  prompts: string[],
  model: string = 'gpt-4',
  verbose: boolean = false
): Promise<CollectionResult[]> {
  const collector = new DataCollector(verbose);
  return collector.collectBatchData(prompts, model);
}
