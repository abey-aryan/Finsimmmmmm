# Finance Bandersnatch 🎭💹
### Behavioral Finance Simulation Platform

> *"Every financial decision has a consequence. Live them."*

Finance Bandersnatch is a full-stack behavioral finance simulator where users experience simulated financial life decisions across multiple quarters, learning investing and financial literacy through **consequences**, not lectures.

---

## 🗂️ Project Structure

```
finance-bandersnatch/
├── backend/                    ← FastAPI Python server (run locally)
│   ├── main.py                 ← All API routes
│   ├── models.py               ← SQLAlchemy database models
│   ├── database.py             ← DB engine + session
│   ├── simulation_engine.py    ← Core quarterly simulation logic
│   ├── event_generator.py      ← Market + life event generation
│   ├── tax_engine.py           ← Capital gains, income, dividend tax
│   ├── fraud_detection.py      ← Ethical/grey-zone action system
│   ├── balance_sheet.py        ← Balance sheet + personality report
│   ├── ml_loader.py            ← ML model integration + fallback
│   ├── requirements.txt
│   └── ml_models/              ← Place Kaggle-trained .pkl files here
│
├── frontend/                   ← React + Vite app (run locally)
│   ├── src/
│   │   ├── App.jsx             ← Root + routing
│   │   ├── main.jsx
│   │   ├── styles/global.css   ← Full design system
│   │   └── components/
│   │       ├── Login.jsx
│   │       ├── Register.jsx
│   │       ├── SimulationSetup.jsx
│   │       ├── Dashboard.jsx   ← Main orchestrator
│   │       ├── Portfolio.jsx   ← Balance sheet display
│   │       ├── DecisionPanel.jsx ← Quarterly action builder
│   │       ├── WealthChart.jsx ← Recharts visualizations
│   │       ├── QuarterReport.jsx ← Quarter result modal
│   │       ├── PersonalityReport.jsx ← Investor personality
│   │       └── Leaderboard.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── ml-training/
│   └── train_model.py          ← Run in Kaggle Notebook (10 cells)
│
└── docs/
    └── ARCHITECTURE.md
```

---

## 🚀 Quick Start

### Step 1 — Clone & set up backend

```bash
cd finance-bandersnatch/backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### Step 2 — Start the backend

```bash
uvicorn main:app --reload --port 8000
```

API available at: `http://localhost:8000`  
Docs at: `http://localhost:8000/docs`

### Step 3 — Start the frontend

```bash
cd ../frontend
npm install
npm start
```

App available at: `http://localhost:3000`

### Step 4 (Optional) — Run ML training in Kaggle

1. Go to [Kaggle Notebooks](https://www.kaggle.com/code)
2. Create new notebook → upload `ml-training/train_model.py`
3. Add dataset: **"S&P 500 Stock Data"** from Kaggle datasets
4. Run all 10 cells
5. Download `model_output/` directory
6. Copy contents to `backend/ml_models/`

> **Without ML models:** The simulation uses a calibrated heuristic market engine. Gameplay is fully functional.

---

## 🎮 How to Play

1. **Register** with your name, age (13+), and experience level
2. **Choose a Life Mode** — Corporate Employee, Startup Founder, etc.
3. **Choose an Economic Environment** — Normal, Financial Crisis, Tech Boom, etc.
4. **Each quarter:**
   - Review market conditions
   - Queue buy/sell/hold/loan/repay actions
   - Respond to life events (marriage, job loss, medical emergency...)
   - Optionally attempt grey-zone actions (with audit risk)
   - Process the quarter
5. **After each quarter:**
   - See your balance sheet (A+ to F rating)
   - View market events and their portfolio impact
   - Track wealth on the Chart tab
6. **End simulation** to receive your Investor Personality Report

---

## 🧠 Core Features

| Feature | Description |
|---|---|
| **5 Life Modes** | Corporate, Startup, Aggressive Trader, Conservative, Debt-Heavy |
| **5 Crisis Packs** | Normal, Financial Crisis, Hyperinflation, Tech Boom, War Economy |
| **Market Events** | Bull runs, crashes, rate hikes, sector booms, bank collapses |
| **Life Events** | Marriage, medical emergencies, job loss, inheritance, promotions |
| **Tax Engine** | Income tax, STCG, LTCG, dividends, FICA — quarterly + annual |
| **Fraud System** | 5 grey-zone actions with dynamic audit probability |
| **Behavioral Analytics** | Panic sell detection, FOMO tracking, crash resilience |
| **Personality Report** | 6 investor archetypes with recommendations |
| **Leaderboard** | Composite score: net worth + return + tax efficiency + ethics |
| **ML Integration** | Market regime prediction, sentiment scoring |

---

## 🔌 API Endpoints

```
POST   /api/auth/register          Register new user
POST   /api/auth/login             Get JWT token
GET    /api/auth/me                Current user info

GET    /api/simulation/life-modes  Available life modes
GET    /api/simulation/crisis-packs Available crisis environments
POST   /api/simulation/start       Start new simulation
POST   /api/simulation/process-quarter  Advance one quarter
GET    /api/simulation/{id}/history    Full simulation history
POST   /api/simulation/{id}/end    End + get personality report

GET    /api/fraud/actions          Available grey-zone options
GET    /api/leaderboard            Global leaderboard
GET    /api/health                 Health check
```

---

## 🤖 ML Models

The Kaggle notebook trains 3 models + 1 scorer:

| Model | Task | Algorithm |
|---|---|---|
| `direction_model` | Predict bull/bear next 20d | Ensemble (RF + GB + LR) |
| `sentiment_model` | Predict sentiment score -1→1 | Gradient Boosting Regressor |
| `regime_model` | Classify market regime (5-class) | Random Forest |
| `behavioral_scorer` | Score investor behavior | Rule-based ML hybrid |

**Features used (40+):** RSI, MACD, Bollinger Bands, SMA ratios, ATR, OBV, Stochastic, volatility regimes, candle patterns, seasonality

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Recharts |
| Backend | Python 3.11, FastAPI, Uvicorn |
| Database | SQLite (dev) / PostgreSQL (prod) |
| Auth | JWT (python-jose), bcrypt |
| ML | scikit-learn, NumPy, Pandas, joblib |
| UI Fonts | Syne (display), DM Mono (code), Inter (body) |

---

## 🧪 Environment Variables

```env
# backend/.env (optional)
DATABASE_URL=sqlite:///./finance_bandersnatch.db
SECRET_KEY=your-super-secret-key-change-this-in-production
```

---

## 🏭 Production Deployment

- **Backend:** Deploy to Railway, Render, or AWS EC2 with PostgreSQL
- **Frontend:** Deploy to Vercel or Netlify (set `VITE_API_URL`)
- **ML Models:** Store in S3 and load on startup
- **Sessions:** Replace in-memory `active_simulations` dict with Redis

---

## 📄 License

MIT — Build something great with it.

---

*Finance Bandersnatch — Because every financial choice branches into a different future.*
