#!/usr/bin/env python
# ╔══════════════════════════════════════════════════════════════════════════╗
# ║  FINANCE BANDERSNATCH — BEHAVIORAL FINANCE ML TRAINING (Notebook 2)    ║
# ║                                                                          ║
# ║  RUN THIS ENTIRE FILE IN A KAGGLE NOTEBOOK ENVIRONMENT                  ║
# ║                                                                          ║
# ║  DATASET REQUIRED — Add in the Kaggle "Data" tab:                       ║
# ║  NIFTY 50 Stock Market Data (Retail Investor Behavior Proxy)            ║
# ║  kaggle.com/datasets/rohanrao/nifty50-stock-market-data                 ║
# ║                                                                          ║
# ║  (Also uses NASDAQ dataset from Notebook 1 if available)                ║
# ║                                                                          ║
# ║  OUTPUT: behavior_model.pkl  (copy to backend/ml_models/)               ║
# ╚══════════════════════════════════════════════════════════════════════════╝


# ════════════════════════════════════════════════════════════════════════════
# KAGGLE CELL 1 — Install Required Libraries
# ════════════════════════════════════════════════════════════════════════════

# !pip install pandas numpy scikit-learn matplotlib seaborn joblib -q

import warnings
warnings.filterwarnings('ignore')

import os
import json
import glob
import joblib
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import seaborn as sns
from pathlib import Path
from datetime import datetime

print("=" * 65)
print("FINANCE BANDERSNATCH — Behavioral Finance ML Training")
print("=" * 65)
print(f"NumPy  : {np.__version__}")
print(f"Pandas : {pd.__version__}")
print("✅ CELL 1 COMPLETE — Libraries loaded")


# ════════════════════════════════════════════════════════════════════════════
# KAGGLE CELL 2 — Load Dataset
# ════════════════════════════════════════════════════════════════════════════
#
# DATASET: NIFTY 50 Stock Market Data
# URL    : https://www.kaggle.com/datasets/rohanrao/nifty50-stock-market-data
#
# After adding the dataset in Kaggle, files appear at:
#   /kaggle/input/nifty50-stock-market-data/
#   Files: *.csv — one per stock (ADANIPORTS.csv, ASIANPAINT.csv, etc.)
#   Columns: Date, Symbol, Series, Prev Close, Open, High, Low,
#            Last, Close, VWAP, Volume, Turnover, Trades, Deliverable Volume
#
# We use this as a retail investor behavior proxy:
#   - Volume spikes = retail panic/FOMO
#   - Trades count  = overtrading signal
#   - Deliverable volume % = holding vs speculative trades

print("\n📊 Loading Dataset: NIFTY 50 Stock Market Data...")

NIFTY_PATH   = '/kaggle/input/nifty50-stock-market-data/'
NASDAQ_PATH  = '/kaggle/input/stock-market-dataset/stocks/'  # optional


def load_nifty50(path: str) -> pd.DataFrame:
    """
    Loads NIFTY 50 individual stock CSV files.
    Returns combined DataFrame with behavioral proxy features.
    """
    csv_files = glob.glob(os.path.join(path, '*.csv'))
    if not csv_files:
        print(f"   ⚠  No files at {path} — using synthetic data")
        return _synthetic_nifty50()

    all_dfs = []
    for fp in csv_files:
        ticker = Path(fp).stem
        try:
            df = pd.read_csv(fp)
            df.columns = [c.strip().lower().replace(' ', '_') for c in df.columns]

            # Normalise column names across different versions of this dataset
            rename_map = {
                'symbol': 'ticker', 'prev_close': 'prev_close',
                'close': 'close', 'open': 'open', 'high': 'high',
                'low': 'low', 'volume': 'volume', 'trades': 'trades',
                'deliverable_volume': 'deliverable_volume',
                'vwap': 'vwap', 'date': 'date',
            }
            df = df.rename(columns={k: v for k, v in rename_map.items()
                                    if k in df.columns})

            if 'ticker' not in df.columns:
                df['ticker'] = ticker

            df['date'] = pd.to_datetime(df['date'], errors='coerce')
            df = df.dropna(subset=['date', 'close'])
            df = df.sort_values('date').reset_index(drop=True)

            if len(df) >= 100:
                all_dfs.append(df)
        except Exception as e:
            pass

    if not all_dfs:
        return _synthetic_nifty50()

    combined = pd.concat(all_dfs, ignore_index=True)
    print(f"   ✅ NIFTY50 loaded: {combined['ticker'].nunique()} stocks, "
          f"{len(combined):,} rows")
    return combined


