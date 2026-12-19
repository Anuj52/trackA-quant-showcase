# Track A Quantitative Showcase

Interactive studio dashboard presenting **Anuj Chaudhary's** 3 submitted Track A strategies for the H TO H Partners LLP Quant Intern Challenge (`2017–2024 H1`):

- **`v1` (Primary):** 3-Horizon Sortino Momentum + Gold/Cash — `37.3%` CAGR · `-19.9%` MaxDD · `1.69` Sharpe (`1.58` at 2× cost)
- **`v2`:** 50/50 Sortino + Clenow Trend Quality + Gold/Cash — `38.2%` CAGR · `-17.5%` MaxDD · `2.18` Calmar · `9.3x/yr` turnover
- **`v3`:** Skip-10 Sortino Momentum + Gold/Cash — `35.3%` CAGR · `-19.8%` MaxDD · `1.68` Sharpe · `-2.87%` CVaR95

> **Data hygiene:** This repository contains **only** the static React/Vite frontend and precomputed monthly/summary metrics (`src/data/showcase.json`, ~23 KB). No raw market data, no OHLCV files, no stock identifiers, and no strategy source files are included.

## Local Development
```bash
npm install
npm run dev
npm run build
```
