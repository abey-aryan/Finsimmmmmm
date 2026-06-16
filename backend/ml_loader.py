"""
Finance Bandersnatch — ML Model Loader v2
Loads market_model.pkl and behavior_model.pkl from Kaggle training.
Falls back to calibrated heuristics when models are absent.

Place trained .pkl files at:
    backend/ml_models/market_model.pkl
    backend/ml_models/behavior_model.pkl
"""

import os, json, random
import numpy as np
from pathlib import Path
import sys

# ── Stub classes to satisfy pickle deserialization ──
class MarketModel:
    def predict(self, features, news_features=None):
        return {}

class BehaviorModel:
    def score_behavior_log(self, log):
        return {}

class MarketPredictionEngine:
    pass

class BehavioralScorer:
    pass

# Register all stubs in __main__ so joblib/pickle can find them
_mod = sys.modules['__main__']
_mod.MarketModel = MarketModel
_mod.BehaviorModel = BehaviorModel
_mod.MarketPredictionEngine = MarketPredictionEngine
_mod.BehavioralScorer = BehavioralScorer

MODEL_DIR = Path(__file__).parent / "ml_models"

_market_model   = None
_behavior_model = None
_market_meta    = {}
_behavior_meta  = {}
_models_loaded  = False


def _load_models():
    global _market_model, _behavior_model
    global _market_meta, _behavior_meta, _models_loaded
    if not MODEL_DIR.exists():
        print(f"ℹ  ml_models/ not found — heuristic fallback active")
        return False
    try:
        import joblib
        mp = MODEL_DIR / "market_model.pkl"
        bp = MODEL_DIR / "behavior_model.pkl"
        if mp.exists():
            _market_model = joblib.load(mp)
            mj = MODEL_DIR / "market_metadata.json"
            if mj.exists():
                with open(mj) as f: _market_meta = json.load(f)
            print(f"✅ MarketModel loaded — dir_auc={_market_meta.get('performance',{}).get('direction_auc','?')}")
        if bp.exists():
            _behavior_model = joblib.load(bp)
            bj = MODEL_DIR / "behavior_metadata.json"
            if bj.exists():
                with open(bj) as f: _behavior_meta = json.load(f)
            print(f"✅ BehaviorModel loaded — type_acc={_behavior_meta.get('performance',{}).get('type_accuracy','?')}")
        _models_loaded = (_market_model is not None or _behavior_model is not None)
        return _models_loaded
    except Exception as e:
        print(f"⚠  ML load failed ({e}) — heuristic fallback active")
        return False

_load_models()

# ── Heuristic tables ────────────────────────────────────────────────────
_REGIME_BASE = {
    'crash':   {'stocks': -0.22, 'gold':  0.12, 'volatility': 0.45},
    'bear':    {'stocks': -0.08, 'gold':  0.04, 'volatility': 0.28},
    'neutral': {'stocks':  0.02, 'gold':  0.01, 'volatility': 0.15},
    'bull':    {'stocks':  0.10, 'gold': -0.01, 'volatility': 0.12},
    'boom':    {'stocks':  0.22, 'gold': -0.02, 'volatility': 0.20},
}
_CRISIS_PROBS = {
    'normal':           {'crash':0.05,'bear':0.15,'neutral':0.45,'bull':0.25,'boom':0.10},
    'financial_crisis': {'crash':0.22,'bear':0.33,'neutral':0.28,'bull':0.12,'boom':0.05},
    'hyperinflation':   {'crash':0.08,'bear':0.20,'neutral':0.35,'bull':0.28,'boom':0.09},
    'tech_boom':        {'crash':0.02,'bear':0.08,'neutral':0.28,'bull':0.37,'boom':0.25},
    'war_economy':      {'crash':0.12,'bear':0.28,'neutral':0.38,'bull':0.17,'boom':0.05},
}


