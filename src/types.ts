export type VariantId = 'v1' | 'v2' | 'v3';
export type ViewMode = VariantId | 'all';

export interface VariantInfo {
  id: VariantId;
  label: string;
  role: string;
  file: string;
  colorLight: string;
  colorDark: string;
  cagr: number;
  max_dd: number;
  sharpe: number;
  calmar: number;
  vol: number;
  sharpe_2x: number;
  cagr_2x: number;
  turnover: number;
  cvar95: number;
  sweep_med: number;
  sweep_worst: number;
  med_20half: number;
  worst_20half: number;
  sparkline: number[];
}

export interface SeriesPoint {
  d: string;
  h: boolean;
  bm: number;
  bm_dd: number;
  v1: number;
  v1_dd: number;
  v1_r: [number, number, number];
  v2: number;
  v2_dd: number;
  v2_r: [number, number, number];
  v3: number;
  v3_dd: number;
  v3_r: [number, number, number];
}

export interface AnnualRow {
  year: string;
  v1: number;
  v2: number;
  v3: number;
  bm: number;
}

export interface SweepPoint {
  param: number;
  sharpe: number;
}

export interface LogEntry {
  id: string;
  title: string;
  sharpe: number;
  dd: number;
  status: 'Submitted' | 'Breakthrough' | 'Rejected';
  note: string;
}

export interface ShowcaseData {
  benchmark: { cagr: number; max_dd: number; sharpe: number };
  variants: Record<VariantId, VariantInfo>;
  series: SeriesPoint[];
  annual: AnnualRow[];
  sweeps: Record<VariantId, Record<'mom_win' | 'top_n' | 'mkt_win', SweepPoint[]>>;
  halves: Record<VariantId, { '1x': number[]; '2x': number[] }>;
  audit: {
    versions_tested: number;
    dsr: number;
    pbo: number;
    lookahead_diff: string;
    cut_dates: number;
    illiquid_at_entry: number;
    ex_top5_cagr: number;
    ex_top5_sharpe: number;
  };
  log: LogEntry[];
}
