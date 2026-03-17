import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { CollectionResult } from './collector.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * 可视化结果生成器
 */
export class Visualizer {
  private verbose: boolean;

  constructor(verbose: boolean = false) {
    this.verbose = verbose;
  }

  /**
   * 绘制熵值趋势图（多个 prompt）
   */
  generateEntropyTrend(
    results: CollectionResult[],
    outputPath: string = 'entropy-trend.png'
  ): string {
    const data = results.map((r) => ({
      prompt: r.prompt.substring(0, 30) + (r.prompt.length > 30 ? '...' : ''),
      entropy: r.analysis.entropy,
    }));

    // 生成 SVG
    const svg = this.createEntropySVG(data);
    return this.saveSVG(svg, outputPath);
  }

  /**
   * 创建熵值 SVG 图表
   */
  private createEntropySVG(data: { prompt: string; entropy: number }[]): string {
    const width = 600;
    const height = 400;
    const padding = { top: 40, right: 40, bottom: 100, left: 60 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    const maxEntropy = Math.max(...data.map((d) => d.entropy));
    const minEntropy = Math.min(...data.map((d) => d.entropy));
    const entropyRange = maxEntropy - minEntropy || 1;

    // 计算点的位置
    const points = data.map((d, i) => {
      const x = padding.left + (i / (data.length - 1)) * chartWidth;
      const y =
        padding.top + chartHeight - ((d.entropy - minEntropy) / entropyRange) * chartHeight;
      return { x, y, prompt: d.prompt, entropy: d.entropy.toFixed(4) };
    });

    // 生成路径
    const pathData = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.y}`)
      .join(' ');

    // SVG 柱状图通过内联方式直接在模板字符串中生成

    // 生成 SVG
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <style>
    .axis { stroke: #666; stroke-width: 1; }
    .tick { stroke: #999; stroke-width: 1; }
    .label { font-family: Arial, sans-serif; font-size: 12px; fill: #333; }
    .title { font-family: Arial, sans-serif; font-size: 16px; font-weight: bold; fill: #333; }
    .grid { stroke: #ddd; stroke-width: 1; }
  </style>

  <!-- 背景 -->
  <rect width="100%" height="100%" fill="white"/>

  <!-- 标题 -->
  <text x="${width / 2}" y="25" text-anchor="middle" class="title">
    Entropy Trend
  </text>

  <!-- 网格线 -->
  ${this.generateGridLines(
    width,
    height,
    padding,
    chartWidth,
    chartHeight,
    5
  )}

  <!-- 熵值趋势线 -->
  <path d="${pathData}" fill="none" stroke="#e74c3c" stroke-width="2"/>

  <!-- 数据点 -->
  ${points.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="4" fill="#e74c3c"/>`).join('\n  ')}

  <!-- X 轴 -->
  <line x1="${padding.left}" y1="${height - padding.bottom}" x2="${width - padding.right}" y2="${height - padding.bottom}" class="axis"/>

  <!-- X 轴标签 -->
  ${points.map((p) => {
    const label = p.prompt.replace(/[^a-zA-Z0-9\s]/g, '');
    return `<text x="${p.x}" y="${height - padding.bottom + 20}" text-anchor="end" transform="rotate(-45, ${p.x}, ${height - padding.bottom + 20})" class="label" font-size="10">
      ${label}
    </text>`;
  }).join('\n  ')}

  <!-- Y 轴 -->
  <line x1="${padding.left}" y1="${padding.top}" x2="${padding.left}" y2="${height - padding.bottom}" class="axis"/>

  <!-- Y 轴标签 -->
  <text x="15" y="${height / 2}" text-anchor="middle" transform="rotate(-90, 15, ${height / 2})" class="label">
    Entropy
  </text>

  <!-- Y 轴刻度值 -->
  ${this.generateYAxisLabels(
    height,
    padding,
    chartHeight,
    minEntropy,
    maxEntropy,
    5
  )}

  <!-- 图例 -->
  <rect x="${width - 120}" y="20" width="100" height="20" fill="#e74c3c" opacity="0.7"/>
  <text x="${width - 20}" y="35" text-anchor="end" class="label">Entropy</text>