def predict_market_regime(crisis_pack='normal', recent_return_pct=0.0,
                          current_volatility=0.15, quarter=1,
                          news_sentiment=0.0, n_positive_articles=0,
                          n_negative_articles=0) -> dict:
    if _market_model is not None:
        try:
            feat = {
                'ret_1d': recent_return_pct/60, 'ret_5d': recent_return_pct/12,
                'ret_10d': recent_return_pct/6, 'ret_20d': recent_return_pct,
                'rsi': float(np.clip(50+recent_return_pct*300, 5, 95)),
                'vol_20': current_volatility, 'vol_60': current_volatility*0.9,
                'vol_ratio': 1.0, 'bb_pos': 0.5+recent_return_pct*2,
                'bb_width': current_volatility*0.8, 'macd': recent_return_pct*8,
                'macd_hist': recent_return_pct*4,
                'trend_strength': max(0, min(1, 0.5+recent_return_pct*3)),
                'above_50sma': int(recent_return_pct > 0),
                'above_200sma': int(recent_return_pct > 0.05),
                'mean_sentiment': news_sentiment,
                'n_articles': n_positive_articles+n_negative_articles,
                'pct_positive': n_positive_articles/max(n_positive_articles+n_negative_articles,1),
                'pct_negative': n_negative_articles/max(n_positive_articles+n_negative_articles,1),
                'market_mean_sentiment': news_sentiment,
                'is_crisis_period': 1 if crisis_pack in ('financial_crisis','war_economy') else 0,
                'n_assets_down': 2 if crisis_pack in ('financial_crisis','war_economy') else 0,
                'quarter_num': ((quarter-1)%4)+1,
            }
            news_feat = {
                'mean_sentiment': news_sentiment, 'std_sentiment': 0.2,
                'n_articles': n_positive_articles+n_negative_articles,
                'pct_positive': n_positive_articles/max(n_positive_articles+n_negative_articles,1),
                'pct_negative': n_negative_articles/max(n_positive_articles+n_negative_articles,1),
                'sentiment_mom': news_sentiment*0.3,
                'market_mean_sentiment': news_sentiment,
                'ret_1d': recent_return_pct/60, 'vol_20': current_volatility,
            }
            result = _market_model.predict(feat, news_features=news_feat)
            # Crisis modifier
            if crisis_pack == 'financial_crisis':
                result['predicted_stock_return'] = min(result['predicted_stock_return'],0.01)*1.3
                result['crash_prob'] = min(1.0, result.get('crash_prob',0)*1.5)
            elif crisis_pack == 'hyperinflation':
                result['predicted_gold_return'] += 0.06
            elif crisis_pack == 'tech_boom':
                result['predicted_stock_return'] *= 1.4
            elif crisis_pack == 'war_economy':
                result['predicted_gold_return'] += 0.04
                result['predicted_stock_return'] *= 0.85
            return result
        except Exception as e:
            print(f"⚠  MarketModel.predict failed ({e}) — using heuristic")

    # Heuristic
    probs_d = _CRISIS_PROBS.get(crisis_pack, _CRISIS_PROBS['normal'])
    regimes, weights = list(probs_d.keys()), list(probs_d.values())
    adj = list(weights)
    if recent_return_pct > 0.12:   adj[4]*=1.6; adj[0]*=0.4
    elif recent_return_pct<-0.12:  adj[0]*=2.0; adj[4]*=0.3
    if news_sentiment > 0.3:       adj[3]*=1.3; adj[4]*=1.2
    elif news_sentiment < -0.3:    adj[0]*=1.3; adj[1]*=1.2
    total = sum(adj)
    adj   = [w/total for w in adj]
    regime = random.choices(regimes, weights=adj)[0]
    base   = _REGIME_BASE[regime]
    noise  = base['volatility'] * 0.3
    return {
        'regime': regime,
        'bull_prob':  round(adj[3]+adj[4], 4),
        'bear_prob':  round(adj[0]+adj[1], 4),
        'crash_prob': round(adj[0], 4),
        'vol_regime': 'high' if current_volatility > 0.25 else 'low',
        'predicted_stock_return': round(base['stocks']+random.gauss(0,noise), 4),
        'predicted_gold_return':  round(base['gold']  +random.gauss(0,noise*0.5), 4),
        'predicted_volatility':   round(max(0.05,base['volatility']+random.gauss(0,0.04)), 4),
        'news_impact': round(news_sentiment*0.05, 4),
    }