def _synthetic_nifty50(n_stocks: int = 30) -> pd.DataFrame:
    """
    Synthetic retail investor behavioral dataset.
    Mimics NIFTY 50 structure with realistic behavioral signals.
    """
    np.random.seed(77)

    # Key market events that trigger behavioral responses
    MARKET_EVENTS = [
        ('2020-03-16', 'crash',    -0.08, 0.05),
        ('2020-03-23', 'crash',    -0.10, 0.06),
        ('2020-04-07', 'recovery',  0.05, 0.03),
        ('2020-07-01', 'bull',      0.03, 0.02),
        ('2021-01-28', 'fomo',      0.06, 0.04),
        ('2022-06-13', 'bear',     -0.05, 0.03),
        ('2022-09-23', 'crash',    -0.06, 0.04),
        ('2023-03-13', 'recovery',  0.04, 0.02),
    ]

    tickers = [f'STOCK{i:02d}' for i in range(n_stocks)]
    dates   = pd.bdate_range(start='2018-01-01', end='2024-01-01')
    rows    = []

    for ticker in tickers:
        mu       = np.random.uniform(0.0001, 0.0005)
        sigma    = np.random.uniform(0.012, 0.022)
        price    = np.random.uniform(100, 2000)
        vol_base = np.random.lognormal(13, 1.0)
        trades   = int(np.random.uniform(3000, 50000))

        # Retail investor personality type for this "stock's investor base"
        personality = np.random.choice(
            ['panic_prone', 'fomo_driven', 'disciplined', 'overtrade', 'speculative'],
            p=[0.20, 0.25, 0.25, 0.15, 0.15]
        )

        for date in dates:
            # Check event
            event_ret, event_vol_mult = 0.0, 1.0
            event_type = 'normal'
            for ev_date, ev_type, ev_ret, ev_vol in MARKET_EVENTS:
                if abs((date - pd.Timestamp(ev_date)).days) <= 3:
                    event_ret      += ev_ret
                    event_vol_mult  = max(event_vol_mult, 1 + abs(ev_ret) * 15)
                    event_type      = ev_type

            ret   = np.random.normal(mu + event_ret, sigma)
            price = max(price * (1 + ret), 1.0)

            # Volume behaviour — personality-driven response to events
            vol_mult = event_vol_mult
            if personality == 'panic_prone' and event_type in ('crash', 'bear'):
                vol_mult *= np.random.uniform(2.5, 5.0)   # panic selling volume
            elif personality == 'fomo_driven' and event_type in ('bull', 'fomo', 'recovery'):
                vol_mult *= np.random.uniform(2.0, 4.0)   # FOMO buying volume
            elif personality == 'overtrade':
                vol_mult *= np.random.uniform(1.5, 2.5)   # always high volume
            elif personality == 'disciplined' and event_type in ('crash', 'bear'):
                vol_mult *= np.random.uniform(0.5, 0.9)   # disciplined → less panic

            volume = int(vol_base * vol_mult * np.random.uniform(0.7, 1.3))

            # Deliverable volume (higher = more long-term holding)
            deliverable_pct = np.random.uniform(0.3, 0.8)
            if personality == 'disciplined':
                deliverable_pct = np.random.uniform(0.6, 0.95)  # more long-term
            elif personality in ('overtrade', 'speculative'):
                deliverable_pct = np.random.uniform(0.1, 0.4)   # more speculative

            rows.append({
                'date':               date,
                'ticker':             ticker,
                'open':               round(price * np.random.uniform(0.997, 1.003), 2),
                'high':               round(price * np.random.uniform(1.000, 1.015), 2),
                'low':                round(price * np.random.uniform(0.985, 1.000), 2),
                'close':              round(price, 2),
                'prev_close':         round(price / (1 + ret), 2),
                'volume':             volume,
                'trades':             int(trades * vol_mult * np.random.uniform(0.8, 1.2)),
                'deliverable_volume': int(volume * deliverable_pct),
                'vwap':               round(price * np.random.uniform(0.998, 1.002), 2),
                '_personality':       personality,  # ground truth for validation
                '_event_type':        event_type,
            })

    df = pd.DataFrame(rows)
    print(f"   ✅ Synthetic NIFTY50: {n_stocks} stocks × {len(dates)} days = "
          f"{len(df):,} rows")
    print(f"   Personality distribution:\n"
          f"   {df.groupby('ticker')['_personality'].first().value_counts().to_dict()}")
    return df


df_nifty = load_nifty50(NIFTY_PATH)
print(f"\nNIFTY50 sample:\n"
      f"{df_nifty[['date','ticker','close','volume']].head(4).to_string()}")
print("\n✅ CELL 2 COMPLETE — Dataset loaded")


# ════════════════════════════════════════════════════════════════════════════
# KAGGLE CELL 3 — Create Behavioral Features
# ════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 65)
print("CELL 3 — Behavioral Feature Engineering")
print("=" * 65)
print("Building investor behavioral indicators...")


