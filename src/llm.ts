import { OpenAI } from 'openai';
import dotenv from 'dotenv';

dotenv.config();

/**
 * OpenAI 客户端实例（延迟初始化）
 */
let openai: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!openai) {
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }
  return openai;
}

/**
 * 模型配置
 */
export const DEFAULT_MODEL = process.env.DEFAULT_MODEL || 'gpt-4';

/**
 * 请求超时配置（毫秒）
 * 注意：该常量当前未使用，保留以备将来扩展
 */
// const REQUEST_TIMEOUT_MS = parseInt(process.env.REQUEST_TIMEOUT || '30000', 10);

/**
 * 最大重试次数
 */
// const MAX_RETRIES = 3;

/**
 * 速率限制控制
 */
interface RateLimiter {
  lastRequestTime: number;
  requestInterval: number;
}

const rateLimiter: RateLimiter = {
  lastRequestTime: 0,
  requestInterval: 200, // 200ms between requests to avoid rate limits
};

/**
 * 等待速率限制
 */
async function waitRateLimit(): Promise<void> {
  const now = Date.now();
  const elapsed = now - rateLimiter.lastRequestTime;
  if (elapsed < rateLimiter.requestInterval) {
    await new Promise((resolve) =>
      setTimeout(resolve, rateLimiter.requestInterval - elapsed)
    );
  }
  rateLimiter.lastRequestTime = Date.now();
}

/**
 * 生成响应并获取 Token 概率
 * @param prompt 输入提示词
 * @param model LLM 模型名称
 * @param maxTokens 最大生成 token 数
 * @param temperature 温度参数
 * @returns 包含生成文本和 logprobs 的结果
 */
export async function generateWithLogprobs(
  prompt: string,
  model: string = DEFAULT_MODEL,
  maxTokens: number = 10,
  temperature: number = 0.7
): Promise<GenerateResult> {
  // 应用速率限制
  await waitRateLimit();

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await getOpenAIClient().chat.completions.create({
        model: model,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        max_tokens: maxTokens,
        temperature: temperature,
        logprobs: true, // 启用 logprobs
        top_logprobs: 5, // 返回前 5 个 logprobs
      });

      const result = parseResponse(response, model);
      return result;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Unknown error');
      console.warn(
        `请求失败 (尝试 ${attempt}/3): ${lastError.message}`
      );

      if (attempt < 3) {
        // 指数退避等待
        await new Promise((resolve) =>
          setTimeout(resolve, 1000 * Math.pow(2, attempt - 1))
        );
      }
    }
  }

  throw new Error(
    `API 调用失败: ${lastError?.message || 'Unknown error'}`
  );
}

/**
 * 解析 OpenAI API 响应
 * @param response API 响应
 * @param model 使用的模型
 * @returns 解析后的结果
 */
export function parseResponse(
  response: any,
  model: string
): GenerateResult {
  const message = response.choices[0].message.content;
  const logprobs = response.choices[0].logprobs;

  // 提取 token 和对应的 logprobs
  const tokens = logprobs.content.map((item: any) => ({
    token: item.token,
    logprob: item.logprob,
    top_logprobs: item.top_logprobs.map((tlp: any) => ({
      token: tlp.token,
      logprob: tlp.logprob,
    })),
  }));

  return {
    model: model,
    content: message,
    tokens: tokens,
    usage: {
      prompt_tokens: response.usage.prompt_tokens,
      completion_tokens: response.usage.completion_tokens,
      total_tokens: response.usage.total_tokens,
    },
  };
}

/**
 * 测试 API 连接
 * @returns 是否连接成功
 */
export async function testConnection(): Promise<boolean> {
  if (!process.env.OPENAI_API_KEY) {
    console.error('错误: 未设置 OPENAI_API_KEY');
    return false;
  }

  try {
    await waitRateLimit();
    const response = await getOpenAIClient().chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'user',
          content: 'hi',
        },
      ],
      max_tokens: 1,
    });

    console.log('API 连接成功!');
    console.log('模型:', response.model);
    console.log('响应:', response.choices[0].message.content);
    return true;
  } catch (error) {
    console.error('API 连接失败:', error);
    return false;
  }
}

/**
 * 生成结果类型定义
 */
export interface GenerateResult {
  model: string;
  content: string;
  tokens: TokenProb[];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/**
 * Token 概率定义
 */
export interface TokenProb {
  token: string;
  logprob: number;
  top_logprobs: {
    token: string;
    logprob: number;
  }[];
}
