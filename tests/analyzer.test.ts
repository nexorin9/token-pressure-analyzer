import { describe, it, expect } from 'vitest';
import {
  calculateEntropy,
  calculateGini,
  calculateTopKConsistency,
  calculateConfidenceScore,
  analyzeTokenProb,
} from '../src/analyzer.js';

// 模拟 TokenProb 数据
function createMockTokenProb(
  token: string,
  logprob: number,
  topLogprobs: { token: string; logprob: number }[]
) {
  return {
    token,
    logprob,
    top_logprobs: topLogprobs,
  };
}

describe('Analyzer', () => {
  describe('calculateEntropy', () => {
    it('应该返回非负值', () => {
      const probs = [
        createMockTokenProb('A', -0.5, [{ token: 'A', logprob: -0.5 }]),
        createMockTokenProb('B', -1.5, [{ token: 'B', logprob: -1.5 }]),
      ];
      const entropy = calculateEntropy(probs);
      expect(entropy).toBeGreaterThanOrEqual(0);
    });

    it('当所有概率相等时应该返回最大熵', () => {
      // 创建近似相等的概率分布
      // 使用 log2，对于 4 个等概率，每个概率为 0.25，log2(0.25) = -2
      const equalProbs = Array.from({ length: 4 }).map((_, i) =>
        createMockTokenProb(
          String(i),
          Math.log2(0.25), // logprob 应该是负数
          [{ token: String(i), logprob: Math.log2(0.25) }]
        )
      );
      const entropy = calculateEntropy(equalProbs);
      // 对于 4 个等概率，最大熵为 log2(4) = 2
      expect(entropy).toBeGreaterThan(1.5);
    });

    it('当只有一个高概率 token 时应该返回低熵值', () => {
      const probs = [
        createMockTokenProb('A', -0.1, [{ token: 'A', logprob: -0.1 }]),
        createMockTokenProb('B', -5, [{ token: 'B', logprob: -5 }]),
        createMockTokenProb('C', -5, [{ token: 'C', logprob: -5 }]),
      ];
      const entropy = calculateEntropy(probs);
      expect(entropy).toBeLessThan(1);
    });

    it('空数组应该返回 0', () => {
      expect(calculateEntropy([])).toBe(0);
    });
  });

  describe('calculateGini', () => {
    it('应该返回 0-1 之间的值', () => {
      const probs = [
        createMockTokenProb('A', -0.5, [{ token: 'A', logprob: -0.5 }]),
      ];
      const gini = calculateGini(probs);
      expect(gini).toBeGreaterThanOrEqual(0);
      expect(gini).toBeLessThanOrEqual(1);
    });

    it('当所有概率相等时应该返回接近 0 的值', () => {
      const equalProbs = Array.from({ length: 4 }).map((_, i) =>
        createMockTokenProb(
          String(i),
          -Math.log(0.25),
          [{ token: String(i), logprob: -Math.log(0.25) }]
        )
      );
      const gini = calculateGini(equalProbs);
      expect(gini).toBeLessThan(0.1);
    });

    it('当一个 token 占主导时应该返回高值', () => {
      const probs = [
        createMockTokenProb('A', -0.1, [{ token: 'A', logprob: -0.1 }]),
        createMockTokenProb('B', -5, [{ token: 'B', logprob: -5 }]),
      ];
      const gini = calculateGini(probs);
      expect(gini).toBeGreaterThan(0.4);
    });
  });

  describe('calculateTopKConsistency', () => {
    it('空数组应该返回 0', () => {
      expect(calculateTopKConsistency([])).toBe(0);
    });

    it('应该返回 0-1 之间的值', () => {
      const probs = [
        createMockTokenProb('A', -0.5, [
          { token: 'A', logprob: -0.5 },
          { token: 'B', logprob: -1.5 },
        ]),
      ];
      const consistency = calculateTopKConsistency(probs, 2);
      expect(consistency).toBeGreaterThanOrEqual(0);
      expect(consistency).toBeLessThanOrEqual(1);
    });
  });

  describe('calculateConfidenceScore', () => {
    it('应该返回 0-1 之间的值', () => {
      const probs = [
        createMockTokenProb('A', -0.5, [{ token: 'A', logprob: -0.5 }]),
      ];
      const score = calculateConfidenceScore(probs);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(1);
    });

    it('高置信度 token 应该带来高分', () => {
      const probs = [
        createMockTokenProb('A', -0.1, [
          { token: 'A', logprob: -0.1 },
          { token: 'B', logprob: -3 },
        ]),
      ];
      const score = calculateConfidenceScore(probs);
      expect(score).toBeGreaterThan(0.5);
    });
  });

  describe('analyzeTokenProb', () => {
    it('应该返回正确的分析结果', () => {
      const tokenProb = createMockTokenProb('hello', -0.5, [
        { token: 'hello', logprob: -0.5 },
      ]);
      const analysis = analyzeTokenProb(tokenProb);

      expect(analysis.token).toBe('hello');
      expect(analysis.logprob).toBe(-0.5);
      expect(analysis.prob).toBeCloseTo(Math.exp(-0.5));
      expect(analysis.top1Prob).toBeCloseTo(Math.exp(-0.5));
    });
  });
});
