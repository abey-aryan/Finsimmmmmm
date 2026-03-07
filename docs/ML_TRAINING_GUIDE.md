# Finance Bandersnatch v4 — ML Training Guide
## Where & How to Train Better Models

---

## 1. Behavior Model (Priority: High)

**What it does:** Classifies investor personality type from action sequences.
**Current:** Heuristic fallback in `ml_loader.py`
**Goal:** LSTM / RandomForest on action sequences → investor archetype + risk score

### Best platforms

| Platform | Why | Cost |
|---|---|---|
| **Kaggle Notebooks** | Free P100 GPU, pre-loaded finance datasets | Free |
| **Google Colab Pro** | T4/A100, easy setup, connects to Drive | ~$10/mo |
| **Hugging Face Spaces** | Free hosting of trained model endpoints | Free |
| **AWS SageMaker** | Production-grade, auto-scaling | Pay per use |

### Datasets to use

```
# Kaggle datasets — add to notebook inputs:
rohanrao/nifty50-stock-market-data          # NIFTY 50 historical prices
jacksoncrow/stock-market-dataset            # US stock prices (NASDAQ)
miguelaenlle/massive-stock-news-analysis-db-for-nlpbacktests   # News sentiment
```

### What to train on (synthetic data from your own simulations)
After running 500+ simulations, export the `behavioral_profiles` table:
```python
# Export from your PostgreSQL/SQLite
import pandas as pd
df = pd.read_sql("SELECT * FROM behavioral_profiles", conn)

# Feature engineering
df['panic_ratio']      = df['panic_sell_count'] / (df['total_quarters_played'] + 1)
df['leverage_ratio']   = df['leverage_usage_count'] / (df['total_quarters_played'] + 1)
df['discipline_score'] = df['disciplined_hold_count'] / (df['total_quarters_played'] + 1)

# Target: investor_personality (5 classes)
from sklearn.ensemble import GradientBoostingClassifier
clf = GradientBoostingClassifier(n_estimators=200)
clf.fit(X_train, y_train)

import pickle
pickle.dump(clf, open('backend/ml_models/behavior_model.pkl', 'wb'))
```

---

## 2. Market Model (Priority: Medium)

**What it does:** Predicts next-quarter market direction + crash probability.
**Current:** `market_model.pkl` from Notebook 1 (AUC 0.70 on crash detection)
**Improvement target:** AUC > 0.80

### Better features to add
```python
# Macro regime features
features += ['fed_rate', 'cpi_yoy', 'yield_curve_spread', 'vix_level', 
             'put_call_ratio', 'credit_spreads', 'unemployment_rate']

# Technical: 200-day MA deviation, RSI, Bollinger Band width
features += ['price_200ma_ratio', 'rsi_14', 'bb_width', 'volume_ratio']

# Sentiment: from news dataset
features += ['avg_news_sentiment_7d', 'earnings_surprise_rate', 'insider_sell_ratio']
```

### Better models
```python
# LightGBM (fastest, best on tabular finance data)
import lightgbm as lgb
model = lgb.LGBMClassifier(n_estimators=500, learning_rate=0.01, num_leaves=127)

# XGBoost with time-series cross-validation (CRITICAL — no data leakage)
from sklearn.model_selection import TimeSeriesSplit
tscv = TimeSeriesSplit(n_splits=5)
```

---

## 3. Scam Detection Model (Optional — v5 feature)

**Goal:** Fine-tune a small LLM to generate realistic, contextual scam scenarios.

### Recommended approach: Fine-tune Mistral 7B
```bash
# Platform: Vast.ai (cheapest A100 rentals ~$2/hr) or RunPod
# Or use free Colab A100 (limited hours)

# Framework: Axolotl (easiest fine-tuning)
pip install axolotl
axolotl train config.yaml --dataset scam_scenarios.jsonl
```

### Training data format
```jsonl
{"prompt": "Quarter 6, user has $45K cash, bull market", "completion": "Romance scam involving crypto trading platform..."}
```
Collect 500+ examples from real scam reports at:
- **FTC Consumer Sentinel:** consumer.ftc.gov/media/0000 (public dataset)
- **FBI IC3 Reports:** ic3.gov/Media/PDF/AnnualReport (annual summary data)
- **CFPB Complaint Database:** consumerfinance.gov/data-research/consumer-complaints

