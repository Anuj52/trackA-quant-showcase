import { SeriesPoint, VariantId } from '../types';

export type TimeframeKey = 'ALL' | 'DEV' | 'HOLDOUT' | 'COVID' | 'RECENT';

export const TIMEFRAMES: { key: TimeframeKey; label: string; start: string; end: string }[] = [
  { key: 'ALL', label: 'Full 17–24', start: '2017-01', end: '2024-06' },
  { key: 'DEV', label: 'Dev 17–22H1', start: '2017-01', end: '2022-06' },
  { key: 'HOLDOUT', label: 'Holdout 22H2–24', start: '2022-07', end: '2024-06' },
  { key: 'COVID', label: '2020–2021', start: '2020-01', end: '2021-12' },
  { key: 'RECENT', label: '2022–2024', start: '2022-01', end: '2024-06' },
];

export interface MonthlyReturnRow {
  d: string;
  h: boolean;
  v1: number;
  v2: number;
  v3: number;
  bm: number;
}

export function getMonthlyReturns(series: SeriesPoint[]): MonthlyReturnRow[] {
  const out: MonthlyReturnRow[] = [];
  for (let i = 1; i < series.length; i++) {
    const p = series[i];
    const prev = series[i - 1];
    out.push({
      d: p.d,
      h: p.h,
      v1: (p.v1 / prev.v1 - 1) * 100,
      v2: (p.v2 / prev.v2 - 1) * 100,
      v3: (p.v3 / prev.v3 - 1) * 100,
      bm: (p.bm / prev.bm - 1) * 100,
    });
  }
  return out;
}

export interface SliceStats {
  totalRet: number;
  cagr: number;
  vol: number;
  sharpe: number;
  maxDd: number;
  winRate: number;
  bestMonth: number;
  worstMonth: number;
  months: number;
}

export function sliceSeries(series: SeriesPoint[], tf: TimeframeKey): SeriesPoint[] {
  const spec = TIMEFRAMES.find((t) => t.key === tf) ?? TIMEFRAMES[0];
  if (tf === 'ALL') return series;
  const sub = series.filter((p) => p.d >= spec.start && p.d <= spec.end);
  if (sub.length < 2) return series;
  // Include prior month anchor if available so first month return is captured accurately
  const firstIdx = series.findIndex((p) => p.d === sub[0].d);
  return firstIdx > 0 ? series.slice(firstIdx - 1, firstIdx + sub.length) : sub;
}

export function computeSliceStats(
  pts: SeriesPoint[],
  key: VariantId | 'bm',
): SliceStats {
  const eqs = pts.map((p) => p[key]);
  const n = eqs.length;
  if (n < 2) {
    return { totalRet: 0, cagr: 0, vol: 0, sharpe: 0, maxDd: 0, winRate: 0, bestMonth: 0, worstMonth: 0, months: 0 };
  }
  const rets: number[] = [];
  let peak = eqs[0];
  let maxDd = 0;
  for (let i = 1; i < n; i++) {
    const r = eqs[i] / eqs[i - 1] - 1;
    rets.push(r);
    if (eqs[i] > peak) peak = eqs[i];
    const dd = (eqs[i] / peak - 1) * 100;
    if (dd < maxDd) maxDd = dd;
  }
  const yrs = Math.max(rets.length / 12, 1 / 12);
  const totalRet = (eqs[n - 1] / eqs[0] - 1) * 100;
  const cagr = (Math.pow(eqs[n - 1] / eqs[0], 1 / yrs) - 1) * 100;
  const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
  const variance = rets.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(rets.length - 1, 1);
  const std = Math.sqrt(variance);
  const vol = std * Math.sqrt(12) * 100;
  const sharpe = std > 0 ? (mean / std) * Math.sqrt(12) : 0;
  const wins = rets.filter((r) => r > 0).length;
  return {
    totalRet,
    cagr,
    vol,
    sharpe,
    maxDd,
    winRate: (wins / rets.length) * 100,
    bestMonth: Math.max(...rets) * 100,
    worstMonth: Math.min(...rets) * 100,
    months: rets.length,
  };
}

export function computeDistribution(retsPct: number[]) {
  const mean = retsPct.reduce((a, b) => a + b, 0) / Math.max(retsPct.length, 1);
  const variance =
    retsPct.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(retsPct.length - 1, 1);
  const std = Math.sqrt(variance);
  const skew =
    std > 0
      ? retsPct.reduce((a, b) => a + Math.pow((b - mean) / std, 3), 0) / retsPct.length
      : 0;
  const wins = retsPct.filter((r) => r > 0);
  const losses = retsPct.filter((r) => r < 0);
  const avgWin = wins.length ? wins.reduce((a, b) => a + b, 0) / wins.length : 0;
  const avgLoss = losses.length ? losses.reduce((a, b) => a + b, 0) / losses.length : 0;
  const sumWin = wins.reduce((a, b) => a + b, 0);
  const sumLoss = Math.abs(losses.reduce((a, b) => a + b, 0));
  const profitFactor = sumLoss > 0 ? sumWin / sumLoss : 0;
  const payoff = avgLoss !== 0 ? Math.abs(avgWin / avgLoss) : 0;

  // Histogram bins: -12% .. +20% step 3%
  const edges = [-12, -9, -6, -3, 0, 3, 6, 9, 12, 15, 18];
  const bins = edges.map((lo, idx) => {
    const hi = idx < edges.length - 1 ? edges[idx + 1] : 99;
    const count = retsPct.filter((r) =>
      idx === 0 ? r < hi : idx === edges.length - 1 ? r >= lo : r >= lo && r < hi,
    ).length;
    const label = idx === 0 ? `<${hi}%` : idx === edges.length - 1 ? `${lo}%+` : `${lo}..${hi}%`;
    return { label, mid: lo + 1.5, count, isPos: lo >= 0 };
  });

  return {
    hitRate: (wins.length / Math.max(retsPct.length, 1)) * 100,
    avgWin,
    avgLoss,
    profitFactor,
    payoff,
    skew,
    mean,
    std,
    bins,
  };
}

