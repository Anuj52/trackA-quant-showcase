import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { ShowcaseData, ViewMode } from '../types';

interface Props {
  data: ShowcaseData;
  mode: ViewMode;
}

const STEPS = [
  {
    num: '01',
    name: 'Liquidity',
    formula: "eligible = D['member'] & (rolling_median(close * volume, 60) >= 1e8)",
    text: 'Point-in-time Nifty 500 membership eliminates survivorship bias. Filtering for ≥ Rs 10 Cr 60-day median traded value enforces real NSE execution capacity strictly at entry.',
  },
  {
    num: '02',
    name: 'Signal',
    formula: {
      v1: 'score = mean_w([mean(r_clip) / (sqrt(mean(min(r_clip, 0)^2)) + 1e-4)])  # w ∈ {63, 126, 189}',
      v2: 'score = 0.5 * pct_rank(Sortino_3H) + 0.5 * pct_rank(mean_w(OLS_slope_252 * R^2))',
      v3: 'r_sk = r_clip.shift(10); score = mean_w([Sortino(r_sk, w)])  # excludes 2w reversal',
    },
    text: 'Downside-RMS normalization rewards persistent upside trends without penalizing upside breakout volatility. Averaging 63/126/189-day horizons eliminates single-window phase risk while staying at 3 tuned parameters.',
  },
  {
    num: '03',
    name: 'Sizing',
    formula: 'w_i = min(0.10, 1.0 / top_n)  # equal-weight 8.33% each; unfilled slots -> 6% cash',
    text: 'Equal-weighting avoids doubly penalizing top momentum leaders (unlike inverse-vol sizing, which cost 5.8% CAGR in internal tests). Between decision dates, targets forward-fill so shares drift without churn.',
  },
  {
    num: '04',
    name: 'Macro Regime',
    formula: 'if n500 > SMA(126): hold stocks; elif gold > SMA(126): 100% GOLD; else: 100% cash',
    text: 'Evaluated causally on week-starts and month-starts. Rotating to INR Gold during equity downtrends hedges both drawdowns and USD/INR depreciation; fresh Risk-Off -> Risk-On flips re-enter immediately.',
  },
];

type LogFilter = 'All' | 'Submitted' | 'Breakthrough' | 'Rejected';

export const PipelineAndLog: React.FC<Props> = ({ data, mode }) => {
  const [activeStep, setActiveStep] = useState(1); // default 02 Signal
  const [logFilter, setLogFilter] = useState<LogFilter>('All');

  const sigKey = mode === 'all' ? 'v1' : mode;
  const step = STEPS[activeStep];
  const formulaStr =
    typeof step.formula === 'string' ? step.formula : step.formula[sigKey];

  const filteredLog =
    logFilter === 'All'
      ? data.log
      : data.log.filter((row) => row.status === logFilter);

  return (
    <>
      {/* 4-Step Interactive Pipeline */}
      <div className="module" style={{ marginBottom: 16 }}>
        <div className="module-head">
          <div>
            <h2 className="display">Engine Architecture Pipeline</h2>
            <p>Click any stage to inspect the exact causal rule ({sigKey} active)</p>
          </div>
          <span className="status-pill mono">3 Tuned Params: mom_win=126 · top_n=12 · mkt_win=126</span>
        </div>

        <div className="pipeline-steps">
          {STEPS.map((s, idx) => (
            <button
              key={s.num}
              className={`pipe-btn ${activeStep === idx ? 'active' : ''}`}
              onClick={() => setActiveStep(idx)}
            >
              <div>
                <div className="pipe-num mono">{s.num}</div>
                <div className="pipe-name">{s.name}</div>
              </div>
              <ChevronRight size={14} opacity={activeStep === idx ? 0.9 : 0.4} />
            </button>
          ))}
        </div>

        <div className="pipe-detail">
          <div className="pipe-formula mono">{formulaStr}</div>
          <p>{step.text}</p>
        </div>
      </div>

      {/* Filterable 15-Version Evolution Log */}
      <div className="module">
        <div className="module-head">
          <div>
            <h2 className="display">15-Version Research Evolution</h2>
            <p>Complete honest log (v1–v15) — submitted 3 of 3 allowed slots</p>
          </div>
          <div className="seg light" role="group" aria-label="Filter iteration log">
            {(['All', 'Submitted', 'Breakthrough', 'Rejected'] as LogFilter[]).map((f) => (
              <button
                key={f}
                className={logFilter === f ? 'active' : ''}
                onClick={() => setLogFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="tbl-wrap">
          <table className="log-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Experiment</th>
                <th style={{ textAlign: 'right' }}>Sharpe</th>
                <th style={{ textAlign: 'right' }}>MaxDD</th>
                <th>Status</th>
                <th>Takeaway</th>
              </tr>
            </thead>
            <tbody>
              {filteredLog.map((r) => (
                <tr key={r.id}>
                  <td className="mono" style={{ fontWeight: 600 }}>{r.id}</td>
                  <td style={{ fontWeight: 500, color: '#121417' }}>{r.title}</td>
                  <td className="mono" style={{ textAlign: 'right', fontWeight: 600 }}>
                    {r.sharpe.toFixed(2)}
                  </td>
                  <td className="mono" style={{ textAlign: 'right', color: '#5B6270' }}>
                    {r.dd.toFixed(1)}%
                  </td>
                  <td>
                    <span className={`badge ${r.status}`}>{r.status}</span>
                  </td>
                  <td style={{ color: '#4A4E57' }}>{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};
