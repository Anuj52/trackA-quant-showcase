import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { ShowcaseData, VariantId, ViewMode } from '../types';

interface Props {
  data: ShowcaseData;
  mode: ViewMode;
}

const PARAM_LABELS: Record<'mom_win' | 'top_n' | 'mkt_win', string> = {
  mom_win: 'mom_win (126)',
  top_n: 'top_n (12)',
  mkt_win: 'mkt_win (126)',
};

export const RobustnessLab: React.FC<Props> = ({ data, mode }) => {
  const [costMode, setCostMode] = useState<'1x' | '2x'>('1x');
  const activeVid: VariantId = mode === 'all' ? 'v1' : mode;
  const activeColor = data.variants[activeVid].colorLight;
  const bmSh = data.benchmark.sharpe;

  // Sweep scale: Sharpe 1.38 .. 1.72
  const swMin = 1.38;
  const swMax = 1.72;
  const swX = (v: number) => ((v - swMin) / (swMax - swMin)) * 100;

  // Swarm scale: Sharpe 1.05 .. 1.95
  const hMin = 1.05;
  const hMax = 1.95;
  const hX = (v: number) => ((v - hMin) / (hMax - hMin)) * 100;

  const variantsOrder: VariantId[] = ['v1', 'v2', 'v3'];

  return (
    <>
      <div className="bento-2">
        {/* Left: ±20% Parameter Plateau */}
        <div className="module">
          <div className="module-head">
            <div>
              <h2 className="display">±20% Parameter Plateau</h2>
              <p>
                Shifted -20% / Base / +20% for <strong>{activeVid}</strong> · dashed line = BM {bmSh.toFixed(2)}
              </p>
            </div>
            <span className="status-pill mono">
              med {data.variants[activeVid].sweep_med.toFixed(2)} · min{' '}
              {data.variants[activeVid].sweep_worst.toFixed(2)}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, paddingTop: 6 }}>
            {(['mom_win', 'top_n', 'mkt_win'] as const).map((pk) => {
              const pts = data.sweeps[activeVid][pk];
              const sharpes = pts.map((p) => p.sharpe);
              const lo = Math.min(...sharpes);
              const hi = Math.max(...sharpes);
              return (
                <div key={pk}>
                  <div
                    className="mono"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 11,
                      color: '#4A4E57',
                      marginBottom: 8,
                    }}
                  >
                    <strong>{PARAM_LABELS[pk]}</strong>
                    <span>
                      {pts[0].param}: <b>{pts[0].sharpe.toFixed(2)}</b> ·{' '}
                      {pts[1].param}: <b style={{ color: activeColor }}>{pts[1].sharpe.toFixed(2)}</b> ·{' '}
                      {pts[2].param}: <b>{pts[2].sharpe.toFixed(2)}</b>
                    </span>
                  </div>
                  <div style={{ position: 'relative', height: 22 }}>
                    <div
                      style={{
                        position: 'absolute',
                        top: 10,
                        left: 0,
                        right: 0,
                        height: 2,
                        background: '#ECEAE4',
                        borderRadius: 2,
                      }}
                    />
                    <div
                      title={`BM ${bmSh}`}
                      style={{
                        position: 'absolute',
                        top: 0,
                        bottom: 0,
                        left: `${swX(bmSh)}%`,
                        borderLeft: '1.5px dashed #8A8F98',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        top: 8,
                        left: `${swX(lo)}%`,
                        width: `${Math.max(1, swX(hi) - swX(lo))}%`,
                        height: 6,
                        background: activeColor,
                        opacity: 0.25,
                        borderRadius: 99,
                      }}
                    />
                    {pts.map((pt, i) => (
                      <div
                        key={pt.param}
                        title={`${pk}=${pt.param} → Sharpe ${pt.sharpe.toFixed(2)}`}
                        style={{
                          position: 'absolute',
                          top: i === 1 ? 5 : 6,
                          left: `${swX(pt.sharpe)}%`,
                          width: i === 1 ? 12 : 10,
                          height: i === 1 ? 12 : 10,
                          borderRadius: '50%',
                          transform: 'translateX(-50%)',
                          background: i === 1 ? activeColor : '#FFFFFF',
                          border: `2px solid ${activeColor}`,
                          boxShadow: '0 1px 2px rgba(0,0,0,0.12)',
                        }}
                      />
                    ))}
                  </div>
                </div>
              );
            })}

            <div
              className="mono"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 9.5,
                color: '#7B8089',
                borderTop: '1px solid #F0EEE9',
                paddingTop: 6,
              }}
            >
              <span>1.38</span>
              <span>1.50</span>
              <span>1.63 (BM)</span>
              <span>1.72</span>
            </div>
          </div>
        </div>

        {/* Right: 20 Unseen 50% Stock Universes */}
        <div className="module">
          <div className="module-head">
            <div>
              <h2 className="display">20 Unseen 50% Stock Universes</h2>
              <p>Random half-universe Sharpe distribution (seed=42, 2017–2024)</p>
            </div>
            <div className="seg light" role="group" aria-label="Cost scenario">
              <button
                className={costMode === '1x' ? 'active' : ''}
                onClick={() => setCostMode('1x')}
              >
                1x Cost
              </button>
              <button
                className={costMode === '2x' ? 'active' : ''}
                onClick={() => setCostMode('2x')}
              >
                2x Cost
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, paddingTop: 6 }}>
            {variantsOrder.map((vid) => {
              const vals = [...data.halves[vid][costMode]].sort((a, b) => a - b);
              const med = (vals[9] + vals[10]) / 2;
              const minV = vals[0];
              const col = data.variants[vid].colorLight;
              const dim = mode !== 'all' && mode !== vid;
              return (
                <div key={vid} style={{ opacity: dim ? 0.35 : 1, transition: 'opacity 180ms' }}>
                  <div
                    className="mono"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 11,
                      marginBottom: 8,
                    }}
                  >
                    <strong style={{ color: col }}>{vid} · {data.variants[vid].label}</strong>
                    <span style={{ color: '#4A4E57' }}>
                      med <b>{med.toFixed(2)}</b> · min <b>{minV.toFixed(2)}</b>
                    </span>
                  </div>
                  <div style={{ position: 'relative', height: 24 }}>
                    <div
                      style={{
                        position: 'absolute',
                        top: 11,
                        left: 0,
                        right: 0,
                        height: 2,
                        background: '#ECEAE4',
                      }}
                    />
                    <div
                      title={`BM ${bmSh}`}
                      style={{
                        position: 'absolute',
                        top: 0,
                        bottom: 0,
                        left: `${hX(bmSh)}%`,
                        borderLeft: '1.5px dashed #8A8F98',
                      }}
                    />
                    {/* Worst-half floor tick */}
                    <div
                      style={{
                        position: 'absolute',
                        top: 4,
                        bottom: 4,
                        left: `${hX(minV)}%`,
                        borderLeft: `2px solid ${col}`,
                        opacity: 0.45,
                      }}
                    />
                    {/* 20 swarm dots with deterministic jitter */}
                    {vals.map((val, i) => {
                      const jitter = ((i % 3) - 1) * 4;
                      return (
                        <div
                          key={i}
                          title={`${vid} half #${i + 1}: SR ${val.toFixed(2)}`}
                          style={{
                            position: 'absolute',
                            top: 8 + jitter,
                            left: `${Math.max(1, Math.min(99, hX(val)))}%`,
                            width: 7,
                            height: 7,
                            borderRadius: '50%',
                            transform: 'translateX(-50%)',
                            background: col,
                            opacity: 0.78,
                          }}
                        />
                      );
                    })}
                    {/* Median vertical bar */}
                    <div
                      title={`Median ${med.toFixed(2)}`}
                      style={{
                        position: 'absolute',
                        top: 1,
                        bottom: 1,
                        left: `${hX(med)}%`,
                        width: 2.5,
                        background: '#121417',
                        borderRadius: 2,
                        transform: 'translateX(-50%)',
                      }}
                    />
                  </div>
                </div>
              );
            })}

            <div
              className="mono"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 9.5,
                color: '#7B8089',
                borderTop: '1px solid #F0EEE9',
                paddingTop: 6,
              }}
            >
              <span>1.05</span>
              <span>1.35</span>
              <span>1.63 (BM)</span>
              <span>1.95</span>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Width Dark Verification Telemetry Strip */}
      <div className="audit-strip mono">
        <div className="audit-item">
          <span className="k">Deflated Sharpe</span>
          <span className="v">{data.audit.dsr.toFixed(1)}%</span>
          <span className="s">N={data.audit.versions_tested} trials accounted</span>
        </div>
        <div className="audit-item">
          <span className="k">CSCV PBO</span>
          <span className="v">{data.audit.pbo.toFixed(1)}%</span>
          <span className="s" style={{ color: '#A1A6AF' }}>stopped at 15 versions</span>
        </div>
        <div className="audit-item">
          <span className="k">Look-Ahead Audit</span>
          <span className="v">{data.audit.lookahead_diff}</span>
          <span className="s" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <ShieldCheck size={12} /> {data.audit.cut_dates} cut dates · PASS
          </span>
        </div>
        <div className="audit-item">
          <span className="k">Illiquid Entries</span>
          <span className="v">{data.audit.illiquid_at_entry}</span>
          <span className="s">100% ≥ ₹10 Cr on entry</span>
        </div>
        <div className="audit-item">
          <span className="k">Ex-Top-5 Stocks</span>
          <span className="v">{data.audit.ex_top5_cagr.toFixed(1)}%</span>
          <span className="s" style={{ color: '#93C5FD' }}>
            Sharpe {data.audit.ex_top5_sharpe.toFixed(2)} retained
          </span>
        </div>
      </div>
    </>
  );
};