def score_investor_behavior(behavior_log: list) -> dict:
    if _behavior_model is not None:
        try:
            return _behavior_model.score_behavior_log(behavior_log)
        except Exception as e:
            print(f"⚠  BehaviorModel.score failed ({e}) — using heuristic")

    if not behavior_log:
        return _empty_report()

    n = len(behavior_log)

    # Normalise action names — engine stores 'buy_stocks', 'buy_crypto', 'sell_stocks' etc.
    def _norm(a):
        if a in ('buy','buy_stocks','buy_gold','buy_crypto','buy_bond','buy_real_estate'):
            return 'buy'
        if a in ('sell','sell_stocks','sell_crypto','sell_gold'):
            return 'sell'
        if a == 'take_loan':
            return 'take_loan'
        return 'hold'

    normed = [dict(e, action=_norm(e.get('action','hold'))) for e in behavior_log]

    panic_sells = sum(1 for e in normed if e['action']=='sell' and e.get('market_sentiment') in ('crash','bear'))
    fomo_buys   = sum(1 for e in normed if e['action']=='buy'  and e.get('market_sentiment') in ('boom','bull'))
    disc_holds  = sum(1 for e in normed if e['action']=='hold' and e.get('market_sentiment') in ('crash','bear'))
    leverages   = sum(1 for e in normed if e['action']=='take_loan')
    eth_viol    = sum(1 for e in behavior_log if not e.get('is_ethical', True))
    # Aggressive buying in any market (overtrading signal)
    total_buys  = sum(1 for e in normed if e['action']=='buy')
    total_sells = sum(1 for e in normed if e['action']=='sell')
    crash_total = sum(1 for e in normed if e.get('market_sentiment') in ('crash','bear'))
    resilience  = disc_holds / max(crash_total, 1)

    panic_index      = min(100, panic_sells*18 + eth_viol*5)
    risk_appetite    = min(100, fomo_buys*12 + leverages*15 + total_buys*3)
    discipline_score = max(0,   100 - panic_sells*15 - fomo_buys*8 - leverages*8 - eth_viol*12)

    # Weighted scoring — each archetype accumulates points from behaviour
    scores = {
        0: panic_sells * 30 + total_sells * 8,                          # Panic Seller
        1: fomo_buys * 25 + (total_buys * 6 if fomo_buys > 0 else 0),  # FOMO Buyer
        2: max(0, (total_buys + total_sells) - 3) * 14,                 # Overtrader
        3: disc_holds * 20 + max(0, 3 - panic_sells) * 8,              # Disciplined
        4: leverages * 25 + eth_viol * 35,                              # Speculative
    }

    # Hard overrides first
    if eth_viol >= 2:
        ptype = 4
    elif panic_sells >= 3 and fomo_buys >= 3:
        ptype = 0  # Emotional — lean panic
    elif panic_sells >= 2 and fomo_buys == 0 and leverages == 0:
        ptype = 0  # Clear panic seller
    elif fomo_buys >= 3 and panic_sells == 0:
        ptype = 1  # Clear FOMO
    elif leverages >= 3:
        ptype = 4  # Speculative
    elif (total_buys + total_sells) >= (n * 0.8) and n >= 4:
        ptype = 2  # Overtrader — acting almost every quarter
    else:
        ptype = max(scores, key=scores.get)
        # Only default to Disciplined if they actually held through crashes
        if ptype == 3 and disc_holds == 0 and crash_total > 0:
            # Held nothing through crashes — they just happened to not trade
            # Check if they mostly bought (slight FOMO) or mostly sold (slight panic)
            if total_buys > total_sells:
                ptype = 1  # Mild FOMO
            elif total_sells > 0:
                ptype = 0  # Mild panic
            # else: genuinely passive -> keep Disciplined

    TYPES = {
        0:('Panic Seller','You sell into lows and miss recoveries.',
           ['Quick to cut losses'],['Misses recoveries','High costs'],
           ['Set stop-losses pre-entry','Study crash recovery timelines']),
        1:('FOMO Buyer','You chase prices and buy near tops.',
           ['Participates in bull moves'],['Buys at peaks','Sharp drawdowns'],
           ['Avoid buying after >20% weekly runs','Use dollar-cost averaging']),
        2:('Overtrader','Too many trades destroy returns.',
           ['Highly engaged'],['High costs','High taxes'],
           ['Limit to 2 trades per week','Track all trade costs']),
        3:('Disciplined Investor','You hold through volatility and compound.',
           ['Low costs','Compounding benefits'],['May hold losers too long'],
           ['Review holdings annually','Stay the course']),
        4:('Speculative Trader','Short-term focus with elevated risk of ruin.',
           ['Can exploit short-term edges'],['High tax burden','Ruin risk'],
           ['Cap speculative capital at 20%','Track win rate rigorously']),
    }
    name,desc,strengths,weaknesses,recs = TYPES[ptype]

    def grade(s):
        if s>=90:return'A+';
        if s>=80:return'A';
        if s>=70:return'B';
        if s>=60:return'C';
        if s>=50:return'D'
        return'F'

    return {
        'investor_type': ptype, 'investor_name': name, 'description': desc,
        'strengths': strengths, 'weaknesses': weaknesses, 'recommendations': recs,
        'panic_index': round(panic_index, 1),
        'risk_appetite': round(risk_appetite, 1),
        'discipline_score': round(discipline_score, 1),
        'behavioral_stats': {
            'total_decisions': n, 'panic_sells': panic_sells,
            'fomo_buys': fomo_buys, 'disciplined_holds': disc_holds,
            'leverage_events': leverages, 'ethical_violations': eth_viol,
            'crash_resilience_pct': round(resilience*100, 1),
        },
        'score_grades': {
            'panic_index': grade(100-panic_index),
            'risk_appetite': grade(risk_appetite),
            'discipline': grade(discipline_score),
        },
        'type_probabilities': {},
    }


def _empty_report():
    return {
        'investor_type':3,'investor_name':'No Data',
        'description':'Complete at least one quarter to get a profile.',
        'strengths':[],'weaknesses':[],'recommendations':[],
        'panic_index':50.0,'risk_appetite':50.0,'discipline_score':50.0,
        'behavioral_stats':{},'score_grades':{},'type_probabilities':{},
    }


def get_model_status() -> dict:
    return {
        'market_model_loaded':   _market_model is not None,
        'behavior_model_loaded': _behavior_model is not None,
        'model_dir': str(MODEL_DIR),
        'market_metadata': _market_meta,
        'behavior_metadata': _behavior_meta,
        'fallback_active': not _models_loaded,
        'datasets': (
            _market_meta.get('datasets_used',[]) +
            [_behavior_meta.get('dataset','')]
        ) if _models_loaded else ['heuristic fallback'],
    }