---

## 4. Portfolio Advisor Model (Optional — v5 feature)

**Goal:** RL agent that learns optimal rebalancing strategy.

### Framework: Stable Baselines 3 (best for finance RL)
```python
# Platform: Google Colab or local GPU
import gymnasium as gym
from stable_baselines3 import PPO

# Custom env wrapping SimulationEngine
class PortfolioEnv(gym.Env):
    def __init__(self):
        self.engine = SimulationEngine('corporate_employee')
        # observation: [cash_pct, stock_pct, debt_ratio, sentiment_encoded, inflation]
        self.observation_space = gym.spaces.Box(low=-1, high=1, shape=(15,))
        # action: [hold, buy_stocks, sell_stocks, buy_bonds, buy_gold, repay_debt]
        self.action_space = gym.spaces.Discrete(6)
    
    def step(self, action):
        # map action → engine action, run quarter, return reward = Sharpe improvement
        ...

model = PPO('MlpPolicy', env, verbose=1, n_steps=2048)
model.learn(total_timesteps=500_000)
model.save('backend/ml_models/advisor_rl_model')
```

---

## 5. Quick Start: Training in 30 minutes

### Step 1: Generate synthetic behavioral data
```python
# Run this once to generate 1000 simulated behavioral profiles
import random
from simulation_engine import SimulationEngine

profiles = []
for _ in range(1000):
    mode = random.choice(['corporate_employee','aggressive_trader','conservative_investor','debt_heavy','startup_founder'])
    engine = SimulationEngine(mode)
    quarters = random.randint(4, 20)
    for _ in range(quarters):
        # Random actions
        actions = [{'action': random.choice(['buy','sell','hold']), 'asset_type':'stocks', 'amount':random.randint(1000,20000), 'ticker':random.choice(['AAPL','MSFT','SPY'])}]
        engine.process_quarter(actions)
    profiles.append({**engine.behavioral_metrics, 'life_mode': mode, 'quarters': quarters, 'final_nw': engine.portfolio.net_worth})

import pandas as pd
pd.DataFrame(profiles).to_csv('training_data_behavioral.csv', index=False)
```

### Step 2: Upload to Kaggle
1. Go to kaggle.com → Datasets → New Dataset
2. Upload `training_data_behavioral.csv`
3. Create new notebook, add dataset, run `notebook2_behavior_model.py`

### Step 3: Download model
```bash
# Download from Kaggle output
kaggle kernels output your-username/behavior-model-notebook -p backend/ml_models/
```

---

## 6. Model File Placement

```
backend/ml_models/
├── market_model.pkl          ← Notebook 1 output (crash/direction prediction)
├── market_metadata.json      ← Feature names, thresholds
├── market_imputer.pkl        ← Missing value imputer
├── market_scaler.pkl         ← Feature scaler
├── behavior_model.pkl        ← Notebook 2 output (investor classification)
├── behavior_metadata.json    ← Class labels, feature importance
├── behavior_scaler.pkl
└── behavior_imputer.pkl
```

Backend automatically falls back to heuristic if any file is missing.
To check: `GET /api/health` returns `ml_models_loaded: true/false`.

---

## 7. Evaluation Targets

| Model | Current | Target v5 |
|---|---|---|
| Market crash AUC | 0.70 | 0.82 |
| Market direction AUC | 0.43 | 0.60 |
| Behavior classification accuracy | ~65% (heuristic) | 85%+ |
| Portfolio advisor Sharpe | N/A | 1.2+ |

---

## 8. Resources

- **FinRL** (finance RL library): github.com/AI4Finance-Foundation/FinRL
- **PFRL** (deep RL for portfolio): github.com/pfnet/pfrl
- **yfinance** (free real market data): `pip install yfinance`
- **OpenBB** (institutional-grade data API): openbb.co
- **WRDS** (academic finance database — needs university access): wrds.upenn.edu
