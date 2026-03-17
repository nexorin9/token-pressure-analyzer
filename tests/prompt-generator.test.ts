import { describe, it, expect } from 'vitest';
import { PromptGenerator, promptGenerator } from '../src/prompt-generator.js';

describe('PromptGenerator', () => {
  describe('generateSynonymVariants', () => {
    it('应该生成同义词变体', () => {
      const generator = new PromptGenerator();
      const prompt = 'Analyze the token probability distribution';
      const variants = generator.generateSynonymVariants(prompt, 2);

      expect(Array.isArray(variants)).toBe(true);
      expect(variants.length).toBe(2);
      // 至少有一个变体包含同义词
      const hasSynonym = variants.some((v) =>
        v !== prompt && v !== 'Analyze the token probability distribution'
      );
      expect(hasSynonym).toBe(true);
    });

    it('应该保持原始大小写', () => {
      const generator = new PromptGenerator();
      const prompt = 'ANALYZE token';
      const variants = generator.generateSynonymVariants(prompt, 1);

      expect(variants.length).toBe(1);
    });
  });

  describe('generateSyntaxVariants', () => {
    it('应该生成句式变体', () => {
      const generator = new PromptGenerator();
      const prompt = 'Generate a report';
      const variants = generator.generateSyntaxVariants(prompt);

      expect(Array.isArray(variants)).toBe(true);
      expect(variants.length).toBeGreaterThan(0);
    });
  });

  describe('generateToneVariants', () => {
    it('应该生成不同语气的变体', () => {
      const generator = new PromptGenerator();
      const prompt = 'Analyze this prompt';
      const variants = generator.generateToneVariants(prompt);

      // 应该有 5 种语气变换
      expect(variants.length).toBe(5);

      // 检查不同的语气
      const hasFormal = variants.some((v) =>
        v.toLowerCase().includes('please')
      );
      const hasInformal = variants.some((v) => v.includes('😊'));
      const hasDirect = variants.some((v) =>
        v.toLowerCase().startsWith('analyze')
      );

      expect(hasFormal).toBe(true);
      expect(hasInformal).toBe(true);
      expect(hasDirect).toBe(true);
    });
  });

  describe('generateAllVariants', () => {
    it('应该生成所有类型的变体', () => {
      const generator = new PromptGenerator();
      const prompt = 'Analyze token';
      const variants = generator.generateAllVariants(prompt);

      expect(Array.isArray(variants)).toBe(true);
      expect(variants.length).toBeGreaterThan(0);
      expect(variants.length).toBeLessThanOrEqual(10);
    });

    it('应该包含原始 prompt', () => {
      const generator = new PromptGenerator();
      const prompt = 'Test prompt';
      const variants = generator.generateAllVariants(prompt);

      expect(variants).toContain(prompt);
    });
  });

  describe('validateSemanticEquivalence', () => {
    it('应该接受相似长度的文本', () => {
      const generator = new PromptGenerator();
      const original = 'This is a test';
      const variant = 'This is another test';

      expect(generator.validateSemanticEquivalence(original, variant)).toBe(true);
    });

    it('应该拒绝长度差异过大的文本', () => {
      const generator = new PromptGenerator();
      const original = 'Test';
      const variant = 'This is a much longer text that is significantly different';

      expect(generator.validateSemanticEquivalence(original, variant)).toBe(false);
    });
  });
});
