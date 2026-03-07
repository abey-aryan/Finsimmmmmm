# Finance Bandersnatch v4 — Change Log

## What's New vs v3

### New Backend Files
| File | Purpose |
|---|---|
| `extended_engine.py` | All new asset classes, scam events, achievements, news, strategy tools |

### Modified Backend Files
| File | Changes |
|---|---|
| `simulation_engine.py` | Portfolio extended with crypto/bonds/RE/options fields; process_quarter wired to all new systems |
| `main.py` | scam_response + quiz_answer in ProcessQuarterRequest; spectator /public endpoint |

### New Frontend Components
| Component | Purpose |
|---|---|
| `AdvancedTrading.jsx` | Crypto / Bonds / Real Estate / Stop-loss / DCA / DRIP tabs |
| `EducationPanel.jsx` | News feed / AI Advisor / Analytics / Quiz / Explain tabs |
| `ScamAlert.jsx` | Scam modal with choices, red flags, education |
| `AchievementToast.jsx` | Achievement popups + rank progress bar |
| `SpectatorMode.jsx` | Live simulation browser (read-only) |

### Modified Frontend Components
| Component | Changes |
|---|---|
| `Dashboard.jsx` | Complete rewrite — 6 tabs, integrates all new components, scam modal, achievements |
| `App.jsx` | Theme toggle (dark/light), SpectatorMode routing |
| `SimulationSetup.jsx` | Theme toggle, spectator button |
| `global.css` | Complete redesign — dark + light mode, 100+ new utility classes |

## How to Integrate into Your v3 Project

### Option A: Replace files individually
1. Copy `extended_engine.py` → `backend/extended_engine.py`
2. Replace `simulation_engine.py` with patched version
3. Add scam_response to `ProcessQuarterRequest` in `main.py`
4. Add `/api/simulation/public` endpoint to `main.py`
5. Replace `global.css`
6. Add 5 new JSX components
7. Replace `Dashboard.jsx` and `App.jsx`

### Option B: Use this folder as your new v4 project
This directory IS the v4 project. Just run:
```bash
cd backend && pip install -r requirements.txt && uvicorn main:app --reload --port 8000
cd frontend && npm install && npm run dev
```

## Running

```bash
# Backend
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Frontend
cd frontend
npm install
npm run dev    # Vite dev server → localhost:3000
```

## Environment Variables
Copy `backend/.env.example` to `backend/.env` and set SECRET_KEY.
