"""
Finance Bandersnatch — ML Model Loader
Loads trained Kaggle models and integrates with simulation engine.
Falls back to heuristic engine if models not found.
"""

import os
import json
import random
import numpy as np
from pathlib import Path
from typing import Optional

MODEL_DIR = Path(__file__).parent / "ml_models"

_prediction_engine = None
_behavioral_scorer = None
_metadata = {}


def _try_load_models():
    global _prediction_engine, _behavioral_scorer, _metadata
    try:
        import joblib

        if not MODEL_DIR.exists():
            return False

        required = ['prediction_engine.pkl', 'behavioral_scorer.pkl', 'metadata.json']
        if not all((MODEL_DIR / f).exists() for f in required):
            return False

        _prediction_engine = joblib.load(MODEL_DIR / 'prediction_engine.pkl')
        _behavioral_scorer = joblib.load(MODEL_DIR / 'behavioral_scorer.pkl')
        with open(MODEL_DIR / 'metadata.json') as f:
            _metadata = json.load(f)

        print(f"✅ ML models loaded — version {_metadata.get('model_version','?')}")
        print(f"   Direction AUC: {_metadata.get('direction_auc','?')}")
        return True
    except Exception as e:
        print(f"⚠️  ML models not loaded ({e}). Using heuristic fallback.")
        return False


_models_available = _try_load_models()


# ─────────────────────────────────────────────────────────
# HEURISTIC FALLBACK — used when models are not available
# ─────────────────────────────────────────────────────────

_REGIME_RETURNS = {
    'crash':   {'stocks': -0.22, 'gold':  0.12, 'vol': 0.45},
    'bear':    {'stocks': -0.08, 'gold':  0.04, 'vol': 0.28},
    'neutral': {'stocks':  0.02, 'gold':  0.01, 'vol': 0.15},
    'bull':    {'stocks':  0.10, 'gold': -0.01, 'vol': 0.12},
    'boom':    {'stocks':  0.22, 'gold': -0.02, 'vol': 0.20},
}

_REGIME_PROBS = {
    'normal':           [0.05, 0.15, 0.45, 0.25, 0.10],
    'financial_crisis': [0.20, 0.35, 0.30, 0.12, 0.03],
    'hyperinflation':   [0.08, 0.20, 0.35, 0.28, 0.09],
    'tech_boom':        [0.02, 0.08, 0.30, 0.35, 0.25],
    'war_economy':      [0.12, 0.25, 0.40, 0.18, 0.05],
}


def predict_market_regime(
    crisis_pack: str = 'normal',
    recent_return_pct: float = 0.0,
    current_volatility: float = 0.15,
    quarter: int = 1,
) -> dict:
    """
    Predict market regime and expected returns for a simulation quarter.
    Uses ML model if available, otherwise uses calibrated heuristics.
    """
    if _models_available and _prediction_engine is not None:
        try:
            features = {
                'ret_1d':       recent_return_pct / 60,
                'ret_5d':       recent_return_pct / 12,
                'ret_20d':      recent_return_pct,
                'vol_20':       current_volatility,
                'vol_ratio':    1.0,
                'rsi':          50.0 + recent_return_pct * 200,
                'bb_pos':       0.5 + recent_return_pct * 2,
                'macd':         recent_return_pct * 10,
                'macd_hist':    recent_return_pct * 5,
                'trend_strength': max(0, min(1, 0.5 + recent_return_pct * 3)),
                'above_50sma':  1 if recent_return_pct > 0 else 0,
                'above_200sma': 1 if recent_return_pct > 0.05 else 0,
                'quarter_num':  ((quarter - 1) % 4) + 1,
            }
            return _prediction_engine.predict(features)
        except Exception as e:
            print(f"⚠️  ML prediction failed ({e}), using heuristic")

    # ── Heuristic fallback ──
    probs = _REGIME_PROBS.get(crisis_pack, _REGIME_PROBS['normal'])
    regimes = ['crash', 'bear', 'neutral', 'bull', 'boom']

    # Adjust probs based on recent performance
    adjusted = list(probs)
    if recent_return_pct > 0.10:
        adjusted[4] *= 1.5; adjusted[0] *= 0.5
    elif recent_return_pct < -0.10:
        adjusted[0] *= 1.8; adjusted[4] *= 0.3
    total = sum(adjusted)
    adjusted = [p / total for p in adjusted]

    regime = random.choices(regimes, weights=adjusted)[0]
    base = _REGIME_RETURNS[regime]
    noise = base['vol'] * 0.3

    return {
        'regime':                 regime,
        'bull_prob':              adjusted[3] + adjusted[4],
        'bear_prob':              adjusted[0] + adjusted[1],
        'sentiment':              round(random.gauss(base['stocks'] * 3, 0.2), 4),
        'predicted_stock_return': round(base['stocks'] + random.gauss(0, noise), 4),
        'predicted_gold_return':  round(base['gold']   + random.gauss(0, noise * 0.5), 4),
        'predicted_volatility':   round(max(0.05, base['vol'] + random.gauss(0, 0.05)), 4),
    }


def score_investor_behavior(behavior_log: list) -> dict:
    """
    Score investor behavior using ML behavioral scorer.
    Falls back to rule-based scoring if model unavailable.
    """
    if _models_available and _behavioral_scorer is not None:
        try:
            return _behavioral_scorer.score_behavior(behavior_log)
        except Exception:
            pass

    # Rule-based fallback
    panic_sells  = sum(1 for e in behavior_log if e.get('action') == 'sell'      and e.get('market_sentiment') in ('crash','bear'))
    fomo_buys    = sum(1 for e in behavior_log if e.get('action') == 'buy'        and e.get('market_sentiment') in ('boom','bull'))
    leverage_cnt = sum(1 for e in behavior_log if e.get('action') == 'take_loan')
    eth_viol     = sum(1 for e in behavior_log if not e.get('is_ethical', True))
    crash_log    = [e for e in behavior_log if e.get('market_sentiment') in ('crash','bear')]
    crash_holds  = sum(1 for e in crash_log if e.get('action') == 'hold')
    resilience   = crash_holds / max(len(crash_log), 1)

    discipline = max(0, 100 - panic_sells * 15 - fomo_buys * 10)
    ethical    = max(0, 100 - eth_viol * 20)
    leverage_s = max(0, 100 - leverage_cnt * 12)
    overall    = discipline * 0.4 + resilience * 100 * 0.3 + ethical * 0.2 + leverage_s * 0.1

    return {
        'overall_score':    round(overall, 1),
        'discipline_score': round(discipline, 1),
        'resilience_score': round(resilience * 100, 1),
        'ethical_score':    round(ethical, 1),
        'leverage_score':   round(leverage_s, 1),
        'panic_sells':      panic_sells,
        'fomo_buys':        fomo_buys,
        'leverage_count':   leverage_cnt,
        'ethical_violations': eth_viol,
        'crash_resilience': round(resilience, 3),
        'transactions_analyzed': len(behavior_log),
    }


def get_model_status() -> dict:
    return {
        'models_loaded':  _models_available,
        'model_dir':      str(MODEL_DIR),
        'metadata':       _metadata,
        'fallback_active': not _models_available,
    }
