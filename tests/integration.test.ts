import { describe, it, expect, beforeAll } from 'vitest';
import { generateWithLogprobs } from '../src/llm.js';
import { calculateEntropy, calculateGini, calculateTopKConsistency, calculateConfidenceScore } from '../src/analyzer.js';

// 模拟的 Token 概率数据，用于测试分析函数
const mockTokens = [
  { token: 'Hello', logprob: -0.1, top_logprobs: [{ token: 'Hello', logprob: -0.1 }] },
  { token: 'world', logprob: -0.2, top_logprobs: [{ token: 'world', logprob: -0.2 }] },
  { token: '!', logprob: -0.3, top_logprobs: [{ token: '!', logprob: -0.3 }] },
];

describe('Integration Tests', () => {
  describe('Analyzer Functions', () => {
    it('calculateEntropy 应该返回非负值', () => {
      const entropy = calculateEntropy(mockTokens);
      expect(entropy).toBeGreaterThanOrEqual(0);
    });

    it('calculateGini 应该返回 0-1 之间的值', () => {
      const gini = calculateGini(mockTokens);
      expect(gini).toBeGreaterThanOrEqual(0);
      expect(gini).toBeLessThanOrEqual(1);
    });

    it('calculateTopKConsistency 应该返回非负值', () => {
      const consistency = calculateTopKConsistency(mockTokens, 3);
      expect(consistency).toBeGreaterThanOrEqual(0);
    });

    it('calculateConfidenceScore 应该返回 0-1 之间的值', () => {
      const score = calculateConfidenceScore(mockTokens);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(1);
    });
  });

  describe('API Integration', () => {
    // 跳过实际 API 调用测试（需要真实 API key）
    it.skip('应该能够调用 OpenAI API 并获取 logprobs', async () => {
      if (!process.env.OPENAI_API_KEY) {
        console.log('跳过: 未配置 OPENAI_API_KEY');
        return;
      }

      const result = await generateWithLogprobs('Test', 'gpt-4', 5);
      expect(result).toBeDefined();
      expect(result.tokens).toBeDefined();
      expect(result.tokens.length).toBeGreaterThan(0);
    }, 30000);
  });
});
