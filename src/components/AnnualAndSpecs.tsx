import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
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

export const AnnualAndSpecs: React.FC<Props> = ({ data, mode }) => {
  const { v1, v2, v3 } = data.variants;
  const bm = data.benchmark;
  const activeIds: VariantId[] = mode === 'all' ? ['v1', 'v2', 'v3'] : [mode];

  const rows = [
    {
      label: 'CAGR',
      vals: { v1: `${v1.cagr.toFixed(1)}%`, v2: `${v2.cagr.toFixed(1)}%`, v3: `${v3.cagr.toFixed(1)}%`, bm: `${bm.cagr.toFixed(1)}%` },
      norm: { v1: v1.cagr / 42, v2: v2.cagr / 42, v3: v3.cagr / 42 },
    },
    {
      label: 'MaxDD',
      vals: { v1: `${v1.max_dd.toFixed(1)}%`, v2: `${v2.max_dd.toFixed(1)}%`, v3: `${v3.max_dd.toFixed(1)}%`, bm: `${bm.max_dd.toFixed(1)}%` },
      norm: { v1: 1 - Math.abs(v1.max_dd) / 32, v2: 1 - Math.abs(v2.max_dd) / 32, v3: 1 - Math.abs(v3.max_dd) / 32 },
    },
    {
      label: 'Sharpe (1x)',
      vals: { v1: v1.sharpe.toFixed(2), v2: v2.sharpe.toFixed(2), v3: v3.sharpe.toFixed(2), bm: bm.sharpe.toFixed(2) },
      norm: { v1: (v1.sharpe - 1.3) / 0.45, v2: (v2.sharpe - 1.3) / 0.45, v3: (v3.sharpe - 1.3) / 0.45 },
    },
    {
      label: '2x Cost SR',
      vals: { v1: v1.sharpe_2x.toFixed(2), v2: v2.sharpe_2x.toFixed(2), v3: v3.sharpe_2x.toFixed(2), bm: '—' },
      norm: { v1: (v1.sharpe_2x - 1.2) / 0.45, v2: (v2.sharpe_2x - 1.2) / 0.45, v3: (v3.sharpe_2x - 1.2) / 0.45 },
    },
    {
      label: 'Calmar',
      vals: { v1: v1.calmar.toFixed(2), v2: v2.calmar.toFixed(2), v3: v3.calmar.toFixed(2), bm: '—' },
      norm: { v1: v1.calmar / 2.35, v2: v2.calmar / 2.35, v3: v3.calmar / 2.35 },
    },
    {
      label: 'Turnover',
      vals: { v1: `${v1.turnover.toFixed(1)}x`, v2: `${v2.turnover.toFixed(1)}x`, v3: `${v3.turnover.toFixed(1)}x`, bm: '—' },
      norm: { v1: 1 - v1.turnover / 16, v2: 1 - v2.turnover / 16, v3: 1 - v3.turnover / 16 },
    },
    {
      label: '20-Half Med',
      vals: { v1: v1.med_20half.toFixed(2), v2: v2.med_20half.toFixed(2), v3: v3.med_20half.toFixed(2), bm: '—' },
      norm: { v1: (v1.med_20half - 1.2) / 0.5, v2: (v2.med_20half - 1.2) / 0.5, v3: (v3.med_20half - 1.2) / 0.5 },
    },
    {
      label: 'CVaR 95%',
      vals: { v1: `${v1.cvar95.toFixed(2)}%`, v2: `${v2.cvar95.toFixed(2)}%`, v3: `${v3.cvar95.toFixed(2)}%`, bm: '—' },
      norm: { v1: 1 - Math.abs(v1.cvar95) / 4.2, v2: 1 - Math.abs(v2.cvar95) / 4.2, v3: 1 - Math.abs(v3.cvar95) / 4.2 },
    },
  ];

  return (
    <div className="bento-asym">
      <div className="module">
        <div className="module-head">
          <div>
            <h2 className="display">Calendar-Year Returns (%)</h2>
            <p>2017–2024 H1 vs. published H TO H Track A benchmark (ASSIGNMENT.md)</p>
          </div>
          <div className="stage-legend" style={{ color: '#4A4E57' }}>
            {activeIds.map((vid) => (
              <span key={vid} className="legend-item">
                <i
                  className="legend-swatch"
                  style={{ width: 9, height: 9, background: data.variants[vid].colorLight }}
                />
                {vid}
              </span>
            ))}
            <span className="legend-item">
              <i className="legend-swatch" style={{ width: 9, height: 9, background: '#B8BDC7' }} />
              BM
            </span>
          </div>
        </div>
        <div style={{ width: '100%', height: 270 }}>
          <ResponsiveContainer>
            <BarChart data={data.annual} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={2}>
              <CartesianGrid stroke="#ECEAE4" strokeDasharray="3 3" vertical={false} />
              <ReferenceLine y={0} stroke="#121417" strokeWidth={1} strokeOpacity={0.35} />
              <XAxis
                dataKey="year"
                tick={{ fill: '#4A4E57', fontSize: 10.5, fontFamily: 'JetBrains Mono' }}
                tickLine={false}
                axisLine={{ stroke: '#E4E2DC' }}
              />
              <YAxis
                tick={{ fill: '#7B8089', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => `${v}%`}
              />
              <Tooltip
                cursor={{ fill: 'rgba(18, 20, 23, 0.04)' }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div className="glass-tip mono">
                      <div className="glass-tip-title">{label}</div>
                      {payload.map((entry) => (
                        <div key={entry.dataKey as string} className="glass-tip-row">
                          <span style={{ color: entry.color }}>{entry.name}</span>
                          <strong>
                            {Number(entry.value) >= 0 ? '+' : ''}
                            {Number(entry.value).toFixed(1)}%
                          </strong>
                        </div>
                      ))}
                    </div>
                  );
                }}
              />
              {activeIds.map((vid) => (
                <Bar
                  key={vid}
                  dataKey={vid}
                  name={vid}
                  fill={data.variants[vid].colorLight}
                  radius={[3, 3, 0, 0]}
                  isAnimationActive={false}
                />
              ))}
              <Bar dataKey="bm" name="H TO H BM" fill="#C4C8D0" radius={[3, 3, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="module">
        <div className="module-head">
          <div>
            <h2 className="display">Variant Spec Sheet</h2>
            <p>Micro bars show relative strength per ratio</p>
          </div>
        </div>
        <div className="tbl-wrap">
          <table className="spec-table mono">
            <thead>
              <tr>
                <th>Metric</th>
                <th style={{ color: v1.colorLight }}>v1</th>
                <th style={{ color: v2.colorLight }}>v2</th>
                <th style={{ color: v3.colorLight }}>v3</th>
                <th>BM</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label}>
                  <td style={{ fontFamily: 'Plus Jakarta Sans' }}>{r.label}</td>
                  {(['v1', 'v2', 'v3'] as VariantId[]).map((vid) => {
                    const widthPct = Math.max(12, Math.min(100, (r.norm[vid] || 0) * 100));
                    const dim = mode !== 'all' && mode !== vid;
                    return (
                      <td key={vid} style={{ opacity: dim ? 0.35 : 1 }}>
                        <span className="spec-cell">
                          <span
                            className="spec-bar"
                            style={{
                              width: `${widthPct}%`,
                              background: data.variants[vid].colorLight,
                            }}
                          />
                          {r.vals[vid]}
                        </span>
                      </td>
                    );
                  })}
                  <td style={{ color: '#7B8089' }}>{r.vals.bm}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
