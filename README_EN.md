# Token Pressure Analyzer

Analyze LLM token probability distributions and quantify the "semantic guidance" or "semantic pressure" of prompts.

By measuring token probability characteristics (entropy, Gini coefficient, Top-K stability, etc.) of different prompts, explore the relationship between prompt design and LLM internal decision-making processes.

## Features

- Analyze token probability distributions during LLM generation
- Calculate statistical metrics: entropy, Gini coefficient, etc.
- Compare semantic pressure across different prompts
- Generate visualizations: entropy trend charts, Top-5 comparison charts, heatmaps
- Support both CLI and Web interface
- Automated experiment scripts
- Multiple output formats: JSON, CSV, Markdown

## Installation

```bash
cd token-pressure-analyzer
npm install
```

## Configuration

Create a `.env` file and fill in your OpenAI API Key:

```bash
OPENAI_API_KEY=your_api_key_here
```

Optional configuration:

```bash
# Model (default: gpt-4)
DEFAULT_MODEL=gpt-4

# Request timeout (seconds, default: 30)
REQUEST_TIMEOUT=30
```

## Usage

### Command Line Tool

```bash
# Analyze a single prompt
npx token-pressure --prompt "Hello, please introduce yourself"

# Specify model
npx token-pressure --prompt "your prompt" --model gpt-4

# Verbose mode
npx token-pressure --prompt "your prompt" --verbose
```

### Running Full Experiments

```bash
# Run experiment with default settings
node scripts/run-experiment.ts

# Run with custom parameters
node scripts/run-experiment.ts \
  --prompt "your base prompt" \
  --model gpt-4 \
  --variant-count 5 \
  --verbose

# Read prompts from file
node scripts/run-experiment.ts -f prompts.txt
```

### Web Interface

```bash
# Start local web server
npx serve public
```

Then open `http://localhost:3000` in your browser.

### API Connection Test

```bash
node src/test-api.ts
```

## Project Structure

```
token-pressure-analyzer/
├── src/                    # Source code
│   ├── cli.ts             # CLI entry point
│   ├── llm.ts             # LLM API calls
│   ├── analyzer.ts        # Analyzer core (entropy, Gini, etc.)
│   ├── prompt-generator.ts  # Prompt variant generator
│   ├── collector.ts       # Data collector
│   └── visualizer.ts      # Results visualization
├── scripts/               # Experiment scripts
│   ├── run-experiment.ts  # Full experiment script
│   └── demo.ts            # Demo script
├── tests/                 # Test cases
│   ├── analyzer.test.ts
│   ├── prompt-generator.test.ts
│   └── integration.test.ts
├── examples/              # Example prompts
│   └── example-prompt.md
├── public/                # Web UI resources
│   └── index.html
├── data/                  # Experiment data
│   ├── raw/               # Raw data
│   ├── analysis/          # Analysis results
│   ├── csv/               # CSV exports
│   ├── reports/           # Experiment reports
│   └── prompts/           # Prompt variants
├── package.json
└── README.md
```

## Technical Metrics

| Metric | Description |
|--------|-------------|
| **Entropy** | Measures uncertainty in token distribution; higher values indicate greater uncertainty |
| **Gini Coefficient** | Measures inequality in token probabilities; higher values indicate more unequal distribution |
| **Top-K Stability** | Measures consistency of top K tokens across consecutive generations |
| **Confidence Score** | Comprehensive scoring metric combining entropy, Gini, and Top-K stability |
| **Top-1 Probability** | Probability of the highest-probability token |

## Command Line Arguments

### run-experiment.ts

| Argument | Description | Default |
|----------|-------------|---------|
| `-p, --prompt <text>` | Base prompt | - |
| `-f, --prompt-file <path>` | Read prompt from file | - |
| `-m, --model <model>` | LLM model | gpt-4 |
| `-k, --max-tokens <number>` | Max tokens to generate | 10 |
| `--variant-count <number>` | Number of variants | 5 |
| `--output-dir <path>` | Output directory | data/experiments |
| `-v, --verbose` | Enable verbose mode | false |

## Output Formats

### JSON Format

Raw data and analysis results are saved in JSON format:

```json
{
  "prompt": "your prompt",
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

### CSV Format

Metrics exported to CSV:

```
prompt,model,timestamp,entropy,gini,topKConsistency,confidenceScore,top1Probability,totalTokens
```

### Markdown Report

Generate complete experiment reports with statistical summaries and detailed results.

## Example Output

```
Analyzing prompt: "Hello, please introduce yourself"

Model: gpt-4
tokens analyzed: 15

Statistics:
  Entropy: 2.45
  Gini: 0.32
  Top-5 Consistency: 0.89
  Confidence Score: 0.76
```

## Experiment Design Notes

### Control Group Design

Recommended prompt types for comparison:

1. **Basic Control Group**: Simple greeting vs. detailed question
2. **Semantic Pressure Comparison**: Open-ended question vs. guided question
3. **Domain Comparison**: Technical question vs. artistic question vs. philosophical question

### Expected Findings

- Guided prompts may produce lower entropy
- Closed-ended questions may have higher Top-K stability
- Open-ended questions may exhibit higher diversity

## License

MIT License

---

## Support Author

If you find this project helpful, welcome to support me!

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| Currency | Address |
|----------|---------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
