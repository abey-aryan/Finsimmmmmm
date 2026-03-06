# Finance Bandersnatch — Architecture

## System Overview

```
┌──────────────────────────────────────────────────────┐
│                    BROWSER (Port 3000)                │
│  React + Vite                                        │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────┐ │
│  │ Login /  │ │Simulation│ │Dashboard │ │Leader- │ │
│  │ Register │ │  Setup   │ │ + Charts │ │ board  │ │
│  └──────────┘ └──────────┘ └──────────┘ └────────┘ │
└──────────────────────────┬───────────────────────────┘
                           │ HTTP (JWT Bearer)
                           ▼
┌──────────────────────────────────────────────────────┐
│               FastAPI Backend (Port 8000)             │
│                                                      │
│  /api/auth/*          /api/simulation/*              │
│  /api/fraud/*         /api/leaderboard               │
│                                                      │
│  ┌────────────────────────────────────────────────┐ │
│  │              Simulation Engine                 │ │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────────┐  │ │
│  │  │  Event   │ │   Tax    │ │    Fraud     │  │ │
│  │  │Generator │ │  Engine  │ │  Detection   │  │ │
│  │  └──────────┘ └──────────┘ └──────────────┘  │ │
│  │  ┌──────────────────────────────────────────┐  │ │
│  │  │          Balance Sheet Generator         │  │ │
│  │  └──────────────────────────────────────────┘  │ │
│  └────────────────────────────────────────────────┘ │
│                                                      │
│  ┌────────────────────────────────────────────────┐ │
│  │               ML Loader                        │ │
│  │   predict_market_regime()                      │ │
│  │   score_investor_behavior()                    │ │
│  │   [falls back to heuristics if no models]      │ │
│  └────────────────────────────────────────────────┘ │
└──────────────────────────┬───────────────────────────┘
                           │ SQLAlchemy ORM
                           ▼
┌──────────────────────────────────────────────────────┐
│            SQLite / PostgreSQL Database              │
│  users · simulations · quarter_records              │
│  transactions · behavioral_profiles · leaderboard   │
└──────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────┐
│              Kaggle Notebook (Training Only)          │
│  train_model.py — 10 cells                          │
│  ┌──────────┐ ┌──────────┐ ┌──────────────────────┐ │
│  │Direction │ │Sentiment │ │   Regime Classifier  │ │
│  │Classifier│ │Regressor │ │   (5-class RF)       │ │
│  └──────────┘ └──────────┘ └──────────────────────┘ │
│  Output: model_output/*.pkl → backend/ml_models/    │
└──────────────────────────────────────────────────────┘
```

## Data Flow — Quarterly Simulation

```
User clicks "Process Quarter"
         │
         ▼
DecisionPanel.jsx sends POST /api/simulation/process-quarter
  { simulation_id, actions[], life_event_responses, fraud_action }
         │
         ▼
main.py → process_quarter()
  1. Validate simulation ownership
  2. Restore SimulationEngine from memory / rebuild
  3. engine.generate_market_conditions()
     └─ ml_loader.predict_market_regime() [or heuristic]
  4. engine.apply_user_action() for each queued action
     └─ Track panic sells, FOMO buys, leverage usage
  5. Apply market returns to portfolio assets
  6. Receive quarterly salary (adjusted for life events)
  7. Apply life event costs/gains
  8. Calculate interest on debt
  9. tax_engine.calculate_quarterly_tax()
 10. fraud_detection.process_fraud_action() if requested
 11. Apply market event portfolio impacts
 12. Save QuarterRecord to DB
 13. generate_balance_sheet() → return to frontend
         │
         ▼
Dashboard.jsx receives { quarter_result, balance_sheet, wealth_history }
  → shows QuarterReport modal
  → updates Portfolio tab
  → updates WealthChart
```

## Database Schema

```
users (id, name, email, hashed_password, age, experience_level)
  │
  └─◇ simulations (id, user_id, life_mode, crisis_pack, current_quarter)
       │
       ├─◇ quarter_records (id, sim_id, quarter_number, year,
       │                    cash, stocks_value, gold_value,
       │                    net_worth, quarterly_profit_loss,
       │                    market_events[], life_events[], fraud_events[])
       │
       ├─◇ transactions (id, sim_id, action, asset_type, amount, tax_implications)
       │
       └─◇ behavioral_profiles (id, sim_id, panic_sell_count, ethical_score,
                                investor_personality, recommendations[])

leaderboard (id, user_id, sim_id, net_worth, total_score, ...)
```

## Security

- Passwords hashed with bcrypt (passlib)
- JWT tokens expire after 24 hours
- All simulation endpoints require valid JWT
- Ownership validated: users can only access their own simulations
- CORS restricted to localhost:3000 in development