export function computeRolling12(mrets: MonthlyReturnRow[]) {
  const out: { d: string; v1: number; v2: number; v3: number; bm: number; v1_alpha: number; v2_alpha: number; v3_alpha: number }[] = [];
  const win = 12;
  for (let i = win - 1; i < mrets.length; i++) {
    const slice = mrets.slice(i - win + 1, i + 1);
    const sh = (k: VariantId | 'bm') => {
      const arr = slice.map((x) => x[k]);
      const m = arr.reduce((a, b) => a + b, 0) / win;
      const v = arr.reduce((a, b) => a + (b - m) ** 2, 0) / (win - 1);
      return v > 0 ? Number(((m / Math.sqrt(v)) * Math.sqrt(12)).toFixed(2)) : 0;
    };
    const tot = (k: VariantId | 'bm') =>
      (slice.reduce((acc, x) => acc * (1 + x[k] / 100), 1) - 1) * 100;
    const bmTot = tot('bm');
    out.push({
      d: mrets[i].d,
      v1: sh('v1'),
      v2: sh('v2'),
      v3: sh('v3'),
      bm: sh('bm'),
      v1_alpha: Number((tot('v1') - bmTot).toFixed(1)),
      v2_alpha: Number((tot('v2') - bmTot).toFixed(1)),
      v3_alpha: Number((tot('v3') - bmTot).toFixed(1)),
    });
  }
  return out;
}

export function computeCorrelation(mrets: MonthlyReturnRow[]) {
  const keys: (VariantId | 'bm')[] = ['v1', 'v2', 'v3', 'bm'];
  const corr = (a: number[], b: number[]) => {
    const n = a.length;
    const ma = a.reduce((s, x) => s + x, 0) / n;
    const mb = b.reduce((s, x) => s + x, 0) / n;
    let num = 0;
    let da = 0;
    let db = 0;
    for (let i = 0; i < n; i++) {
      const xa = a[i] - ma;
      const xb = b[i] - mb;
      num += xa * xb;
      da += xa * xa;
      db += xb * xb;
    }
    return da > 0 && db > 0 ? num / Math.sqrt(da * db) : 0;
  };
  return keys.map((r) =>
    keys.map((c) => corr(mrets.map((x) => x[r]), mrets.map((x) => x[c]))),
  );
}

export function computeRegimeAttribution(series: SeriesPoint[], vid: VariantId) {
  const rKey = `${vid}_r` as 'v1_r' | 'v2_r' | 'v3_r';
  const buckets = {
    Stocks: { rets: [] as number[], label: 'Risk-On (Stocks ≥ 50%)' },
    Gold: { rets: [] as number[], label: 'Risk-Off (Gold ≥ 50%)' },
    Cash: { rets: [] as number[], label: 'Defense (Cash / Mixed)' },
  };
  for (let i = 1; i < series.length; i++) {
    const [s, g] = series[i][rKey];
    const ret = (series[i][vid] / series[i - 1][vid] - 1) * 100;
    if (s >= 50) buckets.Stocks.rets.push(ret);
    else if (g >= 50) buckets.Gold.rets.push(ret);
    else buckets.Cash.rets.push(ret);
  }
  const totalN = Math.max(series.length - 1, 1);
  return Object.entries(buckets).map(([name, info]) => {
    const n = info.rets.length;
    const avg = n ? info.rets.reduce((a, b) => a + b, 0) / n : 0;
    const win = n ? (info.rets.filter((r) => r > 0).length / n) * 100 : 0;
    const cum = info.rets.reduce((acc, r) => acc * (1 + r / 100), 1) - 1;
    return {
      name,
      label: info.label,
      months: n,
      pctTime: (n / totalN) * 100,
      avgRet: avg,
      winRate: win,
      cumRet: cum * 100,
    };
  });
}

export function computeMonthlyHeatmap(series: SeriesPoint[], key: VariantId | 'bm') {
  const map: Record<string, Record<number, number>> = {};
  for (let i = 1; i < series.length; i++) {
    const [yr, mo] = series[i].d.split('-');
    const r = (series[i][key] / series[i - 1][key] - 1) * 100;
    if (!map[yr]) map[yr] = {};
    map[yr][Number(mo)] = r;
  }
  // Include 2017-01 baseline as null/0 marker
  if (!map['2017']) map['2017'] = {};
  return Object.keys(map)
    .sort()
    .map((yr) => {
      const cells = Array.from({ length: 12 }, (_, idx) => {
        const m = idx + 1;
        return map[yr][m] !== undefined ? map[yr][m] : null;
      });
      const valid = cells.filter((v): v is number => v !== null);
      const ytd = (valid.reduce((acc, r) => acc * (1 + r / 100), 1) - 1) * 100;
      return { year: yr, cells, ytd };
    });
}
