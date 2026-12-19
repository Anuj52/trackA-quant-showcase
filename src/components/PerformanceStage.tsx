import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  computeSliceStats,
  sliceSeries,
  TIMEFRAMES,
  TimeframeKey,
} from '../lib/analytics';
import { ShowcaseData, VariantId, ViewMode } from '../types';

interface Props {
  data: ShowcaseData;
  mode: ViewMode;
}

const REGIME_MARKERS = [
  { date: '2018-10', label: '2018 Def' },
  { date: '2020-03', label: 'Mar 2020' },
  { date: '2022-06', label: '2022 Def' },
];

export const PerformanceStage: React.FC<Props> = ({ data, mode }) => {
  const [logScale, setLogScale] = useState(true);
  const [showBm, setShowBm] = useState(true);
  const [tf, setTf] = useState<TimeframeKey>('ALL');
  const [unit, setUnit] = useState<'base100' | 'pct'>('base100');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const activeVid: VariantId = mode === 'all' ? 'v1' : mode;
  const vInfo = data.variants[activeVid];
  const bm = data.benchmark;
  const activeIds: VariantId[] = mode === 'all' ? ['v1', 'v2', 'v3'] : [mode];

  const sliced = useMemo(() => sliceSeries(data.series, tf), [data.series, tf]);

  // Rebase equity & recompute drawdown for selected timeframe
  const chartData = useMemo(() => {
    const base = sliced[0];
    const peaks = { v1: 100, v2: 100, v3: 100, bm: 100 };
    return sliced.map((p) => {
      const v1 = (p.v1 / base.v1) * 100;
      const v2 = (p.v2 / base.v2) * 100;
      const v3 = (p.v3 / base.v3) * 100;
      const bmV = (p.bm / base.bm) * 100;
      peaks.v1 = Math.max(peaks.v1, v1);
      peaks.v2 = Math.max(peaks.v2, v2);
      peaks.v3 = Math.max(peaks.v3, v3);
      peaks.bm = Math.max(peaks.bm, bmV);
      return {
        ...p,
        v1_plot: unit === 'pct' ? v1 - 100 : v1,
        v2_plot: unit === 'pct' ? v2 - 100 : v2,
        v3_plot: unit === 'pct' ? v3 - 100 : v3,
        bm_plot: unit === 'pct' ? bmV - 100 : bmV,
        v1_dd: (v1 / peaks.v1 - 1) * 100,
        v2_dd: (v2 / peaks.v2 - 1) * 100,
        v3_dd: (v3 / peaks.v3 - 1) * 100,
      };
    });
  }, [sliced, unit]);

  const liveStats = useMemo(
    () => computeSliceStats(sliced, activeVid),
    [sliced, activeVid],
  );
  const liveBmStats = useMemo(() => computeSliceStats(sliced, 'bm'), [sliced]);

  // Use exact daily stats from check_my_strategy when viewing Full 17-24
  const isFull = tf === 'ALL';
  const dispCagr = isFull ? vInfo.cagr : liveStats.cagr;
  const dispDd = isFull ? vInfo.max_dd : liveStats.maxDd;
  const dispSr = isFull ? vInfo.sharpe : liveStats.sharpe;
  const refCagr = isFull ? bm.cagr : liveBmStats.cagr;
  const refDd = isFull ? bm.max_dd : liveBmStats.maxDd;
  const refSr = isFull ? bm.sharpe : liveBmStats.sharpe;

  const holdoutStart = useMemo(
    () => chartData.find((p) => p.h)?.d ?? null,
    [chartData],
  );
  const lastDate = chartData[chartData.length - 1]?.d ?? '2024-06';
  const regimeKey = `${activeVid}_r` as 'v1_r' | 'v2_r' | 'v3_r';

  const avgRegime = useMemo(() => {
    const n = sliced.length || 1;
    let st = 0;
    let gd = 0;
    let cs = 0;
    for (const p of sliced) {
      const [s, g, c] = p[regimeKey];
      st += s;
      gd += g;
      cs += c;
    }
    return { stocks: st / n, gold: gd / n, cash: cs / n };
  }, [sliced, regimeKey]);

  const markerPositions = useMemo(() => {
    const total = sliced.length;
    return REGIME_MARKERS.map((m) => {
      const idx = sliced.findIndex((p) => p.d >= m.date && p.d <= lastDate);
      if (idx < 0 || sliced[idx].d < sliced[0].d) return null;
      return { ...m, pct: ((idx + 0.5) / total) * 100 };
    }).filter(Boolean) as { date: string; label: string; pct: number }[];
  }, [sliced, lastDate]);

  const effectiveLog = logScale && unit === 'base100';

  return (
    <section className="stage-card" aria-label="Performance instrument deck">
      {/* Live Timeframe Preset Bar */}
      <div className="stage-tf-bar">
        <div className="seg" role="group" aria-label="Timeframe presets">
          {TIMEFRAMES.map((item) => (
            <button
              key={item.key}
              className={tf === item.key ? 'active' : ''}
              onClick={() => setTf(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="stage-controls">
          <div className="seg" role="group" aria-label="Unit toggle">
            <button
              className={unit === 'base100' ? 'active' : ''}
              onClick={() => setUnit('base100')}
            >
              100 Base
            </button>
            <button
              className={unit === 'pct' ? 'active' : ''}
              onClick={() => setUnit('pct')}
            >
              % Return
            </button>
          </div>
          <div className="seg" role="group" aria-label="Scale toggle">
            <button
              className={effectiveLog ? 'active' : ''}
              disabled={unit === 'pct'}
              style={{ opacity: unit === 'pct' ? 0.35 : 1 }}
              onClick={() => setLogScale(true)}
            >
              Log
            </button>
            <button
              className={!effectiveLog ? 'active' : ''}
              onClick={() => setLogScale(false)}
            >
              Linear
            </button>
          </div>
          <button
            className={`stage-toggle ${showBm ? 'active' : ''}`}
            onClick={() => setShowBm((s) => !s)}
          >
            <span
              className="legend-swatch dashed"
              style={{ width: 12, borderTopColor: showBm ? '#A1A6AF' : '#555B66' }}
            />
            BM
          </button>
        </div>
      </div>

      {/* Live Recomputed KPI Readout Strip */}
      <div className="stage-top">
        <div className="kpi-strip">
          <div className="stage-kpi">
            <span className="lbl">{isFull ? `CAGR (${activeVid})` : `Ann. CAGR (${tf})`}</span>
            <span className="val mono">{dispCagr.toFixed(1)}%</span>
            <span className={`delta mono ${dispCagr - refCagr >= 0 ? 'pos' : 'amber'}`}>
              {dispCagr - refCagr >= 0 ? '+' : ''}
              {(dispCagr - refCagr).toFixed(1)} pts vs BM
            </span>
          </div>
          <div className="stage-kpi">
            <span className="lbl">Max Drawdown</span>
            <span className="val mono">{dispDd.toFixed(1)}%</span>
            <span className={`delta mono ${dispDd - refDd >= 0 ? 'pos' : 'amber'}`}>
              {dispDd - refDd >= 0 ? '+' : ''}
              {(dispDd - refDd).toFixed(1)} pts vs BM
            </span>
          </div>
          <div className="stage-kpi">
            <span className="lbl">{isFull ? 'Sharpe (Daily)' : 'Sharpe (Monthly)'}</span>
            <span className="val mono">{dispSr.toFixed(2)}</span>
            <span className={`delta mono ${dispSr - refSr >= 0 ? 'pos' : 'amber'}`}>
              {dispSr - refSr >= 0 ? '+' : ''}
              {(dispSr - refSr).toFixed(2)} vs {refSr.toFixed(2)}
            </span>
          </div>
          <div className="stage-kpi">
            <span className="lbl">Total Return</span>
            <span className="val mono">+{liveStats.totalRet.toFixed(0)}%</span>
            <span className="delta mono">{liveStats.months} months · vol {liveStats.vol.toFixed(1)}%</span>
          </div>
          <div className="stage-kpi">
            <span className="lbl">Win Months</span>
            <span className="val mono">{liveStats.winRate.toFixed(0)}%</span>
            <span className="delta mono">
              best +{liveStats.bestMonth.toFixed(1)}% / {liveStats.worstMonth.toFixed(1)}%
            </span>
          </div>
          <div className="stage-kpi">
            <span className="lbl">{isFull ? '2x Cost SR' : 'BM Return'}</span>
            <span className="val mono">
              {isFull ? vInfo.sharpe_2x.toFixed(2) : `+${liveBmStats.totalRet.toFixed(0)}%`}
            </span>
            <span className="delta mono">
              {isFull ? `turn ${vInfo.turnover.toFixed(1)}x/yr` : `vol ${liveBmStats.vol.toFixed(1)}%`}
            </span>
          </div>
        </div>
      </div>

      {/* Equity Curve */}
      <div className="stage-chart-title">
        <span>
          Equity Curve · {unit === 'base100' ? 'Rebased = 100' : 'Cumulative %'} · {sliced[0].d} → {lastDate}
        </span>
        <div className="stage-legend">
          {activeIds.map((vid) => (
            <span key={vid} className="legend-item">
              <i
                className="legend-swatch"
                style={{ background: data.variants[vid].colorDark }}
              />
              {vid} · {data.variants[vid].label}
            </span>
          ))}
          {showBm && (
            <span className="legend-item">
              <i className="legend-swatch dashed" />
              H TO H BM
            </span>
          )}
        </div>
      </div>

      <div style={{ width: '100%', height: 280 }}>
        <ResponsiveContainer>
          <LineChart
            data={chartData}
            syncId="perf-stage"
            margin={{ top: 8, right: 14, left: 0, bottom: 2 }}
          >
            <CartesianGrid stroke="#1E222A" strokeDasharray="2 4" vertical={false} />
            {holdoutStart && (
              <ReferenceArea
                x1={holdoutStart}
                x2={lastDate}
                fill="#3B82F6"
                fillOpacity={0.07}
                label={{
                  value: 'HOLDOUT 22H2–24H1',
                  position: 'insideTopRight',
                  fill: '#7E8796',
                  fontSize: 9.5,
                  fontFamily: 'JetBrains Mono',
                  offset: 8,
                }}
              />
            )}
            {unit === 'pct' && (
              <ReferenceLine y={0} stroke="#3D434F" strokeDasharray="3 3" />
            )}
            <XAxis
              dataKey="d"
              tick={{ fill: '#6F7580', fontSize: 10, fontFamily: 'JetBrains Mono' }}
              tickLine={false}
              axisLine={{ stroke: '#242830' }}
              minTickGap={42}
            />
            <YAxis
              scale={effectiveLog ? 'log' : 'auto'}
              domain={effectiveLog ? ['auto', 'auto'] : ['auto', 'auto']}
              tick={{ fill: '#6F7580', fontSize: 10, fontFamily: 'JetBrains Mono' }}
              tickLine={false}
              axisLine={false}
              width={52}
              tickFormatter={(v: number) =>
                unit === 'pct'
                  ? `${v >= 0 ? '+' : ''}${Math.round(v)}%`
                  : v >= 1000
                  ? `${(v / 1000).toFixed(1)}k`
                  : `${Math.round(v)}`
              }
            />
            <Tooltip
              cursor={{ stroke: '#3D434F', strokeWidth: 1 }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div className="glass-tip mono">
                    <div className="glass-tip-title">
                      {label}
                      {String(label) > '2022-06' ? ' · Holdout' : ' · Dev'}
                    </div>
                    {payload.map((entry) => (
                      <div key={entry.dataKey as string} className="glass-tip-row">
                        <span style={{ color: entry.color }}>{entry.name}</span>
                        <strong>
                          {unit === 'pct'
                            ? `${Number(entry.value) >= 0 ? '+' : ''}${Number(entry.value).toFixed(1)}%`
                            : Number(entry.value).toFixed(1)}
                        </strong>
                      </div>
                    ))}
                  </div>
                );
              }}
            />
            {showBm && (
              <Line
                type="monotone"
                dataKey="bm_plot"
                name="H TO H BM"
                stroke="#8A8F98"
                strokeWidth={1.6}
                strokeDasharray="4 4"
                dot={false}
                isAnimationActive={false}
              />
            )}
            {activeIds.map((vid) => (
              <Line
                key={vid}
                type="monotone"
                dataKey={`${vid}_plot`}
                name={`${vid} (${data.variants[vid].label})`}
                stroke={data.variants[vid].colorDark}
                strokeWidth={mode === 'all' && vid !== 'v1' ? 1.9 : 2.3}
                dot={false}
                activeDot={{ r: 4, stroke: '#121417', strokeWidth: 1.5 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="stage-divider" />

      {/* Integrated Underwater Drawdown Track */}
      <div className="stage-chart-title">
        <span>Underwater Drawdown (%) · Rebased to {sliced[0].d} · Dashed = Full BM MaxDD ({bm.max_dd.toFixed(1)}%)</span>
      </div>
      <div style={{ width: '100%', height: 112 }}>
        <ResponsiveContainer>
          <AreaChart
            data={chartData}
            syncId="perf-stage"
            margin={{ top: 4, right: 14, left: 0, bottom: 0 }}
          >
            <CartesianGrid stroke="#1E222A" strokeDasharray="2 4" vertical={false} />
            {holdoutStart && (
              <ReferenceArea x1={holdoutStart} x2={lastDate} fill="#3B82F6" fillOpacity={0.05} />
            )}
            <ReferenceLine
              y={bm.max_dd}
              stroke="#E14B4B"
              strokeDasharray="4 4"
              strokeOpacity={0.7}
            />
            <XAxis dataKey="d" hide />
            <YAxis
              domain={[-28, 0]}
              ticks={[-26.3, -14, 0]}
              tick={{ fill: '#6F7580', fontSize: 10, fontFamily: 'JetBrains Mono' }}
              tickLine={false}
              axisLine={false}
              width={52}
              tickFormatter={(v: number) => `${v}%`}
            />
            <Tooltip
              cursor={{ stroke: '#3D434F', strokeWidth: 1 }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div className="glass-tip mono">
                    <div className="glass-tip-title">{label} Drawdown</div>
                    {payload.map((entry) => (
                      <div key={entry.dataKey as string} className="glass-tip-row">
                        <span style={{ color: entry.color }}>{entry.name}</span>
                        <strong>{Number(entry.value).toFixed(1)}%</strong>
                      </div>
                    ))}
                  </div>
                );
              }}
            />
            {activeIds.map((vid) => (
              <Area
                key={vid}
                type="monotone"
                dataKey={`${vid}_dd`}
                name={vid}
                stroke={mode === 'all' ? data.variants[vid].colorDark : '#E14B4B'}
                strokeWidth={1.5}
                fill={mode === 'all' ? data.variants[vid].colorDark : '#E14B4B'}
                fillOpacity={mode === 'all' ? 0.08 : 0.16}
                isAnimationActive={false}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Slim Interactive Regime Bar */}
      <div className="regime-wrap">
        <div className="regime-head">
          <span className="mono">
            REGIME ({activeVid.toUpperCase()}) · Avg{' '}
            <strong style={{ color: '#93C5FD' }}>Stocks {avgRegime.stocks.toFixed(0)}%</strong> ·{' '}
            <strong style={{ color: '#D4A349' }}>Gold {avgRegime.gold.toFixed(0)}%</strong> ·{' '}
            <strong style={{ color: '#9CA3AF' }}>Cash {avgRegime.cash.toFixed(0)}%</strong>
          </span>
          <span className="mono" style={{ color: hoverIdx !== null ? '#F5F6F8' : '#7E8796' }}>
            {hoverIdx !== null
              ? `${sliced[hoverIdx].d} → S ${sliced[hoverIdx][regimeKey][0].toFixed(0)}% · G ${sliced[hoverIdx][regimeKey][1].toFixed(0)}% · C ${sliced[hoverIdx][regimeKey][2].toFixed(0)}%`
              : 'Hover bar for monthly sleeve split'}
          </span>
        </div>
        <div className="regime-bar" onMouseLeave={() => setHoverIdx(null)}>
          {sliced.map((p, idx) => {
            const [s, g, c] = p[regimeKey];
            const sum = Math.max(s + g + c, 1);
            return (
              <div
                key={p.d}
                className="regime-slice"
                onMouseEnter={() => setHoverIdx(idx)}
              >
                <div style={{ height: `${(s / sum) * 100}%`, background: '#2F5FA8' }} />
                <div style={{ height: `${(g / sum) * 100}%`, background: '#D4A349' }} />
                <div style={{ height: `${(c / sum) * 100}%`, background: '#4B5260' }} />
              </div>
            );
          })}
        </div>
        {markerPositions.length > 0 && (
          <div className="regime-markers mono">
            {markerPositions.map((m) => (
              <span
                key={m.date}
                className="regime-marker"
                style={{ left: `${m.pct}%` }}
              >
                ▲ {m.label}
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