def compute_behavioral_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Engineer features that represent HOW an investor behaves,
    not just what the market does.

    These features capture:
    - Reaction speed to market moves (panic / FOMO)
    - Trading frequency (overtrading)
    - Holding behaviour (long-term vs speculative)
    - Portfolio drawdown tolerance
    - Loss / profit realisation patterns
    """
    df = df.copy()
    df['date'] = pd.to_datetime(df['date'])
    df = df.sort_values(['ticker', 'date']).reset_index(drop=True)

    results = []

    for ticker, grp in df.groupby('ticker'):
        g = grp.sort_values('date').copy()
        close  = g['close']
        volume = g['volume']

        # ── Price features ────────────────────────────────────────────────
        g['ret_1d']  = close.pct_change(1)
        g['ret_3d']  = close.pct_change(3)
        g['ret_5d']  = close.pct_change(5)
        g['ret_10d'] = close.pct_change(10)
        g['ret_20d'] = close.pct_change(20)

        # Drawdown from 20-day and 60-day highs
        g['high_20d']           = close.rolling(20, min_periods=5).max()
        g['drawdown_from_20d']  = (close - g['high_20d']) / (g['high_20d'] + 1e-9)
        g['high_60d']           = close.rolling(60, min_periods=10).max()
        g['drawdown_from_60d']  = (close - g['high_60d']) / (g['high_60d'] + 1e-9)

        # Recent market drop severity (triggers behavioral response)
        g['recent_market_drop'] = close.pct_change(5).clip(upper=0).abs()
        g['recent_market_rise'] = close.pct_change(5).clip(lower=0)

        # ── Volume / trade frequency features ────────────────────────────
        # Relative volume — how much above average is today's volume?
        g['vol_sma_5']       = volume.rolling(5).mean()
        g['vol_sma_20']      = volume.rolling(20).mean()
        g['vol_sma_60']      = volume.rolling(60).mean()
        g['rel_vol_5']       = volume / (g['vol_sma_5']  + 1e-9)
        g['rel_vol_20']      = volume / (g['vol_sma_20'] + 1e-9)
        g['vol_acceleration']= g['rel_vol_5'] / (g['rel_vol_20'] + 1e-9)

        # Trade frequency proxy
        if 'trades' in g.columns:
            g['trade_freq_rel'] = g['trades'] / (g['trades'].rolling(20).mean() + 1e-9)
            g['trade_freq_ma5'] = g['trades'].rolling(5).mean()
        else:
            g['trade_freq_rel'] = g['rel_vol_20']
            g['trade_freq_ma5'] = g['vol_sma_5']

        # Overtrading signal: consistently high relative volume
        g['overtrade_score'] = g['rel_vol_20'].rolling(10).mean()

        # ── Deliverable volume (holding vs speculation) ───────────────────
        if 'deliverable_volume' in g.columns:
            g['delivery_pct'] = g['deliverable_volume'] / (volume + 1e-9)
            g['delivery_ma5'] = g['delivery_pct'].rolling(5).mean()
            g['is_speculative']= (g['delivery_pct'] < 0.35).astype(int)
        else:
            g['delivery_pct']  = 0.5
            g['delivery_ma5']  = 0.5
            g['is_speculative']= 0

        # ── Holding period proxy ──────────────────────────────────────────
        # Higher delivery % + lower turnover = longer holding period
        g['holding_signal'] = g['delivery_pct'] * (1 / (g['rel_vol_20'] + 0.1))
        g['holding_ma10']   = g['holding_signal'].rolling(10).mean()

        # ── Loss / profit realisation ─────────────────────────────────────
        # Did investor sell at a loss? (volume spike on down days)
        g['down_day']          = (g['ret_1d'] < 0).astype(int)
        g['up_day']            = (g['ret_1d'] > 0).astype(int)
        g['vol_on_down_day']   = g['rel_vol_20'] * g['down_day']
        g['vol_on_up_day']     = g['rel_vol_20'] * g['up_day']
        g['loss_realisation']  = g['vol_on_down_day'].rolling(5).mean()
        g['profit_realisation']= g['vol_on_up_day'].rolling(5).mean()

        # ── Volatility exposure willingness ───────────────────────────────
        g['price_vol_20']    = g['ret_1d'].rolling(20).std() * np.sqrt(252)
        g['price_vol_60']    = g['ret_1d'].rolling(60).std() * np.sqrt(252)
        g['vol_exposure']    = g['price_vol_20']
        g['vol_regime']      = (g['price_vol_20'] > g['price_vol_20'].rolling(60).mean()).astype(int)

        # ── VWAP deviation (buy pressure) ─────────────────────────────────
        if 'vwap' in g.columns:
            g['vwap_dev'] = (close - g['vwap']) / (g['vwap'] + 1e-9)
        else:
            g['vwap_dev'] = 0.0

        # ── Momentum chasing ──────────────────────────────────────────────
        # Buying into momentum (FOMO signal)
        g['momentum_chase'] = (
            (g['ret_5d'] > 0.05) & (g['rel_vol_20'] > 1.5)
        ).astype(int)
        # Selling into decline (panic signal)
        g['panic_signal_raw'] = (
            (g['ret_5d'] < -0.05) & (g['rel_vol_20'] > 1.5)
        ).astype(int)

        # Smoothed versions
        g['momentum_chase_score'] = g['momentum_chase'].rolling(5).mean()
        g['panic_score_raw']      = g['panic_signal_raw'].rolling(5).mean()

        # ── RSI (overbought/oversold context for behavior) ────────────────
        delta = close.diff()
        gain  = delta.clip(lower=0).rolling(14).mean()
        loss  = (-delta.clip(upper=0)).rolling(14).mean()
        g['rsi'] = 100 - 100 / (1 + gain / (loss + 1e-9))

        # FOMO: buying when RSI > 70 with volume spike
        g['fomo_signal_raw'] = (
            (g['rsi'] > 70) & (g['rel_vol_20'] > 1.8)
        ).astype(int)
        g['fomo_score_raw'] = g['fomo_signal_raw'].rolling(5).mean()

        # ── Portfolio drawdown tolerance ──────────────────────────────────
        # How far investor lets position fall before acting
        g['max_drawdown_5d'] = g['drawdown_from_20d'].rolling(5).min()

        # Seasonality (some investors more active certain times)
        g['dow']   = g['date'].dt.dayofweek
        g['month'] = g['date'].dt.month

        results.append(g)

    out = pd.concat(results, ignore_index=True)
    print(f"   Behavioral features computed: {out.shape[1]} columns, "
          f"{len(out):,} rows")
    return out


df_behavioral = compute_behavioral_features(df_nifty)
print(f"\n✅ CELL 3 COMPLETE — Behavioral features built")


# ════════════════════════════════════════════════════════════════════════════
# KAGGLE CELL 4 — Generate Behavior Labels
# ════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 65)
print("CELL 4 — Generate Behavioral Labels")
print("=" * 65)
print("Creating investor behavior classification labels...")


def create_behavior_labels(df: pd.DataFrame) -> pd.DataFrame:
    """
    Create multi-label behavioral classification targets.

    Labels:
        panic_sell      = 1 when investor sells during large price drop
        panic_buy (FOMO)= 1 when investor buys during large spike
        overtrade       = 1 when trading frequency is consistently high
        disciplined_hold= 1 when investor holds through volatility
        speculative     = 1 when deliverable % is very low (day-trading)

    These become the multi-class target: investor_type (0-4)
    """
    df = df.copy()

    # ── Binary behavior labels ────────────────────────────────────────────

    # PANIC SELL: volume spike + negative return + drawdown > 5%
    df['panic_sell'] = (
        (df['rel_vol_20'] > 2.0) &
        (df['ret_5d'] < -0.05) &
        (df['drawdown_from_20d'] < -0.05)
    ).astype(int)

    # FOMO BUY: volume spike + strong positive run + RSI overbought
    df['fomo_buy'] = (
        (df['rel_vol_20'] > 2.0) &
        (df['ret_5d'] > 0.05) &
        (df['rsi'] > 65)
    ).astype(int)

    # OVERTRADE: consistently high relative volume over 10 days
    df['overtrade'] = (
        df['rel_vol_20'].rolling(10, min_periods=5).mean() > 1.8
    ).astype(int)

    # DISCIPLINED HOLD: low volume during volatile periods
    df['disciplined_hold'] = (
        (df['vol_regime'] == 1) &           # high vol environment
        (df['rel_vol_20'] < 0.85) &         # investor stays calm
        (df['delivery_pct'] > 0.55)         # holding, not speculating
    ).astype(int)

    # SPECULATIVE: very low delivery, high vol, short holding
    df['speculative'] = (
        (df['delivery_pct'] < 0.30) &
        (df['rel_vol_20'] > 1.5)
    ).astype(int)

    # ── Rolling behavior scores per investor (ticker) ─────────────────────
    # These become the continuous features for personality classification
    for ticker, grp_idx in df.groupby('ticker').groups.items():
        grp = df.loc[grp_idx].copy()
        df.loc[grp_idx, 'panic_score_30d']   = grp['panic_sell'].rolling(30, min_periods=5).mean()
        df.loc[grp_idx, 'fomo_score_30d']    = grp['fomo_buy'].rolling(30, min_periods=5).mean()
        df.loc[grp_idx, 'overtrade_30d']     = grp['overtrade'].rolling(30, min_periods=5).mean()
        df.loc[grp_idx, 'discipline_30d']    = grp['disciplined_hold'].rolling(30, min_periods=5).mean()
        df.loc[grp_idx, 'speculative_30d']   = grp['speculative'].rolling(30, min_periods=5).mean()

    df['panic_score_30d']  = df['panic_score_30d'].fillna(0)
    df['fomo_score_30d']   = df['fomo_score_30d'].fillna(0)
    df['overtrade_30d']    = df['overtrade_30d'].fillna(0)
    df['discipline_30d']   = df['discipline_30d'].fillna(0)
    df['speculative_30d']  = df['speculative_30d'].fillna(0)

    # ── INVESTOR TYPE — 5-class multiclass target ─────────────────────────
    # Determine dominant behavior type per row using rolling scores
    scores = df[['panic_score_30d', 'fomo_score_30d', 'overtrade_30d',
                 'discipline_30d', 'speculative_30d']].values

    # 0=panic_seller 1=fomo_buyer 2=overtrade 3=disciplined 4=speculative
    df['investor_type'] = np.argmax(scores, axis=1)

    # ── Continuous scores for report generation ───────────────────────────
    # Panic Index: 0 (calm) → 100 (extreme panic)
    df['panic_index'] = np.clip(
        df['panic_score_30d'] * 60 +
        df['recent_market_drop'] * 200 +
        df['rel_vol_20'].clip(0, 5) * 5,
        0, 100
    )

    # Risk Appetite Score: 0 (risk averse) → 100 (risk seeking)
    df['risk_appetite'] = np.clip(
        df['fomo_score_30d'] * 30 +
        df['speculative_30d'] * 25 +
        df['overtrade_30d'] * 15 +
        (1 - df['delivery_pct'].clip(0, 1)) * 30,
        0, 100
    )

    # Trading Discipline Score: 0 (undisciplined) → 100 (disciplined)
    df['discipline_score'] = np.clip(
        df['discipline_30d'] * 50 +
        (1 - df['overtrade_30d']) * 25 +
        (1 - df['panic_score_30d']) * 25,
        0, 100
    )

    # Label distribution
    type_names = {0:'panic_seller', 1:'fomo_buyer', 2:'overtrader',
                  3:'disciplined', 4:'speculative'}
    dist = pd.Series(df['investor_type']).map(type_names).value_counts()
    print(f"\n   Investor type distribution:\n{dist.to_string()}")
    print(f"\n   Panic sell events   : {df['panic_sell'].sum():,}")
    print(f"   FOMO buy events     : {df['fomo_buy'].sum():,}")
    print(f"   Overtrade events    : {df['overtrade'].sum():,}")
    print(f"   Disciplined hold    : {df['disciplined_hold'].sum():,}")
    print(f"   Speculative trades  : {df['speculative'].sum():,}")

    return df


df_labeled = create_behavior_labels(df_behavioral)
print("\n✅ CELL 4 COMPLETE — Behavior labels created")


# ════════════════════════════════════════════════════════════════════════════
# KAGGLE CELL 5 — Train Behavior Prediction Model
# ════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 65)
print("CELL 5 — Train Behavioral Models")
print("=" * 65)

from sklearn.ensemble import (
    RandomForestClassifier, GradientBoostingClassifier,
    RandomForestRegressor, VotingClassifier
)
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.impute import SimpleImputer
from sklearn.model_selection import TimeSeriesSplit
from sklearn.metrics import (
    accuracy_score, classification_report,
    mean_absolute_error
)

# ── Feature columns for behavioral model ─────────────────────────────────
BEHAVIORAL_FEATURES = [
    # Price reaction features
    'ret_1d', 'ret_3d', 'ret_5d', 'ret_10d', 'ret_20d',
    'drawdown_from_20d', 'drawdown_from_60d',
    'recent_market_drop', 'recent_market_rise',
    'max_drawdown_5d',
    # Volume / trading frequency
    'rel_vol_5', 'rel_vol_20', 'vol_acceleration',
    'trade_freq_rel', 'overtrade_score',
    # Holding behaviour
    'delivery_pct', 'delivery_ma5', 'is_speculative',
    'holding_signal', 'holding_ma10',
    # Loss / gain realisation
    'loss_realisation', 'profit_realisation',
    'vol_on_down_day', 'vol_on_up_day',
    # Volatility exposure
    'vol_exposure', 'vol_regime',
    # Momentum / panic signals
    'momentum_chase_score', 'panic_score_raw', 'fomo_score_raw',
    # RSI context
    'rsi',
    # VWAP
    'vwap_dev',
    # Rolling behavior scores (key features)
    'panic_score_30d', 'fomo_score_30d', 'overtrade_30d',
    'discipline_30d', 'speculative_30d',
    # Seasonality
    'dow', 'month',
]

# Continuous score targets
SCORE_TARGETS = ['panic_index', 'risk_appetite', 'discipline_score']

# Type classification target
TYPE_TARGET = 'investor_type'

# Binary classification targets
BINARY_TARGETS = ['panic_sell', 'fomo_buy', 'overtrade', 'disciplined_hold']

# Clean data
feature_cols_avail = [f for f in BEHAVIORAL_FEATURES if f in df_labeled.columns]
df_model = df_labeled.dropna(
    subset=feature_cols_avail + [TYPE_TARGET] + SCORE_TARGETS
).copy()
df_model = df_model.sort_values('date').reset_index(drop=True)

X_raw = df_model[feature_cols_avail].values
y_type = df_model[TYPE_TARGET].values.astype(int)
y_panic_idx = df_model['panic_index'].values
y_risk_apt  = df_model['risk_appetite'].values
y_discipline= df_model['discipline_score'].values

print(f"Model samples : {len(X_raw):,}")
print(f"Features used : {len(feature_cols_avail)}")
print(f"Type distribution: {np.bincount(y_type)}")

# Time-series split
split_idx = int(len(X_raw) * 0.80)
X_tr_raw, X_te_raw = X_raw[:split_idx], X_raw[split_idx:]
y_type_tr, y_type_te = y_type[:split_idx], y_type[split_idx:]
y_pi_tr, y_pi_te     = y_panic_idx[:split_idx], y_panic_idx[split_idx:]
y_ra_tr, y_ra_te     = y_risk_apt[:split_idx], y_risk_apt[split_idx:]
y_disc_tr, y_disc_te = y_discipline[:split_idx], y_discipline[split_idx:]

# Impute + scale
imputer = SimpleImputer(strategy='median')
X_tr = imputer.fit_transform(X_tr_raw)
X_te = imputer.transform(X_te_raw)

scaler = StandardScaler()
X_tr_s = scaler.fit_transform(X_tr)
X_te_s = scaler.transform(X_te)


# ── MODEL A: Investor Type Classifier (5-class) ─────────────────────────
print("\n── MODEL A: Investor Type Classifier (5-class) ──")
TYPE_NAMES = {0:'panic_seller', 1:'fomo_buyer', 2:'overtrader',
              3:'disciplined_investor', 4:'speculative_trader'}

rf_type = RandomForestClassifier(
    n_estimators=300, max_depth=10, min_samples_leaf=5,
    class_weight='balanced', random_state=42, n_jobs=-1
)
gb_type = GradientBoostingClassifier(
    n_estimators=200, max_depth=5, learning_rate=0.05,
    subsample=0.8, random_state=42
)
lr_type = LogisticRegression(
    C=0.5, max_iter=1000, random_state=42,
    class_weight='balanced', multi_class='multinomial'
)

rf_type.fit(X_tr_s, y_type_tr)
gb_type.fit(X_tr_s, y_type_tr)
lr_type.fit(X_tr_s, y_type_tr)

type_model = VotingClassifier(
    estimators=[('rf', rf_type), ('gb', gb_type), ('lr', lr_type)],
    voting='soft', weights=[2, 2, 1]
)
type_model.fit(X_tr_s, y_type_tr)
type_preds = type_model.predict(X_te_s)
type_proba = type_model.predict_proba(X_te_s)

type_acc = accuracy_score(y_type_te, type_preds)
print(f"   Accuracy: {type_acc:.4f}")
print("\n   Classification Report:")
print(classification_report(
    y_type_te, type_preds,
    target_names=[TYPE_NAMES[i] for i in sorted(TYPE_NAMES.keys())],
    zero_division=0
))


# ── MODEL B: Panic Index Regressor (0-100) ───────────────────────────────
print("── MODEL B: Panic Index Regressor ──")
panic_model = GradientBoostingRegressor(
    n_estimators=200, max_depth=5, learning_rate=0.05,
    subsample=0.8, random_state=42
)
panic_model.fit(X_tr_s, y_pi_tr)
pi_preds = panic_model.predict(X_te_s).clip(0, 100)
pi_mae   = mean_absolute_error(y_pi_te, pi_preds)
print(f"   Panic Index MAE: {pi_mae:.2f} / 100")


# ── MODEL C: Risk Appetite Regressor (0-100) ─────────────────────────────
print("── MODEL C: Risk Appetite Regressor ──")
risk_model = GradientBoostingRegressor(
    n_estimators=200, max_depth=4, learning_rate=0.05,
    subsample=0.8, random_state=42
)
risk_model.fit(X_tr_s, y_ra_tr)
ra_preds = risk_model.predict(X_te_s).clip(0, 100)
ra_mae   = mean_absolute_error(y_ra_te, ra_preds)
print(f"   Risk Appetite MAE: {ra_mae:.2f} / 100")


# ── MODEL D: Discipline Score Regressor (0-100) ──────────────────────────
print("── MODEL D: Trading Discipline Regressor ──")
discipline_model = GradientBoostingRegressor(
    n_estimators=150, max_depth=4, learning_rate=0.05,
    subsample=0.8, random_state=42
)
discipline_model.fit(X_tr_s, y_disc_tr)
disc_preds = discipline_model.predict(X_te_s).clip(0, 100)
disc_mae   = mean_absolute_error(y_disc_te, disc_preds)
print(f"   Discipline Score MAE: {disc_mae:.2f} / 100")

print("\n✅ CELL 5 COMPLETE — All behavioral models trained")


# ════════════════════════════════════════════════════════════════════════════
# KAGGLE CELL 6 — Evaluate Model Performance
# ════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 65)
print("CELL 6 — Behavioral Model Evaluation")
print("=" * 65)

fig, axes = plt.subplots(2, 3, figsize=(20, 12))
fig.patch.set_facecolor('#04060a')
fig.suptitle('Finance Bandersnatch — Behavioral Model Evaluation',
             color='white', fontsize=14, fontweight='bold')

for ax in axes.flat:
    ax.set_facecolor('#0c1220')
    for spine in ax.spines.values():
        spine.set_color('#1a2640')
    ax.tick_params(colors='#8ba3c7')

# 1. Confusion matrix — investor type
ax = axes[0, 0]
from sklearn.metrics import confusion_matrix
cm = confusion_matrix(y_type_te, type_preds)
labels_short = ['Panic', 'FOMO', 'Overtrade', 'Disciplined', 'Speculative']
sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', ax=ax,
            xticklabels=labels_short, yticklabels=labels_short)
ax.set_title(f'Investor Type Confusion Matrix\nAcc={type_acc:.3f}', color='white')
ax.tick_params(labelsize=7)

# 2. Feature importances — type model
ax = axes[0, 1]
fi = rf_type.feature_importances_
top_n = 15
idx = np.argsort(fi)[-top_n:]
SCORE_FEATS = {'panic_score_30d','fomo_score_30d','overtrade_30d',
               'discipline_30d','speculative_30d'}
c_list = ['#00ff88' if feature_cols_avail[i] in SCORE_FEATS else '#00d4ff'
          for i in idx]
ax.barh([feature_cols_avail[i] for i in idx], fi[idx], color=c_list)
ax.set_title('Top Behavioral Features\n(Type Classifier)', color='white')
from matplotlib.patches import Patch
ax.legend(handles=[Patch(facecolor='#00ff88', label='Score features'),
                   Patch(facecolor='#00d4ff', label='Market features')],
          facecolor='#0c1220', labelcolor='white', fontsize=7)

# 3. Panic Index — predicted vs actual
ax = axes[0, 2]
sample_n = min(500, len(pi_preds))
ax.scatter(y_pi_te[:sample_n], pi_preds[:sample_n],
           alpha=0.3, s=8, color='#ff4560')
ax.plot([0, 100], [0, 100], 'w--', alpha=0.5)
ax.set_xlabel('Actual Panic Index', color='#8ba3c7')
ax.set_ylabel('Predicted Panic Index', color='#8ba3c7')
ax.set_title(f'Panic Index Prediction\nMAE={pi_mae:.2f}', color='white')

# 4. Personality distribution — predicted
ax = axes[1, 0]
pred_counts = pd.Series(type_preds).map(TYPE_NAMES).value_counts()
colors_p = ['#ff4560','#fbbf24','#a78bfa','#00ff88','#00d4ff']
bars = ax.bar(range(len(pred_counts)), pred_counts.values, color=colors_p)
ax.set_xticks(range(len(pred_counts)))
ax.set_xticklabels([l[:8] for l in pred_counts.index], rotation=20, fontsize=8)
ax.set_title('Predicted Investor Type Distribution', color='white')
ax.set_ylabel('Count', color='#8ba3c7')

# 5. Risk Appetite vs Discipline
ax = axes[1, 1]
sample_idx = np.random.choice(len(X_te_s), min(500, len(X_te_s)), replace=False)
ra_sample   = ra_preds[sample_idx]
disc_sample = disc_preds[sample_idx]
type_sample = type_preds[sample_idx]
scatter_colors = {0:'#ff4560', 1:'#fbbf24', 2:'#a78bfa',
                  3:'#00ff88', 4:'#00d4ff'}
for t, color in scatter_colors.items():
    mask = type_sample == t
    if mask.sum() > 0:
        ax.scatter(ra_sample[mask], disc_sample[mask],
                   color=color, alpha=0.5, s=12,
                   label=TYPE_NAMES[t][:10])
ax.set_xlabel('Risk Appetite', color='#8ba3c7')
ax.set_ylabel('Discipline Score', color='#8ba3c7')
ax.set_title('Risk vs Discipline by Investor Type', color='white')
ax.legend(facecolor='#0c1220', labelcolor='white', fontsize=6)

# 6. Performance summary table
ax = axes[1, 2]
ax.axis('off')
metrics = [
    ('Investor Type Accuracy', f'{type_acc:.3f}'),
    ('Panic Index MAE',        f'{pi_mae:.2f} / 100'),
    ('Risk Appetite MAE',      f'{ra_mae:.2f} / 100'),
    ('Discipline Score MAE',   f'{disc_mae:.2f} / 100'),
    ('Train samples',          f'{len(X_tr_s):,}'),
    ('Test samples',           f'{len(X_te_s):,}'),
    ('Feature count',          str(len(feature_cols_avail))),
]
for i, (name, val) in enumerate(metrics):
    y = 0.9 - i * 0.13
    ax.text(0.05, y, name,       transform=ax.transAxes, color='#8ba3c7', fontsize=9)
    ax.text(0.65, y, val,        transform=ax.transAxes, color='#00ff88', fontsize=9, fontweight='bold')
ax.set_title('Performance Summary', color='white')

plt.tight_layout()
plt.savefig('behavior_model_evaluation.png', dpi=150,
            bbox_inches='tight', facecolor='#04060a')
plt.close()
print("   📊 Saved: behavior_model_evaluation.png")
print("✅ CELL 6 COMPLETE — Evaluation done")


# ════════════════════════════════════════════════════════════════════════════
# KAGGLE CELL 7 — Build BehaviorModel Class & Export
# ════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 65)
print("CELL 7 — Build BehaviorModel & Export behavior_model.pkl")
print("=" * 65)


class BehaviorModel:
    """
    Unified behavioral finance model loaded by the backend.
    Analyses user simulation decisions and generates:
      - Investor Type classification
      - Panic Index (0-100)
      - Risk Appetite Score (0-100)
      - Trading Discipline Score (0-100)
      - Full investor personality report

    Usage in backend (balance_sheet.py / ml_loader.py):
        from ml_loader import score_investor_behavior
        report = score_investor_behavior(behavior_log)
    """

    INVESTOR_TYPES = {
        0: {
            'name': 'Panic Seller',
            'description': ('You sell at the first sign of trouble — '
                            'locking in losses and missing recoveries. '
                            'Fear drives your decisions more than analysis.'),
            'strengths':    ['Avoids catastrophic single-position losses',
                             'Quick to exit clearly broken positions'],
            'weaknesses':   ['Sells into lows, misses recoveries',
                             'High transaction costs from overreaction',
                             'Emotional decision-making'],
            'recommendations': [
                'Set pre-defined stop-loss levels before entering any position',
                'Study historical market recovery timelines — every crash recovered',
                'Implement a 48-hour cooling-off rule before selling on a down day',
            ],
        },
        1: {
            'name': 'FOMO Buyer',
            'description': ('You chase momentum and buy into peaks. '
                            'When others are euphoric, so are you — '
                            'but you usually arrive late to the party.'),
            'strengths':    ['High conviction when entering positions',
                             'Participates in bull market gains'],
            'weaknesses':   ['Buys at tops', 'Suffers sharp drawdowns after entries',
                             'Chases recent performance'],
            'recommendations': [
                'Never buy a stock after it has already risen more than 20% in a week',
                'Use dollar-cost averaging to avoid timing the market',
                'Check RSI before buying — avoid entries when RSI > 75',
            ],
        },
        2: {
            'name': 'Overtrader',
            'description': ('You trade too frequently, generating excessive '
                            'transaction costs and taxes. Activity feels like '
                            'progress, but it destroys returns over time.'),
            'strengths':    ['Highly engaged with the market',
                             'Quick to react to new information'],
            'weaknesses':   ['High transaction costs', 'High short-term tax liability',
                             'Confuses activity with productivity'],
            'recommendations': [
                'Track every trade cost including taxes — you may be surprised',
                'Set a maximum of 2 trades per week and stick to it',
                'Read "The Psychology of Money" by Morgan Housel',
            ],
        },
        3: {
            'name': 'Disciplined Investor',
            'description': ('You hold through volatility, avoid panic, '
                            'and let compounding do its work. '
                            'This is the single hardest and most rewarding style.'),
            'strengths':    ['Minimises transaction costs', 'Benefits from compounding',
                             'Avoids emotional mistakes', 'Tax efficient'],
            'weaknesses':   ['May hold losing positions too long',
                             'Can underperform in fast momentum markets'],
            'recommendations': [
                'Review holdings annually rather than daily',
                'Consider a small momentum sleeve (10-15%) for higher engagement',
                'Your discipline is your edge — protect it',
            ],
        },
        4: {
            'name': 'Speculative Trader',
            'description': ('You prefer short-term positions with high turnover. '
                            'You can generate strong short-term returns '
                            'but risk of ruin is elevated.'),
            'strengths':    ['Can capitalise on short-term market inefficiencies',
                             'Active risk management'],
            'weaknesses':   ['Extremely high tax burden', 'Requires constant attention',
                             'One bad month can wipe out a year of gains'],
            'recommendations': [
                'Ring-fence speculative capital — never more than 20% of portfolio',
                'Track your win rate rigorously — most speculators underperform',
                'Consider tax-loss harvesting to offset speculative gains',
            ],
        },
    }

    def __init__(self, type_model, panic_model, risk_model, discipline_model,
                 scaler, imputer, feature_cols):
        self.type_model       = type_model
        self.panic_model      = panic_model
        self.risk_model       = risk_model
        self.discipline_model = discipline_model
        self.scaler           = scaler
        self.imputer          = imputer
        self.feature_cols     = feature_cols
        self.trained_at       = str(datetime.today().date())

    def predict_from_features(self, feature_dict: dict) -> dict:
        """
        Raw feature dict → behavioral predictions.
        Used per-quarter during simulation.
        """
        row = np.array([[feature_dict.get(f, 0.0) for f in self.feature_cols]])
        row = self.imputer.transform(row)
        row = self.scaler.transform(row)

        type_idx    = int(self.type_model.predict(row)[0])
        type_proba  = self.type_model.predict_proba(row)[0]
        panic_idx   = float(np.clip(self.panic_model.predict(row)[0], 0, 100))
        risk_apt    = float(np.clip(self.risk_model.predict(row)[0], 0, 100))
        discipline  = float(np.clip(self.discipline_model.predict(row)[0], 0, 100))

        return {
            'investor_type':    type_idx,
            'type_name':        self.INVESTOR_TYPES[type_idx]['name'],
            'type_probabilities': {
                self.INVESTOR_TYPES[i]['name']: round(float(p), 4)
                for i, p in enumerate(type_proba)
            },
            'panic_index':      round(panic_idx, 1),
            'risk_appetite':    round(risk_apt, 1),
            'discipline_score': round(discipline, 1),
        }

    def score_behavior_log(self, behavior_log: list) -> dict:
        """
        Main interface called by the backend at simulation end.

        behavior_log: list of dicts, one per user action:
          {
            quarter, action, asset_type, amount,
            market_sentiment, portfolio_value,
            is_ethical, ret_5d, rel_vol_20,
            drawdown_from_20d, delivery_pct, rsi
          }

        Returns full investor report.
        """
        if not behavior_log:
            return self._empty_report()

        n = len(behavior_log)

        # Aggregate behavioral signals from the log
        panic_sells  = sum(1 for e in behavior_log
                           if e.get('action') == 'sell'
                           and e.get('market_sentiment') in ('crash','bear')
                           and e.get('ret_5d', 0) < -0.03)
        fomo_buys    = sum(1 for e in behavior_log
                           if e.get('action') == 'buy'
                           and e.get('market_sentiment') in ('boom','bull')
                           and e.get('rsi', 50) > 65)
        overtrades   = sum(1 for e in behavior_log
                           if e.get('rel_vol_20', 1) > 2.0)
        disc_holds   = sum(1 for e in behavior_log
                           if e.get('action') == 'hold'
                           and e.get('market_sentiment') in ('crash','bear'))
        specs        = sum(1 for e in behavior_log
                           if e.get('delivery_pct', 0.5) < 0.30)
        eth_viol     = sum(1 for e in behavior_log
                           if not e.get('is_ethical', True))

        # Build feature dict for ML models
        feature_dict = {
            'panic_score_30d':     min(panic_sells / max(n, 1), 1.0),
            'fomo_score_30d':      min(fomo_buys / max(n, 1), 1.0),
            'overtrade_30d':       min(overtrades / max(n, 1), 1.0),
            'discipline_30d':      min(disc_holds / max(n, 1), 1.0),
            'speculative_30d':     min(specs / max(n, 1), 1.0),
            'rel_vol_20':          np.mean([e.get('rel_vol_20', 1.0) for e in behavior_log]),
            'delivery_pct':        np.mean([e.get('delivery_pct', 0.5) for e in behavior_log]),
            'drawdown_from_20d':   np.mean([e.get('drawdown_from_20d', 0) for e in behavior_log]),
            'recent_market_drop':  np.mean([abs(e.get('ret_5d', 0)) for e in behavior_log
                                            if e.get('ret_5d', 0) < 0] or [0]),
            'rsi':                 np.mean([e.get('rsi', 50) for e in behavior_log]),
            'loss_realisation':    panic_sells / max(n, 1),
            'profit_realisation':  fomo_buys / max(n, 1),
            'vol_regime':          1 if any(e.get('market_sentiment') in ('crash','bear')
                                            for e in behavior_log) else 0,
            'vol_exposure':        np.mean([e.get('vol_exposure', 0.15) for e in behavior_log]),
        }

        # Predict
        prediction = self.predict_from_features(feature_dict)
        type_idx   = prediction['investor_type']
        archetype  = self.INVESTOR_TYPES[type_idx]

        # Panic Index (refined with ethical violations)
        panic_index = min(100, prediction['panic_index'] + eth_viol * 5)

        # Ethical penalty on discipline
        discipline  = max(0, prediction['discipline_score'] - eth_viol * 10)

        crash_total = sum(1 for e in behavior_log
                          if e.get('market_sentiment') in ('crash','bear'))
        crash_resilience = disc_holds / max(crash_total, 1)

        return {
            'investor_type':     type_idx,
            'investor_name':     archetype['name'],
            'description':       archetype['description'],
            'strengths':         archetype['strengths'],
            'weaknesses':        archetype['weaknesses'],
            'recommendations':   archetype['recommendations'],
            'panic_index':       round(panic_index, 1),
            'risk_appetite':     round(prediction['risk_appetite'], 1),
            'discipline_score':  round(discipline, 1),
            'type_probabilities':prediction['type_probabilities'],
            'behavioral_stats': {
                'total_decisions':      n,
                'panic_sells':          panic_sells,
                'fomo_buys':            fomo_buys,
                'overtrade_events':     overtrades,
                'disciplined_holds':    disc_holds,
                'speculative_trades':   specs,
                'ethical_violations':   eth_viol,
                'crash_resilience_pct': round(crash_resilience * 100, 1),
            },
            'score_grades': {
                'panic_index':     self._grade(100 - panic_index),
                'risk_appetite':   self._grade(prediction['risk_appetite']),
                'discipline':      self._grade(discipline),
            },
        }

    def _grade(self, score: float) -> str:
        if score >= 90: return 'A+'
        if score >= 80: return 'A'
        if score >= 70: return 'B'
        if score >= 60: return 'C'
        if score >= 50: return 'D'
        return 'F'

    def _empty_report(self) -> dict:
        return {
            'investor_type': 3, 'investor_name': 'Insufficient Data',
            'description': 'Not enough simulation decisions to profile.',
            'panic_index': 50.0, 'risk_appetite': 50.0, 'discipline_score': 50.0,
            'behavioral_stats': {}, 'strengths': [], 'weaknesses': [],
            'recommendations': [], 'type_probabilities': {}, 'score_grades': {},
        }


# ── Build, test and save ─────────────────────────────────────────────────
behavior_model = BehaviorModel(
    type_model       = type_model,
    panic_model      = panic_model,
    risk_model       = risk_model,
    discipline_model = discipline_model,
    scaler           = scaler,
    imputer          = imputer,
    feature_cols     = feature_cols_avail,
)

# Smoke test with a synthetic behavior log
sample_log = [
    {'quarter':1,'action':'buy',  'asset_type':'stocks','market_sentiment':'bull',
     'ret_5d':0.04,'rel_vol_20':2.2,'rsi':72,'drawdown_from_20d':0.02,
     'delivery_pct':0.45,'is_ethical':True},
    {'quarter':2,'action':'sell', 'asset_type':'stocks','market_sentiment':'crash',
     'ret_5d':-0.08,'rel_vol_20':3.5,'rsi':28,'drawdown_from_20d':-0.12,
     'delivery_pct':0.20,'is_ethical':True},
    {'quarter':3,'action':'hold', 'asset_type':'stocks','market_sentiment':'crash',
     'ret_5d':-0.06,'rel_vol_20':0.9,'rsi':32,'drawdown_from_20d':-0.10,
     'delivery_pct':0.70,'is_ethical':False},
    {'quarter':4,'action':'buy',  'asset_type':'gold','market_sentiment':'neutral',
     'ret_5d':0.01,'rel_vol_20':1.1,'rsi':50,'drawdown_from_20d':-0.02,
     'delivery_pct':0.65,'is_ethical':True},
]

report = behavior_model.score_behavior_log(sample_log)
print("\n🧠 BehaviorModel smoke test:")
print(f"   Investor Type    : {report['investor_name']}")
print(f"   Panic Index      : {report['panic_index']}")
print(f"   Risk Appetite    : {report['risk_appetite']}")
print(f"   Discipline Score : {report['discipline_score']}")
print(f"   Grades           : {report['score_grades']}")
print(f"   Behavioral Stats : {report['behavioral_stats']}")

# Save
OUTPUT_DIR = './model_output'
os.makedirs(OUTPUT_DIR, exist_ok=True)

joblib.dump(behavior_model, f'{OUTPUT_DIR}/behavior_model.pkl', compress=3)
joblib.dump(scaler,         f'{OUTPUT_DIR}/behavior_scaler.pkl', compress=3)
joblib.dump(imputer,        f'{OUTPUT_DIR}/behavior_imputer.pkl', compress=3)

metadata = {
    'model_type':        'BehaviorModel',
    'version':           '2.0.0',
    'trained_at':        str(datetime.today().date()),
    'dataset':           'NIFTY 50 Stock Market Data (Retail Investor Behavior)',
    'feature_cols':      feature_cols_avail,
    'n_features':        len(feature_cols_avail),
    'n_train_samples':   int(len(X_tr_s)),
    'n_test_samples':    int(len(X_te_s)),
    'investor_types':    {str(k): v['name'] for k, v in BehaviorModel.INVESTOR_TYPES.items()},
    'performance': {
        'type_accuracy':        round(float(type_acc), 4),
        'panic_index_mae':      round(float(pi_mae),   2),
        'risk_appetite_mae':    round(float(ra_mae),   2),
        'discipline_score_mae': round(float(disc_mae), 2),
    },
}
with open(f'{OUTPUT_DIR}/behavior_metadata.json', 'w') as f:
    json.dump(metadata, f, indent=2)

print(f"\n📁 Files saved to {OUTPUT_DIR}/:")
for fname in sorted(os.listdir(OUTPUT_DIR)):
    size = os.path.getsize(f'{OUTPUT_DIR}/{fname}')
    print(f"   📦 {fname:45s} ({size/1024:.1f} KB)")

print("\n" + "=" * 65)
print("BEHAVIORAL FINANCE ML TRAINING COMPLETE")
print("=" * 65)
print(f"  Investor Type Accuracy : {type_acc:.4f}")
print(f"  Panic Index MAE        : {pi_mae:.2f} / 100")
print(f"  Risk Appetite MAE      : {ra_mae:.2f} / 100")
print(f"  Discipline Score MAE   : {disc_mae:.2f} / 100")
print("\n  ✅ Copy ./model_output/ to backend/ml_models/")
print("  ✅ NOTEBOOK 2 COMPLETE\n")
