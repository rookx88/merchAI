const EPS = 1e-6;

export function clip(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

function percentile(values: number[], pct: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = (sorted.length - 1) * pct;
  const low = Math.floor(idx);
  const high = Math.ceil(idx);
  if (low === high) return sorted[low];
  const weight = idx - low;
  return sorted[low] * (1 - weight) + sorted[high] * weight;
}

export function winsorize(value: number, p5: number, p95: number): number {
  return Math.min(p95, Math.max(p5, value));
}

export function robustMinMax(value: number, p5: number, p95: number): number {
  const bounded = winsorize(value, p5, p95);
  return clip((bounded - p5) / (p95 - p5 + EPS));
}

export function buildNormalizer(series: number[]) {
  const p5 = percentile(series, 0.05);
  const p95 = percentile(series, 0.95);
  return (value: number) => robustMinMax(value, p5, p95);
}

export function sigmoid(value: number): number {
  return 1 / (1 + Math.exp(-value));
}

