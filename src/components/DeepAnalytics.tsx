import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import {
  computeCorrelation,
  computeDistribution,
  computeMonthlyHeatmap,
  computeRegimeAttribution,
  computeRolling12,
  getMonthlyReturns,
} from '../lib/analytics';
import { ShowcaseData, VariantId, ViewMode } from '../types';

interface Props {
  data: ShowcaseData;
  mode: ViewMode;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function heatBg(val: number | null): { bg: string; fg: string } {
  if (val === null) return { bg: '#F4F3EF', fg: '#B5B8BF' };
  const intensity = Math.min(1, Math.abs(val) / 14);
  if (val >= 0) {
    const a = 0.1 + intensity * 0.68;
    return {
      bg: `rgba(15, 157, 122, ${a.toFixed(2)})`,
      fg: intensity > 0.52 ? '#FFFFFF' : '#0B3B2E',
    };
  }
  const a = 0.1 + intensity * 0.68;
  return {
    bg: `rgba(225, 75, 75, ${a.toFixed(2)})`,
    fg: intensity > 0.5 ? '#FFFFFF' : '#651616',
  };
}

export const DeepAnalytics: React.FC<Props> = ({ data, mode }) => {
  const [rollView, setRollView] = useState<'sharpe' | 'alpha'>('sharpe');
  const activeVid: VariantId = mode === 'all' ? 'v1' : mode;
  const activeIds: VariantId[] = mode === 'all' ? ['v1', 'v2', 'v3'] : [mode];

  const mrets = useMemo(() => getMonthlyReturns(data.series), [data.series]);
  const heatmap = useMemo(() => computeMonthlyHeatmap(data.series, activeVid), [data.series, activeVid]);
  const rolling = useMemo(() => computeRolling12(mrets), [mrets]);
  const dist = useMemo(
    () => computeDistribution(mrets.map((r) => r[activeVid])),
    [mrets, activeVid],
  );
  const corrMatrix = useMemo(() => computeCorrelation(mrets), [mrets]);
  const regimeAttr = useMemo(
    () => computeRegimeAttribution(data.series, activeVid),
    [data.series, activeVid],
  );

  const frontierPts = useMemo(() => {
    const pts = (['v1', 'v2', 'v3'] as VariantId[]).map((vid) => ({
      name: vid,
      label: data.variants[vid].label,
      vol: data.variants[vid].vol,
      cagr: data.variants[vid].cagr,
      sharpe: data.variants[vid].sharpe,
      color: data.variants[vid].colorLight,
      z: 180,
    }));
    // Benchmark approx vol from published CAGR/Sharpe (34.2 / 1.63 ~ 21.0%)
    pts.push({
      name: 'bm' as VariantId,
      label: 'H TO H BM',
      vol: Number((data.benchmark.cagr / data.benchmark.sharpe).toFixed(1)),
      cagr: data.benchmark.cagr,
      sharpe: data.benchmark.sharpe,
      color: '#8A8F98',
      z: 140,
    });
    return pts;
  }, [data]);

  const corrLabels = ['v1', 'v2', 'v3', 'BM'];

  return (
    <>
      {/* 1. Monthly Return Heatmap */}
      <div className="module" style={{ marginBottom: 16 }}>
        <div className="module-head">
          <div>
            <h2 className="display">Monthly Return Matrix — {activeVid.toUpperCase()} ({data.variants[activeVid].label})</h2>
            <p>Color-coded monthly returns (%) with compounded YTD · hover any cell for exact value</p>
          </div>
          <div className="mono" style={{ display: 'flex', gap: 10, fontSize: 10.5, color: '#7B8089', alignItems: 'center' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <i style={{ width: 10, height: 10, borderRadius: 2, background: 'rgba(225,75,75,0.65)', display: 'inline-block' }} /> -10%
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <i style={{ width: 10, height: 10, borderRadius: 2, background: '#F4F3EF', border: '1px solid #E4E2DC', display: 'inline-block' }} /> 0%
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <i style={{ width: 10, height: 10, borderRadius: 2, background: 'rgba(15,157,122,0.65)', display: 'inline-block' }} /> +10%
            </span>
          </div>
        </div>

        <div className="tbl-wrap">
          <table className="heat-table mono">
            <thead>
              <tr>
                <th>Year</th>
                {MONTHS.map((m) => (
                  <th key={m}>{m}</th>
                ))}
                <th className="ytd-col">YTD</th>
              </tr>
            </thead>
            <tbody>
              {heatmap.map((row) => (
                <tr key={row.year}>
                  <td className="yr-col">{row.year}</td>
                  {row.cells.map((val, idx) => {
                    const style = heatBg(val);
                    return (
                      <td
                        key={idx}
                        className="heat-cell"
                        title={`${row.year}-${String(idx + 1).padStart(2, '0')}: ${val === null ? 'Base' : val.toFixed(2) + '%'}`}
                        style={{ background: style.bg, color: style.fg }}
                      >
                        {val === null ? '—' : `${val >= 0 ? '' : ''}${val.toFixed(1)}`}
                      </td>
                    );
                  })}
                  <td
                    className="ytd-col"
                    style={{
                      color: row.ytd >= 0 ? '#047857' : '#B91C1C',
                      fontWeight: 700,
                    }}
                  >
                    {row.ytd >= 0 ? '+' : ''}
                    {row.ytd.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Rolling 12M Sharpe/Alpha + Return Distribution */}
      <div className="bento-asym">
        <div className="module">
          <div className="module-head">
            <div>
              <h2 className="display">
                {rollView === 'sharpe' ? 'Rolling 12-Month Sharpe' : 'Rolling 12-Month Excess Return vs. BM (%)'}
              </h2>
              <p>Tracks regime adaptability through 2018, Mar 2020, 2022, and 2023–24</p>
            </div>
            <div className="seg light">
              <button className={rollView === 'sharpe' ? 'active' : ''} onClick={() => setRollView('sharpe')}>
                12M Sharpe
              </button>
              <button className={rollView === 'alpha' ? 'active' : ''} onClick={() => setRollView('alpha')}>
                12M Alpha
              </button>
            </div>
          </div>

          <div style={{ width: '100%', height: 245 }}>
            <ResponsiveContainer>
              <LineChart data={rolling} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="#ECEAE4" strokeDasharray="3 3" vertical={false} />
                <ReferenceLine y={0} stroke="#121417" strokeOpacity={0.35} />
                {rollView === 'sharpe' && (
                  <ReferenceLine y={1.63} stroke="#8A8F98" strokeDasharray="4 4" />
                )}
                <XAxis
                  dataKey="d"
                  tick={{ fill: '#7B8089', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E4E2DC' }}
                  minTickGap={42}
                />
                <YAxis
                  tick={{ fill: '#7B8089', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => (rollView === 'alpha' ? `${v}%` : v.toFixed(1))}
                />
                <Tooltip
                  cursor={{ stroke: '#A1A6AF', strokeWidth: 1 }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div className="glass-tip mono">
                        <div className="glass-tip-title">{label} (Trailing 12M)</div>
                        {payload.map((entry) => (
                          <div key={entry.dataKey as string} className="glass-tip-row">
                            <span style={{ color: entry.color }}>{entry.name}</span>
                            <strong>
                              {Number(entry.value) >= 0 && rollView === 'alpha' ? '+' : ''}
                              {Number(entry.value).toFixed(rollView === 'alpha' ? 1 : 2)}
                              {rollView === 'alpha' ? '%' : ''}
                            </strong>
                          </div>
                        ))}
                      </div>
                    );
                  }}
                />
                {rollView === 'sharpe' && (
                  <Line
                    type="monotone"
                    dataKey="bm"
                    name="BM"
                    stroke="#8A8F98"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
                {activeIds.map((vid) => (
                  <Line
                    key={vid}
                    type="monotone"
                    dataKey={rollView === 'sharpe' ? vid : `${vid}_alpha`}
                    name={vid}
                    stroke={data.variants[vid].colorLight}
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="module">
          <div className="module-head">
            <div>
              <h2 className="display">Return Distribution ({activeVid})</h2>
              <p>{mrets.length} monthly observations · positive-skew payoff profile</p>
            </div>
          </div>

          <div style={{ width: '100%', height: 155 }}>
            <ResponsiveContainer>
              <BarChart data={dist.bins} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid stroke="#ECEAE4" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#7B8089', fontSize: 8.8, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E4E2DC' }}
                  interval={1}
                />
                <YAxis
                  tick={{ fill: '#7B8089', fontSize: 9.5, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(18,20,23,0.04)' }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div className="glass-tip mono">
                        <div className="glass-tip-title">{label}</div>
                        <div className="glass-tip-row">
                          <span>Months</span>
                          <strong>{payload[0].value}</strong>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="count" radius={[3, 3, 0, 0]} isAnimationActive={false}>
                  {dist.bins.map((b, i) => (
                    <Cell key={i} fill={b.isPos ? data.variants[activeVid].colorLight : '#E14B4B'} fillOpacity={0.82} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mini-stat-grid mono">
            <div><span>Hit Rate</span><strong>{dist.hitRate.toFixed(1)}%</strong></div>
            <div><span>Profit Factor</span><strong>{dist.profitFactor.toFixed(2)}</strong></div>
            <div><span>Avg Win</span><strong style={{ color: '#047857' }}>+{dist.avgWin.toFixed(1)}%</strong></div>
            <div><span>Avg Loss</span><strong style={{ color: '#B91C1C' }}>{dist.avgLoss.toFixed(1)}%</strong></div>
            <div><span>Payoff Ratio</span><strong>{dist.payoff.toFixed(2)}x</strong></div>
            <div><span>Skewness</span><strong>{dist.skew >= 0 ? '+' : ''}{dist.skew.toFixed(2)}</strong></div>
          </div>
        </div>
      </div>

      {/* 3. Risk-Return Frontier, Correlation Matrix, and Regime Attribution */}
      <div className="bento-3">
        <div className="module">
          <div className="module-head">
            <div>
              <h2 className="display">Risk–Return Map</h2>
              <p>Ann. Vol (%) vs. CAGR (%)</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 210 }}>
            <ResponsiveContainer>
              <ScatterChart margin={{ top: 12, right: 18, left: -12, bottom: 4 }}>
                <CartesianGrid stroke="#ECEAE4" strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  dataKey="vol"
                  name="Vol"
                  domain={[18, 22.5]}
                  unit="%"
                  tick={{ fill: '#7B8089', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E4E2DC' }}
                />
                <YAxis
                  type="number"
                  dataKey="cagr"
                  name="CAGR"
                  domain={[32, 40]}
                  unit="%"
                  tick={{ fill: '#7B8089', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={false}
                />
                <ZAxis type="number" dataKey="z" range={[110, 220]} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3', stroke: '#8A8F98' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload;
                    return (
                      <div className="glass-tip mono">
                        <div className="glass-tip-title">{p.name.toUpperCase()} · {p.label}</div>
                        <div className="glass-tip-row"><span>CAGR</span><strong>{p.cagr}%</strong></div>
                        <div className="glass-tip-row"><span>Vol</span><strong>{p.vol}%</strong></div>
                        <div className="glass-tip-row"><span>Sharpe</span><strong>{p.sharpe}</strong></div>
                      </div>
                    );
                  }}
                />
                <Scatter data={frontierPts} isAnimationActive={false}>
                  {frontierPts.map((pt) => (
                    <Cell key={pt.name} fill={pt.color} stroke="#FFFFFF" strokeWidth={2} />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <div className="stage-legend mono" style={{ justifyContent: 'center', color: '#4A4E57', fontSize: 10.5 }}>
            {frontierPts.map((pt) => (
              <span key={pt.name} className="legend-item">
                <i style={{ width: 8, height: 8, borderRadius: '50%', background: pt.color, display: 'inline-block' }} />
                {pt.name.toUpperCase()}
              </span>
            ))}
          </div>
        </div>

        <div className="module">
          <div className="module-head">
            <div>
              <h2 className="display">Return Correlation</h2>
              <p>Pairwise monthly Pearson ρ</p>
            </div>
          </div>
          <table className="corr-table mono">
            <thead>
              <tr>
                <th />
                {corrLabels.map((l) => (
                  <th key={l}>{l}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {corrMatrix.map((row, ri) => (
                <tr key={corrLabels[ri]}>
                  <td className="yr-col">{corrLabels[ri]}</td>
                  {row.map((val, ci) => {
                    const isDiag = ri === ci;
                    const bg = isDiag
                      ? '#121417'
                      : `rgba(37, 99, 235, ${Math.max(0.06, (val - 0.65) * 0.95).toFixed(2)})`;
                    const fg = isDiag ? '#FFFFFF' : val > 0.9 ? '#1E3A8A' : '#1E293B';
                    return (
                      <td key={ci} style={{ background: bg, color: fg }}>
                        {val.toFixed(2)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{ fontSize: 11, color: '#7B8089', margin: '12px 0 0', lineHeight: 1.45 }}>
            Lower correlation vs. BM reflects Gold/Cash defense &amp; distinct ranking mechanics; `v2` vs. `v3` carries the lowest internal overlap ({corrMatrix[1][2].toFixed(2)}).
          </p>
        </div>

        <div className="module">
          <div className="module-head">
            <div>
              <h2 className="display">Regime Attribution ({activeVid})</h2>
              <p>Monthly return split by active sleeve</p>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {regimeAttr.map((b) => {
              const dotCol = b.name === 'Stocks' ? '#2563EB' : b.name === 'Gold' ? '#D4A349' : '#64748B';
              return (
                <div key={b.name} className="regime-attr-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 600, fontSize: 12.5 }}>
                      <i style={{ width: 8, height: 8, borderRadius: '50%', background: dotCol }} />
                      {b.label}
                    </span>
                    <span className="mono" style={{ fontSize: 11, color: '#7B8089' }}>
                      {b.months} mo ({b.pctTime.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                    <span style={{ color: '#4A4E57' }}>Avg: <b style={{ color: b.avgRet >= 0 ? '#047857' : '#B91C1C' }}>{b.avgRet >= 0 ? '+' : ''}{b.avgRet.toFixed(2)}%</b></span>
                    <span style={{ color: '#4A4E57' }}>Win: <b>{b.winRate.toFixed(0)}%</b></span>
                    <span style={{ color: '#4A4E57' }}>Cum: <b style={{ color: b.cumRet >= 0 ? '#047857' : '#B91C1C' }}>{b.cumRet >= 0 ? '+' : ''}{b.cumRet.toFixed(0)}%</b></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
};
