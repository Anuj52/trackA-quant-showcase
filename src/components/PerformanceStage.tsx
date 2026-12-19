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
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const activeVid: VariantId = mode === 'all' ? 'v1' : mode;
  const vInfo = data.variants[activeVid];
  const bm = data.benchmark;

  const activeIds: VariantId[] = mode === 'all' ? ['v1', 'v2', 'v3'] : [mode];

  const holdoutStart = useMemo(
    () => data.series.find((p) => p.h)?.d ?? '2022-07',
    [data.series],
  );
  const lastDate = data.series[data.series.length - 1]?.d ?? '2024-06';

  const regimeKey = `${activeVid}_r` as 'v1_r' | 'v2_r' | 'v3_r';

  const avgRegime = useMemo(() => {
    const n = data.series.length || 1;
    let st = 0;
    let gd = 0;
    let cs = 0;
    for (const p of data.series) {
      const [s, g, c] = p[regimeKey];
      st += s;
      gd += g;
      cs += c;
    }
    return { stocks: st / n, gold: gd / n, cash: cs / n };
  }, [data.series, regimeKey]);

  const markerPositions = useMemo(() => {
    const total = data.series.length;
    return REGIME_MARKERS.map((m) => {
      const idx = data.series.findIndex((p) => p.d >= m.date);
      return idx >= 0 ? { ...m, pct: ((idx + 0.5) / total) * 100 } : null;
    }).filter(Boolean) as { date: string; label: string; pct: number }[];
  }, [data.series]);

  const deltaCagr = vInfo.cagr - bm.cagr;
  const deltaDd = vInfo.max_dd - bm.max_dd;
  const deltaSr = vInfo.sharpe - bm.sharpe;

  return (
    <section className="stage-card" aria-label="Performance instrument deck">
      <div className="stage-top">
        <div className="kpi-strip">
          <div className="stage-kpi">
            <span className="lbl">CAGR ({mode === 'all' ? 'v1 Ref' : mode})</span>
            <span className="val mono">{vInfo.cagr.toFixed(1)}%</span>
            <span className={`delta mono ${deltaCagr >= 0 ? 'pos' : 'amber'}`}>
              {deltaCagr >= 0 ? '+' : ''}
              {deltaCagr.toFixed(1)} pts vs BM
            </span>
          </div>
          <div className="stage-kpi">
            <span className="lbl">Max Drawdown</span>
            <span className="val mono">{vInfo.max_dd.toFixed(1)}%</span>
            <span className={`delta mono ${deltaDd >= 0 ? 'pos' : 'amber'}`}>
              {deltaDd >= 0 ? '+' : ''}
              {deltaDd.toFixed(1)} pts vs BM
            </span>
          </div>
          <div className="stage-kpi">
            <span className="lbl">Sharpe (1x)</span>
            <span className="val mono">{vInfo.sharpe.toFixed(2)}</span>
            <span className={`delta mono ${deltaSr >= 0 ? 'pos' : 'amber'}`}>
              {deltaSr >= 0 ? '+' : ''}
              {deltaSr.toFixed(2)} vs {bm.sharpe.toFixed(2)}
            </span>
          </div>
          <div className="stage-kpi">
            <span className="lbl">2x Cost SR</span>
            <span className="val mono">{vInfo.sharpe_2x.toFixed(2)}</span>
            <span className="delta mono">{vInfo.cagr_2x.toFixed(1)}% CAGR</span>
          </div>
          <div className="stage-kpi">
            <span className="lbl">Turnover</span>
            <span className="val mono">{vInfo.turnover.toFixed(1)}x</span>
            <span className="delta mono">per year</span>
          </div>
          <div className="stage-kpi">
            <span className="lbl">±20% Worst</span>
            <span className="val mono">{vInfo.sweep_worst.toFixed(2)}</span>
            <span className="delta mono">med {vInfo.sweep_med.toFixed(2)}</span>
          </div>
        </div>

        <div className="stage-controls">
          <div className="seg" role="group" aria-label="Scale toggle">
            <button
              className={logScale ? 'active' : ''}
              onClick={() => setLogScale(true)}
            >
              Log
            </button>
            <button
              className={!logScale ? 'active' : ''}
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
            Benchmark
          </button>
        </div>
      </div>

      {/* Equity Curve */}
      <div className="stage-chart-title">
        <span>Equity Growth · Base = 100 · Monthly (2017–2024 H1)</span>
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
              H TO H BM (annualized ref)
            </span>
          )}
        </div>
      </div>

      <div style={{ width: '100%', height: 280 }}>
        <ResponsiveContainer>
          <LineChart
            data={data.series}
            syncId="perf-stage"
            margin={{ top: 8, right: 14, left: 0, bottom: 2 }}
          >
            <CartesianGrid stroke="#1E222A" strokeDasharray="2 4" vertical={false} />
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
            <XAxis
              dataKey="d"
              tick={{ fill: '#6F7580', fontSize: 10, fontFamily: 'JetBrains Mono' }}
              tickLine={false}
              axisLine={{ stroke: '#242830' }}
              minTickGap={42}
            />
            <YAxis
              scale={logScale ? 'log' : 'auto'}
              domain={logScale ? ['auto', 'auto'] : [0, 'auto']}
              tick={{ fill: '#6F7580', fontSize: 10, fontFamily: 'JetBrains Mono' }}
              tickLine={false}
              axisLine={false}
              width={48}
              tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${Math.round(v)}`)}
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
                        <span style={{ color: entry.color }}>
                          {entry.name}
                        </span>
                        <strong>{Number(entry.value).toFixed(1)}</strong>
                      </div>
                    ))}
                  </div>
                );
              }}
            />
            {showBm && (
              <Line
                type="monotone"
                dataKey="bm"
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
                dataKey={vid}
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
        <span>Underwater Drawdown (%) · Dashed Line = BM MaxDD ({bm.max_dd.toFixed(1)}%)</span>
      </div>
      <div style={{ width: '100%', height: 112 }}>
        <ResponsiveContainer>
          <AreaChart
            data={data.series}
            syncId="perf-stage"
            margin={{ top: 4, right: 14, left: 0, bottom: 0 }}
          >
            <CartesianGrid stroke="#1E222A" strokeDasharray="2 4" vertical={false} />
            <ReferenceArea x1={holdoutStart} x2={lastDate} fill="#3B82F6" fillOpacity={0.05} />
            <ReferenceLine
              y={bm.max_dd}
              stroke="#E14B4B"
              strokeDasharray="4 4"
              strokeOpacity={0.75}
            />
            <XAxis dataKey="d" hide />
            <YAxis
              domain={[-30, 0]}
              ticks={[-26.3, -15, 0]}
              tick={{ fill: '#6F7580', fontSize: 10, fontFamily: 'JetBrains Mono' }}
              tickLine={false}
              axisLine={false}
              width={48}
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
            REGIME ALLOCATION ({activeVid.toUpperCase()}) · Avg{' '}
            <strong style={{ color: '#93C5FD' }}>Stocks {avgRegime.stocks.toFixed(0)}%</strong> ·{' '}
            <strong style={{ color: '#D4A349' }}>Gold {avgRegime.gold.toFixed(0)}%</strong> ·{' '}
            <strong style={{ color: '#9CA3AF' }}>Cash {avgRegime.cash.toFixed(0)}%</strong>
          </span>
          <span className="mono" style={{ color: hoverIdx !== null ? '#F5F6F8' : '#7E8796' }}>
            {hoverIdx !== null
              ? `${data.series[hoverIdx].d} → S ${data.series[hoverIdx][regimeKey][0].toFixed(0)}% · G ${data.series[hoverIdx][regimeKey][1].toFixed(0)}% · C ${data.series[hoverIdx][regimeKey][2].toFixed(0)}%`
              : 'Hover bar for monthly split'}
          </span>
        </div>
        <div className="regime-bar" onMouseLeave={() => setHoverIdx(null)}>
          {data.series.map((p, idx) => {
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
      </div>
    </section>
  );
};
