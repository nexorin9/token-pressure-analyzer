# Token Pressure Analyzer

分析 LLM Token 概率分布，量化 prompt 的'语义引导力'或'语义压力'。

通过测量不同 prompt 的 Token 概率特征（熵、Gini 系数、Top-K 稳定性等），探索 prompt 设计与 LLM 内部决策过程的关系。

## 功能特性

- 分析 LLM 生成时的 Token 概率分布
- 计算熵值、Gini 系数等统计指标
- 对比不同 prompt 的语义压力
- 生成可视化图表（熵值趋势图、Top-5 对比图、热力图）
- 支持命令行与 Web 界面
- 自动化实验脚本
- 多种输出格式（JSON、CSV、Markdown）

## 安装

```bash
cd token-pressure-analyzer
npm install
```

## 配置

创建 `.env` 文件并填入 OpenAI API Key：

```bash
OPENAI_API_KEY=your_api_key_here
```

可选配置：

```bash
# 模型（默认: gpt-4）
DEFAULT_MODEL=gpt-4

# 请求超时（秒，默认: 30）
REQUEST_TIMEOUT=30
```

## 使用方法

### 命令行工具

```bash
# 分析单个 prompt
npx token-pressure --prompt "你好，请介绍一下你自己"

# 指定模型
npx token-pressure --prompt "你的提示词" --model gpt-4

# verbose 模式
npx token-pressure --prompt "你的提示词" --verbose
```

### 运行完整实验

```bash
# 使用默认设置运行实验
node scripts/run-experiment.ts

# 自定义参数运行
node scripts/run-experiment.ts \
  --prompt "你的基础提示词" \
  --model gpt-4 \
  --variant-count 5 \
  --verbose

# 从文件读取 prompt
node scripts/run-experiment.ts -f prompts.txt
```

### Web 界面

```bash
# 启动本地 Web 服务器
npx serve public
```

然后在浏览器中打开 `http://localhost:3000`。

### API 连接测试

```bash
node src/test-api.ts
```

## 项目结构

```
token-pressure-analyzer/
├── src/                    # 源代码
│   ├── cli.ts             # 命令行入口
│   ├── llm.ts             # LLM API 调用
│   ├── analyzer.ts        # 分析器核心（熵、Gini 等）
│   ├── prompt-generator.ts  # Prompt 变体生成器
│   ├── collector.ts       # 数据收集器
│   └── visualizer.ts      # 结果可视化
├── scripts/               # 实验脚本
│   ├── run-experiment.ts  # 完整实验脚本
│   └── demo.ts            # 演示脚本
├── tests/                 # 测试用例
│   ├── analyzer.test.ts
│   ├── prompt-generator.test.ts
│   └── integration.test.ts
├── examples/              # 示例 prompt
│   └── example-prompt.md
├── public/                # Web UI 资源
│   └── index.html
├── data/                  # 实验数据
│   ├── raw/               # 原始数据
│   ├── analysis/          # 分析结果
│   ├── csv/               # CSV 导出
│   ├── reports/           # 实验报告
│   └── prompts/           # Prompt 变体
├── package.json
└── README.md
```

## 技术指标

| 指标 | 说明 |
|------|------|
| **熵 (Entropy)** | 衡量 Token 分布的不确定性，越高表示不确定性越大 |
| **Gini 系数** | 衡量 Token 概率的不平等程度，越高表示分布越不平等 |
| **Top-K 稳定性** | 衡量连续生成中 top K token 的一致性 |
| **信心度** | 综合评分指标，结合熵、Gini 和 Top-K 稳定性 |
| **Top-1 概率** | 最高概率 Token 的概率值 |

## 命令行参数

### run-experiment.ts

| 参数 | 说明 | 默认值 |
|------|------|--------|
| `-p, --prompt <text>` | 基础提示词 | - |
| `-f, --prompt-file <path>` | 从文件读取提示词 | - |
| `-m, --model <model>` | LLM 模型 | gpt-4 |
| `-k, --max-tokens <number>` | 最大生成 token 数 | 10 |
| `--variant-count <number>` | 变体数量 | 5 |
| `--output-dir <path>` | 输出目录 | data/experiments |
| `-v, --verbose` | 启用详细模式 | false |

## 输出格式

### JSON 格式

原始数据和分析结果以 JSON 格式保存：

```json
{
  "prompt": "你的提示词",
  "model": "gpt-4",
  "timestamp": "2026-03-17T...",
  "analysis": {
    "entropy": 2.45,
    "gini": 0.32,
    "topKConsistency": 0.89,
    "confidenceScore": 0.76
  }
}
```

### CSV 格式

指标数据导出为 CSV：

```
prompt,model,timestamp,entropy,gini,topKConsistency,confidenceScore,top1Probability,totalTokens
```

### Markdown 报告

生成完整的实验报告，包含统计摘要和详细结果。

## 示例输出

```
Analyzing prompt: "你好，请介绍一下你自己"

Model: gpt-4
tokens analyzed: 15

Statistics:
  Entropy: 2.45
  Gini: 0.32
  Top-5 Consistency: 0.89
  Confidence Score: 0.76
```

## 实验设计说明

### 对比组设计

建议设置不同类型的 prompts 进行对比：

1. **基础对比组**: 简单问候 vs. 详细问题
2. **语义压力对比**: 开放式问题 vs. 引导性问题
3. **领域对比**: 技术问题 vs. 艺术问题 vs. 哲学问题

### 预期发现

- 引导性强的 prompts 可能产生更低的熵
- 封闭式问题可能有更高的 Top-K 稳定性
- 开放式问题可能有更高的多样性

## 许可证

MIT License

---

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
