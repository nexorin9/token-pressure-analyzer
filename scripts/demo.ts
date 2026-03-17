#!/usr/bin/env node

import { promptGenerator } from '../src/prompt-generator.js';
import { analyzeTokenProb, calculateEntropy, calculateGini } from '../src/analyzer.js';

/**
 * 简单演示脚本
 * 展示 Token Pressure Analyzer 的基本功能
 */

console.log('Token Pressure Analyzer - 演示\n');

// 1. 演示 Prompt 变体生成
const basePrompt = '分析 Token 概率分布';
console.log('基础提示词:', basePrompt);

const variants = promptGenerator.generateAllVariants(basePrompt, { maxTotal: 3 });
console.log('\n生成的变体:');
variants.forEach((v, i) => console.log(`  ${i + 1}. ${v}`));

// 2. 演示 Token 概率分析（使用模拟数据）
console.log('\nToken 概率分析演示:');
const mockTokens = [
  { token: 'Token1', logprob: -0.1, top_logprobs: [{ token: 'Token1', logprob: -0.1 }] },
  { token: 'Token2', logprob: -1.0, top_logprobs: [{ token: 'Token2', logprob: -1.0 }] },
  { token: 'Token3', logprob: -2.0, top_logprobs: [{ token: 'Token3', logprob: -2.0 }] },
];

const entropy = calculateEntropy(mockTokens);
const gini = calculateGini(mockTokens);

console.log(`  香农熵: ${entropy.toFixed(4)}`);
console.log(`  Gini 系数: ${gini.toFixed(4)}`);

// 3. 演示单个 Token 分析
console.log('\n单个 Token 分析:');
mockTokens.slice(0, 2).forEach((token) => {
  const analysis = analyzeTokenProb(token);
  console.log(`  Token: "${analysis.token}"`);
  console.log(`    概率: ${analysis.prob.toFixed(4)}`);
  console.log(`    信息熵贡献: ${analysis.entropyContribution.toFixed(4)}`);
});

console.log('\n演示完成!');
console.log('\n使用方法:');
console.log('  CLI: node src/cli.ts --prompt "your prompt"');
console.log('  实验: node scripts/run-experiment.ts -p "your prompt"');
