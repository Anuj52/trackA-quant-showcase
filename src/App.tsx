import React, { useState } from 'react';
import { Activity, BarChart3, Cpu, Github, Layers, Linkedin, ShieldCheck } from 'lucide-react';
import rawData from './data/showcase.json';
import { ShowcaseData, VariantId, ViewMode } from './types';
import { PerformanceStage } from './components/PerformanceStage';
import { AnnualAndSpecs } from './components/AnnualAndSpecs';
import { DeepAnalytics } from './components/DeepAnalytics';
import { RobustnessLab } from './components/RobustnessLab';
import { PipelineAndLog } from './components/PipelineAndLog';

const DATA = rawData as unknown as ShowcaseData;

type WorkbenchTab = 'overview' | 'analytics' | 'robustness' | 'engine';

const MiniSparkline: React.FC<{ pts: number[]; color: string }> = ({ pts, color }) => {
  const w = 64;
  const h = 26;
  const d = pts
    .map((v, i) => {
      const x = (i / Math.max(pts.length - 1, 1)) * w;
      const y = h - 3 - (v / 100) * (h - 6);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export function App() {
  const [mode, setMode] = useState<ViewMode>('all');
  const [tab, setTab] = useState<WorkbenchTab>('overview');
  const order: VariantId[] = ['v1', 'v2', 'v3'];

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="monogram mono">
              <span className="led" />
              AC · 01
            </span>
            <div>
              <div className="brand-title">Track A Quantitative Workbench</div>
              <div className="brand-sub mono">H TO H Partners LLP Submission · Anuj Chaudhary</div>
            </div>
          </div>

          <div className="topbar-right">
            <span className="status-pill mono">
              <span className="status-dot" />
              Pure numpy/pandas · {DATA.audit.lookahead_diff} Look-Ahead
            </span>
            <a
              className="icon-btn"
              href="https://github.com/Anuj52"
              target="_blank"
              rel="noreferrer"
            >
              <Github size={14} />
              GitHub
            </a>
            <a
              className="icon-btn"
              href="https://www.linkedin.com/in/anuj-chaudhary-44907421b"
              target="_blank"
              rel="noreferrer"
            >
              <Linkedin size={14} />
              LinkedIn
            </a>
          </div>
        </div>
      </header>

      <main className="shell">
        <section className="hero">
          <div>
            <div className="hero-tag mono">Track A · NSE Equities + INR Gold / Cash · 2017–2024 H1</div>
            <h1 className="display">Three Asymmetric Momentum Engines</h1>
            <p>
              3 submitted 3-parameter variants selected from 15 logged iterations — zero stock codes,
              zero look-ahead leakage, outperforming the benchmark across 1× cost, 2× cost, and unseen
              stock halves.
            </p>
          </div>
        </section>

        {/* Tactile 4-Way Strategy Switcher */}
        <div className="switcher-row" role="tablist" aria-label="Strategy variant selector">
          {order.map((vid) => {
            const v = DATA.variants[vid];
            const isActive = mode === vid;
            return (
              <button
                key={vid}
                role="tab"
                aria-selected={isActive}
                className={`selector-card ${isActive ? 'active' : ''}`}
                style={{ '--accent-color': v.colorLight } as React.CSSProperties}
                onClick={() => setMode(vid)}
              >
                <div className="sel-left">
                  <div className="sel-title">
                    <span className="sel-dot" style={{ background: v.colorLight }} />
                    <span>
                      <span className="mono">{vid}</span> · {v.label}
                    </span>
                  </div>
                  <div className="sel-role">{v.role}</div>
                </div>
                <div className="sel-right">
                  <MiniSparkline pts={v.sparkline} color={v.colorLight} />
                  <div className="sel-sharpe mono">
                    <strong>{v.sharpe.toFixed(2)}</strong>
                    <span>Sharpe</span>
                  </div>
                </div>
              </button>
            );
          })}

          <button
            role="tab"
            aria-selected={mode === 'all'}
            className={`compare-all-btn ${mode === 'all' ? 'active' : ''}`}
            onClick={() => setMode('all')}
          >
            <Layers size={15} />
            Compare All 3
          </button>
        </div>

        {/* Sleek Workbench View Navigation */}
        <nav className="workbench-nav" aria-label="Analysis views">
          <button
            className={tab === 'overview' ? 'active' : ''}
            onClick={() => setTab('overview')}
          >
            <Activity size={14} />
            Overview
          </button>
          <button
            className={tab === 'analytics' ? 'active' : ''}
            onClick={() => setTab('analytics')}
          >
            <BarChart3 size={14} />
            Deep Analytics
            <span className="nav-pill mono">Heatmap · Corr · Dist</span>
          </button>
          <button
            className={tab === 'robustness' ? 'active' : ''}
            onClick={() => setTab('robustness')}
          >
            <ShieldCheck size={14} />
            Robustness &amp; Audit
          </button>
          <button
            className={tab === 'engine' ? 'active' : ''}
            onClick={() => setTab('engine')}
          >
            <Cpu size={14} />
            Engine &amp; 15-Ver Log
          </button>
        </nav>

        {tab === 'overview' && (
          <>
            <PerformanceStage data={DATA} mode={mode} />
            <AnnualAndSpecs data={DATA} mode={mode} />
          </>
        )}

        {tab === 'analytics' && <DeepAnalytics data={DATA} mode={mode} />}

        {tab === 'robustness' && <RobustnessLab data={DATA} mode={mode} />}

        {tab === 'engine' && <PipelineAndLog data={DATA} mode={mode} />}

        <footer className="footer mono">
          <span>
            Anuj Chaudhary · Track A Submission · Precomputed summary metrics only — zero raw market
            data hosted.
          </span>
          <span>Benchmark ref: 34.2% CAGR · -26.3% MaxDD · 1.63 Sharpe</span>
        </footer>
      </main>
    </>
  );
}

export default App;
