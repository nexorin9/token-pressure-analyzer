import { TokenProb } from './llm.js';

// 类型定义（在使用之前定义）
export interface TokenProbAnalysis {
  token: string;
  logprob: number;
  prob: number;
  top1Prob: number;
  entropyContribution: number;
  topLogprobsCount: number;
}

export interface AnalysisResult {
  tokens: TokenProbAnalysis[];
  entropy: number;
  gini: number;
  topKConsistency: number;
  confidenceScore: number;
  top1Probability: number;
}

/**
 * 计算香农熵 (Shannon Entropy)
 * 熵值越高，表示 Token 分布越均匀，不确定性越大
 * 熵值越低，表示 Token 分布越集中，确定性越高
 *
 * @param probs Token 概率分布 (top_logprobs)
 * @returns 香农熵值
 */
export function calculateEntropy(probs: TokenProb[]): number {
  if (probs.length === 0) return 0;

  // 将 logprob 转换为概率
  const entropy = probs.reduce((sum, item) => {
    const prob = Math.exp(item.logprob);
    if (prob > 0) {
      return sum + prob * Math.log2(prob);
    }
    return sum;
  }, 0);

  return -entropy;
}

/**
 * 计算 Gini 不平等系数
 * Gini 系数越高，表示 Token 概率分布越不平等
 *
 * @param probs Token 概率分布 (top_logprobs)
 * @returns Gini 系数 (0-1)
 */
export function calculateGini(probs: TokenProb[]): number {
  if (probs.length === 0) return 0;

  // 将 logprob 转换为概率
  const probsArray = probs.map((item) => Math.exp(item.logprob));

  // 归一化确保总和为 1
  const sum = probsArray.reduce((a, b) => a + b, 0);
  const normalized = probsArray.map((p) => p / sum);

  // 计算 Gini 系数
  const n = normalized.length;
  let gini = 0;

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      gini += Math.abs(normalized[i] - normalized[j]);
    }
  }

  gini /= (2 * n);

  return gini;
}

/**
 * 计算 Top-K Token 稳定性
 * 衡量连续生成中 top K token 的一致性
 *
 * @param logprobs Token 概率数据
 * @param k Top-K 的 K 值
 * @returns 稳定性分数 (0-1)
 */
export function calculateTopKConsistency(
  logprobs: TokenProb[],
  k: number = 5
): number {
  if (logprobs.length === 0) return 0;

  // 获取每个位置的 top K token
  const topKSets = logprobs.map((item) => {
    const sorted = [...item.top_logprobs].sort((a, b) => b.logprob - a.logprob);
    return new Set(sorted.slice(0, k).map((tlp) => tlp.token));
  });

  if (topKSets.length === 0) return 0;

  // 计算平均交集大小
  let totalIntersection = 0;

  for (let i = 0; i < topKSets.length - 1; i++) {
    const intersection = new Set([
      ...topKSets[i],
      ...topKSets[i + 1],
    ]);
    totalIntersection += topKSets[i].size + topKSets[i + 1].size - intersection.size;
  }

  const avgIntersection =
    topKSets.length > 1 ? totalIntersection / (topKSets.length - 1) : topKSets[0].size;

  // 稳定性 = 平均交集大小 / K
  const consistency = Math.min(avgIntersection / k, 1);

  return consistency;
}

/**
 * 计算综合信心度分数
 * 综合考虑熵值、Gini 系数和 Top-K 稳定性
 *
 * @param logprobs Token 概率数据
 * @returns 综合信心度 (0-1)
 */
export function calculateConfidenceScore(logprobs: TokenProb[]): number {
  if (logprobs.length === 0) return 0;

  // 计算各指标
  const entropy = calculateEntropy(logprobs);
  const gini = calculateGini(logprobs);
  const topKConsistency = calculateTopKConsistency(logprobs);

  // 计算最大可能熵（基于 top_logprobs 的数量）
  const maxEntropy = Math.log2(logprobs.length || 1);

  // 处理边界情况：当只有一个 token 时，设置归一化熵为 0（确定性最高）
  const normalizedEntropy = maxEntropy > 0 ? entropy / maxEntropy : 0;

  // 综合评分（权重可调整）
  // 熵越低越好 (0.4), Gini 越高越好 (0.3), Top-K 越高越好 (0.3)
  const score =
    (1 - normalizedEntropy) * 0.4 + gini * 0.3 + topKConsistency * 0.3;

  return Math.min(Math.max(score, 0), 1);
}

/**
 * 计算 Top-1 确信度
 * 即最高概率 Token 的概率值
 *
 * @param logprobs Token 概率数据
 * @returns Top-1 概率 (0-1)
 */
export function calculateTop1Probability(logprobs: TokenProb[]): number {
  if (logprobs.length === 0) return 0;

  // 使用第一个 token 的第一个 top_logprob（即 Top-1）
  return Math.exp(logprobs[0].top_logprobs[0]?.logprob || -1000);
}

/**
 * 分析单个 Token 的概率特征
 *
 * @param tokenProb Token 概率数据
 * @returns 分析结果
 */
export function analyzeTokenProb(tokenProb: TokenProb): TokenProbAnalysis {
  const prob = Math.exp(tokenProb.logprob);
  const top1Prob = Math.exp(tokenProb.top_logprobs[0]?.logprob || -1000);
  const entropyContribution = -prob * Math.log2(prob);

  return {
    token: tokenProb.token,
    logprob: tokenProb.logprob,
    prob: prob,
    top1Prob: top1Prob,
    entropyContribution: entropyContribution,
    topLogprobsCount: tokenProb.top_logprobs.length,
  };
}

/**
 * 保存分析结果到 JSON
 * 注意：此函数为占位符，实际保存由 collector 处理
 *
 * @param _results 分析结果数组（未使用）
 * @param _filepath 保存路径（未使用）
 * @returns true
 */
export function saveAnalysisResults(
  _results: AnalysisResult[],
  _filepath: string
): boolean {
  // 在 Node.js 环境中使用 fs 模块
  // 这里返回 true，实际保存由 collector 处理
  return true;
}
