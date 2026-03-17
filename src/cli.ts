#!/usr/bin/env node

import { Command } from 'commander';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const program = new Command();

program
  .name('token-pressure')
  .description('分析 LLM Token 概率分布，量化 prompt 的语义压力')
  .version('1.0.0');

program
  .option('-p, --prompt <text>', '输入提示词（prompt）')
  .option('-m, --model <model>', '指定 LLM 模型（默认: gpt-4）', 'gpt-4')
  .option('-v, --verbose', '启用详细调试模式')
  .action(async (options) => {
    if (options.verbose) {
      console.log('调试模式已启用');
      console.log('Options:', options);
    }

    if (!options.prompt) {
      console.error('错误: 请提供 --prompt 参数');
      program.help();
    }

    console.log('提示词:', options.prompt);
    console.log('模型:', options.model);
  });

// Help after unknown options
program.on('command:*', () => {
  console.error(
    '无效命令: %s\n请使用 --help 查看可用命令。',
    program.args.join(' ')
  );
  process.exit(1);
});

program.parse();