</svg>`;
  }

  /**
   * 绘制 Top-5 Token 概率对比图
   */
  generateTop5Comparison(
    results: CollectionResult[],
    outputPath: string = 'top5-comparison.png'
  ): string {
    // 获取所有结果中出现频率最高的前 5 个 tokens
    const tokenCounts: Record<string, number> = {};
    results.forEach((r) => {
      r.llmResult.tokens.forEach((t: any) => {
        tokenCounts[t.token] = (tokenCounts[t.token] || 0) + 1;
      });
    });

    const topTokens = Object.entries(tokenCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([token]) => token);

    // 生成 SVG
    const svg = this.createTop5SVG(results, topTokens);
    return this.saveSVG(svg, outputPath);
  }

  /**
   * 创建 Top-5 Token SVG 图表
   */
  private createTop5SVG(
    results: CollectionResult[],
    topTokens: string[]
  ): string {
    const width = 700;
    const height = 400;
    const padding = { top: 40, right: 40, bottom: 80, left: 80 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    const groupWidth = chartWidth / topTokens.length;

    // 生成柱状图
    const bars = topTokens
      .map((token, i) => {
        const x = padding.left + i * groupWidth + 10;
        const tokenResults = results.filter((r) =>
          r.llmResult.tokens.some((t: any) => t.token === token)
        );

        if (tokenResults.length === 0) return '';

        const avgProb = tokenResults.reduce((sum, r) => {
          const tokenData = r.llmResult.tokens.find(
            (t: any) => t.token === token
          );
          return sum + Math.exp(tokenData?.logprob || 0);
        }, 0) / tokenResults.length;

        const barHeight = (avgProb * chartHeight) / 1.2;
        const y = padding.top + chartHeight - barHeight;

        return `<rect x="${x}" y="${y}" width="${groupWidth - 20}" height="${barHeight}" fill="#27ae60" opacity="0.7"/>`;
      })
      .join('\n      ');

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <style>
    .axis { stroke: #666; stroke-width: 1; }
    .label { font-family: Arial, sans-serif; font-size: 12px; fill: #333; }
    .title { font-family: Arial, sans-serif; font-size: 16px; font-weight: bold; fill: #333; }
  </style>

  <!-- 背景 -->
  <rect width="100%" height="100%" fill="white"/>

  <!-- 标题 -->
  <text x="${width / 2}" y="25" text-anchor="middle" class="title">
    Top-5 TokenProbability Comparison
  </text>

  <!-- 柱状图 -->
  ${bars}

  <!-- X 轴 -->
  <line x1="${padding.left}" y1="${height - padding.bottom}" x2="${width - padding.right}" y2="${height - padding.bottom}" class="axis"/>

  <!-- X 轴标签 -->
  ${topTokens.map((token, i) => {
    const x = padding.left + i * groupWidth + groupWidth / 2;
    return `<text x="${x}" y="${height - padding.bottom + 20}" text-anchor="middle" class="label" font-size="10">
      ${token.replace(/[^a-zA-Z0-9]/g, '')}
    </text>`;
  }).join('\n  ')}

  <!-- Y 轴 -->
  <line x1="${padding.left}" y1="${padding.top}" x2="${padding.left}" y2="${height - padding.bottom}" class="axis"/>

  <!-- Y 轴标签 -->
  <text x="15" y="${height / 2}" text-anchor="middle" transform="rotate(-90, 15, ${height / 2})" class="label">
    Probability
  </text>

  <!-- 图例 -->
  <rect x="${width - 130}" y="20" width="30" height="15" fill="#27ae60" opacity="0.7"/>
  <text x="${width - 20}" y="32" text-anchor="end" class="label">Top-5 Tokens</text>
</svg>`;
  }

  /**
   * 生成热力图显示 Token 概率分布
   */
  generateHeatmap(
    results: CollectionResult[],
    outputPath: string = 'heatmap.png'
  ): string {
    // 获取前 N 个 prompts 和 top-K tokens
    const prompts = results.slice(0, 10).map((r) => r.prompt);
    const tokens = Array.from(
      new Set(
        results
          .slice(0, 10)
          .flatMap((r) =>
            r.llmResult.tokens.map((t: any) => t.token).slice(0, 10)
          )
      )
    ).slice(0, 10);

    // 生成概率矩阵
    const matrix = prompts.map((prompt) => {
      const result = results.find((r) => r.prompt === prompt);
      return tokens.map((token) => {
        if (!result) return 0;
        const tokenData = result.llmResult.tokens.find(
          (t: any) => t.token === token
        );
        return tokenData ? Math.exp(tokenData.logprob) : 0;
      });
    });

    // 生成 SVG
    const svg = this.createHeatmapSVG(prompts, tokens, matrix);
    return this.saveSVG(svg, outputPath);
  }

  /**
   * 创建热力图 SVG
   */
  private createHeatmapSVG(
    prompts: string[],
    tokens: string[],
    matrix: number[][]
  ): string {
    const cellSize = 40;
    const padding = 80;
    const width = padding + tokens.length * cellSize;
    const height = padding + prompts.length * cellSize;

    // 颜色映射
    const colorScale = (value: number) => {
      const r = Math.floor(255 * (1 - value));
      const g = Math.floor(255 * (1 - value * 0.5));
      const b = Math.floor(255 * (1 - value * 0.3));
      return `rgb(${r}, ${g}, ${b})`;
    };

    // 生成单元格
    const cells = matrix
      .map((row, i) =>
        row.map((value, j) => {
          const x = padding + j * cellSize;
          const y = padding + i * cellSize;
          return `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" fill="${colorScale(value)}" stroke="#ddd" stroke-width="1"/>
            <text x="${x + cellSize / 2}" y="${y + cellSize / 2 + 4}" text-anchor="middle" font-size="10" fill="#333">
              ${value.toFixed(2)}
            </text>`;
        })
      )
      .flat()
      .join('\n    ');

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <style>
    .label { font-family: Arial, sans-serif; font-size: 11px; fill: #333; }
    .title { font-family: Arial, sans-serif; font-size: 16px; font-weight: bold; fill: #333; }
  </style>

  <!-- 背景 -->
  <rect width="100%" height="100%" fill="white"/>

  <!-- 标题 -->
  <text x="${width / 2}" y="25" text-anchor="middle" class="title">
    Token Probability Heatmap
  </text>

  <!-- 热力图 -->
  ${cells}

  <!-- X 轴标签 (Tokens) -->
  ${tokens.map((token, i) => {
    const x = padding + i * cellSize + cellSize / 2;
    return `<text x="${x}" y="${padding - 10}" text-anchor="end" transform="rotate(-45, ${x}, ${padding - 10})" class="label" font-size="9">
      ${token.replace(/[^a-zA-Z0-9]/g, '')}
    </text>`;
  }).join('\n  ')}

  <!-- Y 轴标签 (Prompts) -->
  ${prompts.map((prompt, i) => {
    const y = padding + i * cellSize + cellSize / 2;
    const shortPrompt = prompt.length > 15 ? prompt.substring(0, 15) + '...' : prompt;
    return `<text x="${padding - 10}" y="${y}" text-anchor="end" class="label" font-size="9">
      ${shortPrompt}
    </text>`;
  }).join('\n  ')}

  <!-- 颜色条 -->
  <rect x="${width - 30}" y="${padding}" width="20" height="${prompts.length * cellSize}" fill="url(#gradient)"/>
  <defs>
    <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:rgb(255,255,255);stop-opacity:1" />
      <stop offset="100%" style="stop-color:rgb(200,100,100);stop-opacity:1" />
    </linearGradient>
  </defs>
  <text x="${width - 10}" y="${padding}" text-anchor="end" class="label">High</text>
  <text x="${width - 10}" y="${padding + prompts.length * cellSize}" text-anchor="end" class="label">Low</text>
</svg>`;
  }

  /**
   * 生成网格线
   */
  private generateGridLines(
    width: number,
    _height: number,
    padding: any,
    _chartWidth: number,
    chartHeight: number,
    numLines: number
  ): string {
    const lines = [];
    for (let i = 0; i <= numLines; i++) {
      const y =
        padding.top + (i / numLines) * chartHeight;
      lines.push(
        `<line x1="${padding.left}" y1="${y}" x2="${width - padding.right}" y2="${y}" class="grid"/>`
      );
    }
    return lines.join('\n    ');
  }

  /**
   * 生成 Y 轴标签
   */
  private generateYAxisLabels(
    _height: number,
    padding: any,
    chartHeight: number,
    min: number,
    max: number,
    numLabels: number
  ): string {
    const labels = [];
    for (let i = 0; i <= numLabels; i++) {
      const value = min + ((max - min) * i) / numLabels;
      const y =
        padding.top + chartHeight - (i / numLabels) * chartHeight;
      labels.push(
        `<text x="${padding.left - 10}" y="${y + 4}" text-anchor="end" class="label">
        ${value.toFixed(2)}
      </text>`
      );
    }
    return labels.join('\n    ');
  }

  /**
   * 保存 SVG 到文件
   */
  private saveSVG(svgContent: string, outputPath: string): string {
    const outputDir = path.dirname(outputPath);
    if (outputDir) {
      fs.mkdir(outputDir, { recursive: true }).catch(() => {
        /* ignore */
      });
    }
    fs.writeFile(outputPath, svgContent, 'utf-8').catch((err) => {
      console.error('保存 SVG 失败:', err);
    });

    if (this.verbose) {
      console.log(`可视化图表已保存到: ${outputPath}`);
    }

    return outputPath;
  }

  /**
   * 综合生成所有可视化图表
   */
  async generateAllVisualizations(
    results: CollectionResult[],
    outputDir: string = 'data/visualizations'
  ): Promise<{
    entropyTrend: string;
    top5Comparison: string;
    heatmap: string;
  }> {
    const dirPath = path.join(__dirname, '../../', outputDir);
    await fs.mkdir(dirPath, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

    const entropyTrend = path.join(
      dirPath,
      `entropy-trend-${timestamp}.svg`
    );
    const top5Comparison = path.join(
      dirPath,
      `top5-comparison-${timestamp}.svg`
    );
    const heatmap = path.join(dirPath, `heatmap-${timestamp}.svg`);

    this.generateEntropyTrend(results, entropyTrend);
    this.generateTop5Comparison(results, top5Comparison);
    this.generateHeatmap(results, heatmap);

    return {
      entropyTrend,
      top5Comparison,
      heatmap,
    };
  }
}

/**
 * 便捷函数：生成可视化
 */
export async function visualizeResults(
  results: CollectionResult[],
  verbose: boolean = false
): Promise<{
  entropyTrend: string;
  top5Comparison: string;
  heatmap: string;
}> {
  const visualizer = new Visualizer(verbose);
  return visualizer.generateAllVisualizations(results);
}
