#!/usr/bin/env node

import dotenv from 'dotenv';
import { testConnection } from './llm.js';

dotenv.config();

/**
 * 测试 LLM API 连接
 */
async function main() {
  console.log('测试 OpenAI API 连接...\n');

  // 检查 API key
  if (!process.env.OPENAI_API_KEY) {
    console.error('错误: 未设置 OPENAI_API_KEY');
    console.log('请创建 .env 文件并设置 API key');
    process.exit(1);
  }

  // 测试连接
  const success = await testConnection();

  if (success) {
    console.log('\n✓ API 连接测试通过!');
    process.exit(0);
  } else {
    console.log('\n✗ API 连接测试失败!');
    process.exit(1);
  }
}

main();
