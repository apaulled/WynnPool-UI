# WynnPool UI

React + TypeScript frontend for WynnPool. It reads pool history and reward odds from the WynnPool FastAPI backend.

## Requirements

Node.js 22.12 or newer.

## Setup

```powershell
npm.cmd install
Copy-Item .env.example .env
```

By default the UI connects to `http://localhost:8000`. Set `VITE_API_URL` in `.env` to the backend base URL if it is hosted elsewhere. The backend must include this UI's origin in `CORS_ORIGINS`.

## Run

```powershell
npm.cmd run dev
```

Vite serves the app at `http://localhost:5173`.

## Views

- **Pool history** — select a reward to compare it across camps/raids, a pool name to see its reward entries over time, or both to narrow the results. The y-axis counts matching reward entries per weekly snapshot.
- **Reward odds** — per pool, shows the fraction of recorded weeks containing each reward and its average listed amount per recorded week. The amount average includes weeks where the reward was absent.

These are historical API-pool availability statistics, not actual in-game drop probabilities. Data appears after the backend has recorded a snapshot.

## Checks

```powershell
npm.cmd test
npm.cmd run build
```
