#!/usr/bin/env python
# ╔══════════════════════════════════════════════════════════════════════════╗
# ║     FINANCE BANDERSNATCH — MARKET ML TRAINING NOTEBOOK (Notebook 1)    ║
# ║                                                                          ║
# ║  RUN THIS ENTIRE FILE IN A KAGGLE NOTEBOOK ENVIRONMENT                  ║
# ║                                                                          ║
# ║  DATASETS REQUIRED — Add these in the Kaggle "Data" tab:                ║
# ║  1. Stock Market Dataset (NASDAQ)                                        ║
# ║     kaggle.com/datasets/jacksoncrow/stock-market-dataset                ║
# ║  2. Massive Stock News Analysis DB                                       ║
# ║     kaggle.com/datasets/miguelaenlle/massive-stock-news-analysis-db...  ║
# ║  3. Global Stock Market 2008-Present                                     ║
# ║     kaggle.com/datasets/pavankrishnanarne/global-stock-market-2008-...  ║
# ║                                                                          ║
# ║  OUTPUT: market_model.pkl  (copy to backend/ml_models/)                 ║
# ╚══════════════════════════════════════════════════════════════════════════╝


# ════════════════════════════════════════════════════════════════════════════
# KAGGLE CELL 1 — Install Required Libraries
# ════════════════════════════════════════════════════════════════════════════
# Run this cell first. It installs all required packages in the Kaggle env.

# !pip install pandas numpy scikit-learn matplotlib seaborn joblib \
#              textblob vaderSentiment xgboost lightgbm -q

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
from datetime import datetime, timedelta
from pathlib import Path

# NLP for news sentiment
try:
    from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
    VADER_AVAILABLE = True
except ImportError:
    VADER_AVAILABLE = False
    print("⚠  vaderSentiment not available — using TextBlob fallback")

try:
    from textblob import TextBlob
    TEXTBLOB_AVAILABLE = True
except ImportError:
    TEXTBLOB_AVAILABLE = False

print("=" * 65)
print("FINANCE BANDERSNATCH — Market ML Training Notebook")
print("=" * 65)
print(f"NumPy    : {np.__version__}")
print(f"Pandas   : {pd.__version__}")
print(f"VADER    : {'✅' if VADER_AVAILABLE else '❌ fallback active'}")
print("✅ CELL 1 COMPLETE — Libraries loaded")


# ════════════════════════════════════════════════════════════════════════════
# KAGGLE CELL 2 — Load All Three Kaggle Datasets
# ════════════════════════════════════════════════════════════════════════════
#
# HOW TO ADD DATASETS IN KAGGLE:
#   1. Open your Kaggle Notebook
#   2. Click the "+ Add Data" button (top right of notebook)
#   3. Search and add each dataset below
#   4. The data will appear at /kaggle/input/<dataset-slug>/
#
# DATASET PATHS (these are the actual Kaggle filesystem paths):
#
#   Dataset 1 — NASDAQ Stock Market:
#     /kaggle/input/stock-market-dataset/
#     Files inside: stocks/<TICKER>.csv  (e.g. AAPL.csv, MSFT.csv)
#     Columns: Date, Open, High, Low, Close, Adj Close, Volume
#
#   Dataset 2 — Massive Stock News:
#     /kaggle/input/massive-stock-news-analysis-db-for-nlpbacktests/
#     Files: analyst_ratings_processed.csv OR raw_analyst_ratings.csv
#     Columns: title, date, url, publisher, ticker
#
#   Dataset 3 — Global Stock Market:
#     /kaggle/input/global-stock-market-2008-present/
#     Files: *.csv (various global indices)
#     Columns: Date, Open, High, Low, Close, Volume
#
# ─────────────────────────────────────────────────────────────────────────

# ── Dataset 1: NASDAQ Stock Prices ──────────────────────────────────────
print("\n📊 Loading Dataset 1: NASDAQ Stock Market Data...")

NASDAQ_PATH = '/kaggle/input/stock-market-dataset/stocks/'

def load_nasdaq_stocks(path: str, max_tickers: int = 50,
                       start_date: str = '2015-01-01') -> pd.DataFrame:
    """
    Loads multiple ticker CSV files from the NASDAQ dataset.
    Each file is named <TICKER>.csv with columns:
    Date, Open, High, Low, Close, Adj Close, Volume
    """
    all_dfs = []
    csv_files = sorted(glob.glob(os.path.join(path, '*.csv')))

    if not csv_files:
        print(f"   ⚠  No files found at {path} — generating synthetic data")
        return _synthetic_nasdaq(n_tickers=max_tickers, start_date=start_date)

    print(f"   Found {len(csv_files)} ticker files — loading top {max_tickers}")

    for fp in csv_files[:max_tickers]:
        ticker = Path(fp).stem
        try:
            df = pd.read_csv(fp, parse_dates=['Date'])
            df.columns = [c.strip().lower().replace(' ', '_') for c in df.columns]
            df = df.rename(columns={'adj_close': 'adj_close', 'date': 'date'})
            df['ticker'] = ticker
            df = df[df['date'] >= start_date].copy()
            df = df.sort_values('date').reset_index(drop=True)
            if len(df) >= 100:  # skip thin files
                all_dfs.append(df)
        except Exception as e:
            pass  # skip malformed files silently

    if not all_dfs:
        return _synthetic_nasdaq(n_tickers=max_tickers, start_date=start_date)

    combined = pd.concat(all_dfs, ignore_index=True)
    print(f"   ✅ Loaded {len(all_dfs)} tickers — {len(combined):,} rows")
    print(f"   Date range: {combined['date'].min().date()} → {combined['date'].max().date()}")
    return combined


def _synthetic_nasdaq(n_tickers: int = 30, start_date: str = '2015-01-01') -> pd.DataFrame:
    """Synthetic fallback when running locally outside Kaggle."""
    np.random.seed(42)
    tickers = [f'SYN{i:02d}' for i in range(n_tickers)]
    dates = pd.bdate_range(start=start_date, end='2024-01-01')
    rows = []

    market_shocks = {
        '2018-02-05': -0.04, '2020-03-16': -0.12, '2020-03-23': -0.10,
        '2020-04-06':  0.07, '2022-01-24': -0.04, '2022-06-13': -0.05,
    }

    for ticker in tickers:
        mu    = np.random.uniform(0.0001, 0.0006)
        sigma = np.random.uniform(0.012, 0.025)
        price = np.random.uniform(20, 400)
        volume_base = np.random.lognormal(15, 1)

        for date in dates:
            shock = market_shocks.get(str(date.date()), 0)
            ret   = np.random.normal(mu, sigma) + shock
            price = max(price * (1 + ret), 1.0)
            vol_mult = 1 + abs(shock) * 10
            rows.append({
                'date': date, 'ticker': ticker,
                'open':  round(price * np.random.uniform(0.997, 1.003), 4),
                'high':  round(price * np.random.uniform(1.000, 1.015), 4),
                'low':   round(price * np.random.uniform(0.985, 1.000), 4),
                'close': round(price, 4),
                'adj_close': round(price, 4),
                'volume': int(volume_base * vol_mult * np.random.uniform(0.5, 1.5)),
            })

    df = pd.DataFrame(rows)
    print(f"   ✅ Synthetic NASDAQ: {len(tickers)} tickers × {len(dates)} days = {len(df):,} rows")
    return df


df_nasdaq = load_nasdaq_stocks(NASDAQ_PATH, max_tickers=50)
print(f"\nNASDAQ sample:\n{df_nasdaq.head(3).to_string()}")


# ── Dataset 2: Financial News ────────────────────────────────────────────
print("\n📰 Loading Dataset 2: Massive Stock News Dataset...")

NEWS_PATH_1 = '/kaggle/input/massive-stock-news-analysis-db-for-nlpbacktests/analyst_ratings_processed.csv'
NEWS_PATH_2 = '/kaggle/input/massive-stock-news-analysis-db-for-nlpbacktests/raw_analyst_ratings.csv'

def load_news_dataset(path1: str, path2: str) -> pd.DataFrame:
    """
    Loads the stock news dataset.
    Expected columns: title, date, url, publisher, stock (or ticker)
    """
    for path in [path1, path2]:
        if os.path.exists(path):
            df = pd.read_csv(path)
            df.columns = [c.strip().lower() for c in df.columns]

            # Normalise column names
            if 'stock' in df.columns and 'ticker' not in df.columns:
                df = df.rename(columns={'stock': 'ticker'})
            if 'headline' not in df.columns and 'title' in df.columns:
                df = df.rename(columns={'title': 'headline'})

            df['date'] = pd.to_datetime(df['date'], errors='coerce', utc=True)
            df['date'] = df['date'].dt.tz_localize(None)
            df = df.dropna(subset=['headline', 'date'])
            df = df[df['date'] >= '2015-01-01'].copy()
            df = df.sort_values('date').reset_index(drop=True)
            print(f"   ✅ News loaded: {len(df):,} articles")
            print(f"   Columns: {list(df.columns)}")
            print(f"   Date range: {df['date'].min().date()} → {df['date'].max().date()}")
            return df

    print("   ⚠  News dataset not found — generating synthetic headlines")
    return _synthetic_news()


def _synthetic_news() -> pd.DataFrame:
    """Synthetic news for local development."""
    np.random.seed(123)
    templates = [
        # Positive
        ("AAPL", "Apple reports record quarterly earnings beating estimates"),
        ("MSFT", "Microsoft Azure cloud revenue surges 35% year over year"),
        ("GOOGL","Alphabet announces $70B share buyback program"),
        ("AMZN", "Amazon Prime membership hits 200 million globally"),
        ("TSLA", "Tesla deliveries hit all-time record in Q4"),
        # Negative
        ("META", "Meta faces $10B antitrust fine from EU regulators"),
        ("NFLX", "Netflix subscriber growth disappoints, shares drop 15%"),
        ("INTC", "Intel warns of severe chip shortage impacting margins"),
        ("GE",   "General Electric reports massive accounting irregularities"),
        ("F",    "Ford recalls 3 million vehicles over safety defect"),
        # Neutral
        ("JPM",  "JPMorgan maintains outlook despite Fed rate uncertainty"),
        ("BAC",  "Bank of America reports in-line Q3 results"),
        ("WMT",  "Walmart raises minimum wage amid labor market tightness"),
        ("DIS",  "Disney streaming growth slows as competition intensifies"),
        ("CVX",  "Chevron explores acquisition of smaller energy producer"),
    ]

    dates = pd.bdate_range(start='2015-01-01', end='2024-01-01')
    rows = []
    for date in dates:
        n_articles = np.random.randint(3, 12)
        for _ in range(n_articles):
            ticker, headline = templates[np.random.randint(len(templates))]
            rows.append({
                'date': date,
                'ticker': ticker,
                'headline': headline,
                'publisher': np.random.choice(['Reuters', 'Bloomberg', 'CNBC', 'WSJ', 'FT']),
            })

    df = pd.DataFrame(rows)
    print(f"   ✅ Synthetic news: {len(df):,} articles")
    return df


df_news = load_news_dataset(NEWS_PATH_1, NEWS_PATH_2)
print(f"\nNews sample:\n{df_news[['date','ticker','headline']].head(3).to_string()}")


# ── Dataset 3: Global Markets ────────────────────────────────────────────
print("\n🌍 Loading Dataset 3: Global Stock Market 2008-Present...")

GLOBAL_PATH = '/kaggle/input/global-stock-market-2008-present/'

def load_global_markets(path: str) -> pd.DataFrame:
    """
    Loads global index CSV files.
    Expected columns: Date, Open, High, Low, Close, Volume
    Each file represents a different global index / commodity.
    """
    if not os.path.exists(path):
        print("   ⚠  Global dataset not found — generating synthetic data")
        return _synthetic_global()

    csv_files = glob.glob(os.path.join(path, '*.csv'))
    if not csv_files:
        return _synthetic_global()

    all_dfs = []
    for fp in csv_files:
        index_name = Path(fp).stem
        try:
            df = pd.read_csv(fp, parse_dates=['Date'])
            df.columns = [c.strip().lower() for c in df.columns]
            df['index_name'] = index_name
            df = df.rename(columns={'date': 'date'})
            df = df[df['date'] >= '2008-01-01'].copy()
            df = df.sort_values('date').reset_index(drop=True)
            all_dfs.append(df)
        except Exception:
            pass

    if not all_dfs:
        return _synthetic_global()

    combined = pd.concat(all_dfs, ignore_index=True)
    print(f"   ✅ Global markets: {combined['index_name'].nunique()} indices — {len(combined):,} rows")
    return combined


def _synthetic_global() -> pd.DataFrame:
    """Synthetic global market data."""
    np.random.seed(99)
    indices = {
        'SP500':   {'start': 1400, 'mu': 0.00035, 'sigma': 0.013},
        'NASDAQ':  {'start': 2500, 'mu': 0.00045, 'sigma': 0.016},
        'FTSE100': {'start': 5800, 'mu': 0.00015, 'sigma': 0.011},
        'DAX':     {'start': 6000, 'mu': 0.00025, 'sigma': 0.013},
        'NIKKEI':  {'start': 8000, 'mu': 0.00020, 'sigma': 0.014},
        'GOLD':    {'start': 900,  'mu': 0.00018, 'sigma': 0.010},
        'OIL':     {'start': 55,   'mu': 0.00005, 'sigma': 0.025},
        'VIX':     {'start': 20,   'mu': -0.0001, 'sigma': 0.040},
    }

    # Historical crisis shocks
    crisis_periods = [
        ('2008-09-15', '2009-03-01', -0.008, 0.025),  # GFC
        ('2020-02-20', '2020-03-23', -0.015, 0.040),  # COVID crash
        ('2020-03-24', '2020-08-01',  0.010, 0.020),  # COVID recovery
        ('2022-01-01', '2022-10-01', -0.003, 0.018),  # Rate hike bear
    ]

    dates = pd.bdate_range(start='2008-01-01', end='2024-01-01')
    rows = []

    for idx_name, params in indices.items():
        price = params['start']
        for date in dates:
            # Check crisis periods
            extra_mu, extra_sigma = 0.0, 0.0
            for (cs, ce, cm, cs2) in crisis_periods:
                if pd.Timestamp(cs) <= date <= pd.Timestamp(ce):
                    extra_mu    += cm
                    extra_sigma += cs2

            ret   = np.random.normal(params['mu'] + extra_mu,
                                     params['sigma'] + extra_sigma)
            price = max(price * (1 + ret), 0.1)
            rows.append({
                'date': date,
                'index_name': idx_name,
                'open':  round(price * np.random.uniform(0.998, 1.002), 4),
                'high':  round(price * np.random.uniform(1.000, 1.012), 4),
                'low':   round(price * np.random.uniform(0.988, 1.000), 4),
                'close': round(price, 4),
                'volume': int(np.random.lognormal(14, 0.8)),
            })

    df = pd.DataFrame(rows)
    print(f"   ✅ Synthetic global: {len(indices)} indices × {len(dates)} days = {len(df):,} rows")
    return df


df_global = load_global_markets(GLOBAL_PATH)
print(f"\nGlobal sample:\n{df_global[['date','index_name','close']].head(5).to_string()}")
print("\n✅ CELL 2 COMPLETE — All 3 datasets loaded")


# ════════════════════════════════════════════════════════════════════════════
# KAGGLE CELL 3 — Clean and Preprocess All Data
# ════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 65)
print("CELL 3 — Data Cleaning & Preprocessing")
print("=" * 65)

# ── 3A: Clean NASDAQ stock data ─────────────────────────────────────────
def clean_nasdaq(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df['date'] = pd.to_datetime(df['date'])

    # Remove rows with zero or negative prices
    price_cols = ['open', 'high', 'low', 'close']
    for col in price_cols:
        if col in df.columns:
            df = df[df[col] > 0]

    # Ensure OHLC consistency
    df['high'] = df[['high', 'open', 'close']].max(axis=1)
    df['low']  = df[['low',  'open', 'close']].min(axis=1)

    # Remove volume = 0 days (non-trading)
    if 'volume' in df.columns:
        df = df[df['volume'] > 0]

    # Remove extreme outliers (price moves > 50% in one day)
    df = df.sort_values(['ticker', 'date'])
    df['_prev_close'] = df.groupby('ticker')['close'].shift(1)
    df['_ret'] = (df['close'] - df['_prev_close']) / df['_prev_close'].abs()
    df = df[df['_ret'].abs() < 0.50].drop(columns=['_prev_close', '_ret'])

    # Fill missing dates per ticker with forward fill
    df = df.sort_values(['ticker', 'date']).reset_index(drop=True)

    print(f"   NASDAQ cleaned: {len(df):,} rows, {df['ticker'].nunique()} tickers")
    return df


# ── 3B: Clean and score news sentiment ──────────────────────────────────
def clean_and_score_news(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df['date'] = pd.to_datetime(df['date'], errors='coerce')
    df = df.dropna(subset=['date', 'headline'])
    df['headline'] = df['headline'].astype(str).str.strip()
    df = df[df['headline'].str.len() > 10]

    # Compute sentiment scores
    print("   Scoring news sentiment (this takes ~1 min for large datasets)...")

    if VADER_AVAILABLE:
        analyzer = SentimentIntensityAnalyzer()
        def score_vader(text):
            scores = analyzer.polarity_scores(str(text))
            return scores['compound']  # -1 to +1
        df['sentiment_raw'] = df['headline'].apply(score_vader)
    elif TEXTBLOB_AVAILABLE:
        def score_textblob(text):
            return TextBlob(str(text)).sentiment.polarity
        df['sentiment_raw'] = df['headline'].apply(score_textblob)
    else:
        # Keyword-based fallback
        POS_WORDS = {'record','surge','beat','growth','profit','gain','rally',
                     'upgrade','bullish','strong','rise','buyback','dividend'}
        NEG_WORDS = {'crash','loss','fine','recall','deficit','warn','drop',
                     'decline','downgrade','bearish','weak','fraud','default'}
        def score_keyword(text):
            words = set(str(text).lower().split())
            pos = len(words & POS_WORDS)
            neg = len(words & NEG_WORDS)
            total = pos + neg
            return (pos - neg) / total if total > 0 else 0.0
        df['sentiment_raw'] = df['headline'].apply(score_keyword)

    # Classify into buckets
    df['sentiment_label'] = pd.cut(
        df['sentiment_raw'],
        bins=[-1.01, -0.05, 0.05, 1.01],
        labels=['negative', 'neutral', 'positive']
    )

    df = df.sort_values('date').reset_index(drop=True)
    print(f"   News cleaned: {len(df):,} articles")
    print(f"   Sentiment distribution:\n{df['sentiment_label'].value_counts().to_string()}")
    return df


# ── 3C: Clean global market data ────────────────────────────────────────
def clean_global(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df['date'] = pd.to_datetime(df['date'])
    df = df[df['close'] > 0].copy()
    df = df.sort_values(['index_name', 'date']).reset_index(drop=True)
    print(f"   Global cleaned: {len(df):,} rows, {df['index_name'].nunique()} indices")
    return df


# ── 3D: Build market-wide daily summary from global data ─────────────────
def build_market_summary(df_global: pd.DataFrame) -> pd.DataFrame:
    """
    Pivot global index data into a single daily row showing
    the state of all major markets simultaneously.
    Used to detect macro regimes (crisis vs boom vs normal).
    """
    pivot = df_global.pivot_table(
        index='date', columns='index_name', values='close', aggfunc='last'
    ).reset_index()
    pivot = pivot.sort_values('date').reset_index(drop=True)

    # Compute returns for each index
    index_cols = [c for c in pivot.columns if c != 'date']
    for col in index_cols:
        pivot[f'{col}_ret_5d']  = pivot[col].pct_change(5)
        pivot[f'{col}_ret_20d'] = pivot[col].pct_change(20)
        pivot[f'{col}_vol_20']  = pivot[f'{col}_ret_5d'].rolling(20).std() * np.sqrt(252)

    pivot = pivot.dropna().reset_index(drop=True)
    print(f"   Market summary: {len(pivot):,} daily rows, {len(pivot.columns)} columns")
    return pivot

df_nasdaq_clean = clean_nasdaq(df_nasdaq)
df_news_clean   = clean_and_score_news(df_news)
df_global_clean = clean_global(df_global)
df_market_summary = build_market_summary(df_global_clean)

print("\n✅ CELL 3 COMPLETE — All datasets cleaned")


# ════════════════════════════════════════════════════════════════════════════
# KAGGLE CELL 4 — Feature Engineering
# ════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 65)
print("CELL 4 — Feature Engineering")
print("=" * 65)

# ── 4A: Technical features per ticker from NASDAQ data ───────────────────
def compute_technical_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    For each ticker, compute a full set of technical indicators.
    Returns one row per (ticker, date) with 45+ features.
    """
    df = df.sort_values(['ticker', 'date']).copy()
    results = []

    for ticker, grp in df.groupby('ticker'):
        g = grp.sort_values('date').copy()
        close  = g['close']
        high   = g['high']
        low    = g['low']
        volume = g['volume']

        # ── Returns ──────────────────────────────────────────────────────
        g['ret_1d']  = close.pct_change(1)
        g['ret_5d']  = close.pct_change(5)
        g['ret_10d'] = close.pct_change(10)
        g['ret_20d'] = close.pct_change(20)
        g['ret_60d'] = close.pct_change(60)

        # ── Moving Averages ──────────────────────────────────────────────
        for w in [5, 10, 20, 50, 200]:
            sma = close.rolling(w, min_periods=w//2).mean()
            g[f'sma_{w}']       = sma
            g[f'sma_{w}_ratio'] = close / (sma + 1e-9)

        # ── EMA ──────────────────────────────────────────────────────────
        for s in [9, 12, 26]:
            g[f'ema_{s}'] = close.ewm(span=s, adjust=False).mean()

        # ── MACD ─────────────────────────────────────────────────────────
        g['macd']        = g['ema_12'] - g['ema_26']
        g['macd_signal'] = g['macd'].ewm(span=9, adjust=False).mean()
        g['macd_hist']   = g['macd'] - g['macd_signal']

        # ── Bollinger Bands ───────────────────────────────────────────────
        bb_mid = close.rolling(20).mean()
        bb_std = close.rolling(20).std()
        g['bb_upper']  = bb_mid + 2 * bb_std
        g['bb_lower']  = bb_mid - 2 * bb_std
        g['bb_width']  = (g['bb_upper'] - g['bb_lower']) / (bb_mid + 1e-9)
        g['bb_pos']    = (close - g['bb_lower']) / (g['bb_upper'] - g['bb_lower'] + 1e-9)

        # ── RSI ───────────────────────────────────────────────────────────
        delta = close.diff()
        gain  = delta.clip(lower=0).rolling(14).mean()
        loss  = (-delta.clip(upper=0)).rolling(14).mean()
        g['rsi']    = 100 - 100 / (1 + gain / (loss + 1e-9))
        g['rsi_ob'] = (g['rsi'] > 70).astype(int)
        g['rsi_os'] = (g['rsi'] < 30).astype(int)

        # ── ATR ───────────────────────────────────────────────────────────
        tr1 = high - low
        tr2 = (high - close.shift()).abs()
        tr3 = (low  - close.shift()).abs()
        g['atr']       = pd.concat([tr1,tr2,tr3], axis=1).max(axis=1).rolling(14).mean()
        g['atr_ratio'] = g['atr'] / (close + 1e-9)

        # ── Volatility ────────────────────────────────────────────────────
        g['vol_20']    = g['ret_1d'].rolling(20).std() * np.sqrt(252)
        g['vol_60']    = g['ret_1d'].rolling(60).std() * np.sqrt(252)
        g['vol_ratio'] = g['vol_20'] / (g['vol_60'] + 1e-9)

        # ── Volume ────────────────────────────────────────────────────────
        g['vol_sma20']   = volume.rolling(20).mean()
        g['vol_ratio_v'] = volume / (g['vol_sma20'] + 1e-9)

        # ── Trend & momentum ──────────────────────────────────────────────
        roll_max = close.rolling(50, min_periods=10).max()
        roll_min = close.rolling(50, min_periods=10).min()
        g['trend_strength'] = (close - roll_min) / (roll_max - roll_min + 1e-9)
        g['above_50sma']    = (close > g['sma_50']).astype(int)
        g['above_200sma']   = (close > g['sma_200']).astype(int)
        g['golden_cross']   = (
            (g['sma_50'] > g['sma_200']) &
            (g['sma_50'].shift(1) <= g['sma_200'].shift(1))
        ).astype(int)
        g['death_cross'] = (
            (g['sma_50'] < g['sma_200']) &
            (g['sma_50'].shift(1) >= g['sma_200'].shift(1))
        ).astype(int)

        # ── Candle ────────────────────────────────────────────────────────
        g['body_size']    = (g['close'] - g['open']).abs() / (close + 1e-9)
        g['bullish_cand'] = (g['close'] > g['open']).astype(int)
        g['upper_shadow'] = (high - g[['open','close']].max(axis=1)) / (close + 1e-9)
        g['lower_shadow'] = (g[['open','close']].min(axis=1) - low) / (close + 1e-9)

        # ── Seasonality ───────────────────────────────────────────────────
        g['dow']      = g['date'].dt.dayofweek
        g['month']    = g['date'].dt.month
        g['quarter']  = g['date'].dt.quarter

        # ── Target labels ─────────────────────────────────────────────────
        # Will next 20-day return be positive?
        g['future_ret_20d']     = close.pct_change(20).shift(-20)
        g['target_direction']   = (g['future_ret_20d'] > 0).astype(int)
        # Will there be a >10% drawdown in next 20 days?
        g['future_min_20d']     = close.rolling(20).min().shift(-20)
        g['target_crash']       = (
            (g['future_min_20d'] - close) / close < -0.10
        ).astype(int)
        # Volatility regime label
        g['target_vol_regime']  = (g['vol_20'] > g['vol_20'].rolling(60).mean()).astype(int)

        results.append(g)

    out = pd.concat(results, ignore_index=True)
    print(f"   Technical features: {out.shape[1]} columns, {len(out):,} rows")
    return out


# ── 4B: Daily sentiment aggregation from news ────────────────────────────
def aggregate_daily_sentiment(df_news: pd.DataFrame) -> pd.DataFrame:
    """
    Aggregate per-ticker, per-day sentiment scores.
    Returns: date, ticker, mean_sentiment, n_articles,
             pct_positive, pct_negative, sentiment_momentum
    """
    df = df_news.copy()
    df['date'] = df['date'].dt.normalize()  # strip time component

    daily = df.groupby(['date', 'ticker']).agg(
        mean_sentiment  = ('sentiment_raw', 'mean'),
        std_sentiment   = ('sentiment_raw', 'std'),
        n_articles      = ('sentiment_raw', 'count'),
        pct_positive    = ('sentiment_raw', lambda x: (x > 0.05).mean()),
        pct_negative    = ('sentiment_raw', lambda x: (x < -0.05).mean()),
    ).reset_index()

    daily['std_sentiment']  = daily['std_sentiment'].fillna(0)
    daily['sentiment_mom']  = daily['mean_sentiment'] - daily.groupby('ticker')['mean_sentiment'].transform(
        lambda x: x.rolling(5, min_periods=1).mean().shift(1)
    )

    # Market-wide daily sentiment (all tickers combined)
    market_sent = df.groupby('date').agg(
        market_mean_sentiment = ('sentiment_raw', 'mean'),
        market_n_articles     = ('sentiment_raw', 'count'),
        market_pct_positive   = ('sentiment_raw', lambda x: (x > 0.05).mean()),
        market_pct_negative   = ('sentiment_raw', lambda x: (x < -0.05).mean()),
    ).reset_index()

    daily = daily.merge(market_sent, on='date', how='left')
    print(f"   Daily sentiment: {len(daily):,} rows, {daily['ticker'].nunique()} tickers")
    return daily


# ── 4C: Macro crisis features from global data ───────────────────────────
def build_macro_features(df_summary: pd.DataFrame) -> pd.DataFrame:
    """
    Build macro-level crisis indicators from global market summary.
    These capture systemic market stress — cross-asset correlations,
    global drawdowns, VIX spikes, oil shocks.
    """
    df = df_summary.copy()

    # SP500 drawdown from 52-week high
    if 'SP500' in df.columns:
        df['sp500_52w_high'] = df['SP500'].rolling(252, min_periods=20).max()
        df['sp500_drawdown'] = (df['SP500'] - df['sp500_52w_high']) / (df['sp500_52w_high'] + 1e-9)

    # VIX level (fear index)
    if 'VIX' in df.columns:
        df['vix_high']    = (df['VIX'] > 30).astype(int)
        df['vix_extreme'] = (df['VIX'] > 40).astype(int)
        df['vix_ma20']    = df['VIX'].rolling(20).mean()

    # Cross-asset stress: SP500 + Gold + Oil divergence
    ret_cols = [c for c in df.columns if '_ret_20d' in c]
    if len(ret_cols) >= 3:
        df['cross_asset_spread'] = df[ret_cols].std(axis=1)
        df['n_assets_down']      = (df[ret_cols] < -0.05).sum(axis=1)
        df['n_assets_up']        = (df[ret_cols] >  0.05).sum(axis=1)

    # ── CRISIS LABEL ─────────────────────────────────────────────────────
    # A systemic crisis day: SP500 down >10% in 20d + VIX > 30
    crisis_conditions = []
    if 'sp500_drawdown' in df.columns:
        crisis_conditions.append(df['sp500_drawdown'] < -0.10)
    if 'vix_high' in df.columns:
        crisis_conditions.append(df['vix_high'] == 1)
    if 'n_assets_down' in df.columns:
        crisis_conditions.append(df['n_assets_down'] >= 3)

    if crisis_conditions:
        crisis_mask = crisis_conditions[0]
        for cond in crisis_conditions[1:]:
            crisis_mask = crisis_mask | cond
        df['is_crisis_period'] = crisis_mask.astype(int)
    else:
        df['is_crisis_period'] = 0

    # ── REGIME LABEL ─────────────────────────────────────────────────────
    # 5-class: crash(0) bear(1) neutral(2) bull(3) boom(4)
    if 'SP500_ret_20d' in df.columns:
        ret = df['SP500_ret_20d']
    elif len(ret_cols) > 0:
        ret = df[ret_cols[0]]
    else:
        ret = pd.Series(0, index=df.index)

    df['macro_regime'] = np.select(
        [ret < -0.15, ret < -0.05, ret > 0.10, ret > 0.03],
        [0, 1, 4, 3],
        default=2
    )

    print(f"   Macro features: {len(df):,} rows")
    print(f"   Crisis days: {df['is_crisis_period'].sum():,}  "
          f"({df['is_crisis_period'].mean()*100:.1f}%)")
    print(f"   Regime distribution:\n"
          f"   {df['macro_regime'].value_counts().sort_index().to_dict()}")
    return df


# ── 4D: Merge everything into master feature table ───────────────────────
def build_master_features(df_tech: pd.DataFrame,
                          df_sent: pd.DataFrame,
                          df_macro: pd.DataFrame) -> pd.DataFrame:
    """
    Merge technical, sentiment, and macro features into one table.
    Result: one row per (ticker, date) with 60+ features + target labels.
    """
    # Normalise dates
    df_tech  = df_tech.copy()
    df_sent  = df_sent.copy()
    df_macro = df_macro.copy()
    df_tech['date']  = pd.to_datetime(df_tech['date']).dt.normalize()
    df_sent['date']  = pd.to_datetime(df_sent['date']).dt.normalize()
    df_macro['date'] = pd.to_datetime(df_macro['date']).dt.normalize()

    # Merge sentiment
    df = df_tech.merge(df_sent, on=['date', 'ticker'], how='left')

    # Merge macro (date only — same macro conditions for all tickers that day)
    macro_cols = ['date', 'macro_regime', 'is_crisis_period',
                  'cross_asset_spread', 'n_assets_down', 'n_assets_up']
    macro_cols = [c for c in macro_cols if c in df_macro.columns]
    df = df.merge(df_macro[macro_cols], on='date', how='left')

    # Fill missing sentiment with neutral
    for col in ['mean_sentiment', 'std_sentiment', 'market_mean_sentiment',
                'pct_positive', 'pct_negative', 'sentiment_mom']:
        if col in df.columns:
            df[col] = df[col].fillna(0)
    for col in ['n_articles', 'market_n_articles']:
        if col in df.columns:
            df[col] = df[col].fillna(0)

    # Fill macro with 0 when no global data available for that date
    for col in ['macro_regime', 'is_crisis_period', 'cross_asset_spread',
                'n_assets_down', 'n_assets_up']:
        if col in df.columns:
            df[col] = df[col].fillna(df[col].median() if col != 'macro_regime' else 2)

    print(f"   Master features: {df.shape[1]} columns, {len(df):,} rows")
    return df


# Run feature engineering
print("\nBuilding technical features from NASDAQ data...")
df_tech    = compute_technical_features(df_nasdaq_clean)

print("Aggregating daily news sentiment...")
df_sent    = aggregate_daily_sentiment(df_news_clean)

print("Building macro crisis features from global data...")
df_macro   = build_macro_features(df_market_summary)

print("Merging all features into master table...")
df_master  = build_master_features(df_tech, df_sent, df_macro)

print(f"\n✅ CELL 4 COMPLETE — Master feature table: {df_master.shape}")


# ════════════════════════════════════════════════════════════════════════════
# KAGGLE CELL 5 — Train Machine Learning Models
# ════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 65)
print("CELL 5 — Model Training")
print("=" * 65)

from sklearn.ensemble import (
    RandomForestClassifier, GradientBoostingClassifier,
    RandomForestRegressor, GradientBoostingRegressor,
    VotingClassifier
)
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.preprocessing import StandardScaler
from sklearn.impute import SimpleImputer
from sklearn.model_selection import TimeSeriesSplit
from sklearn.metrics import (
    accuracy_score, roc_auc_score, classification_report,
    mean_absolute_error, r2_score, confusion_matrix
)
from sklearn.pipeline import Pipeline

# ── Define feature columns ───────────────────────────────────────────────
TECH_FEATURES = [
    'ret_1d','ret_5d','ret_10d','ret_20d',
    'sma_5_ratio','sma_10_ratio','sma_20_ratio','sma_50_ratio',
    'macd','macd_hist',
    'bb_width','bb_pos',
    'rsi','rsi_ob','rsi_os',
    'atr_ratio',
    'vol_20','vol_60','vol_ratio',
    'vol_ratio_v',
    'trend_strength','above_50sma','above_200sma',
    'golden_cross','death_cross',
    'body_size','bullish_cand','upper_shadow','lower_shadow',
    'dow','month','quarter',
]

SENTIMENT_FEATURES = [
    'mean_sentiment','std_sentiment','n_articles',
    'pct_positive','pct_negative','sentiment_mom',
    'market_mean_sentiment','market_n_articles',
    'market_pct_positive','market_pct_negative',
]

MACRO_FEATURES = [
    'is_crisis_period','cross_asset_spread',
    'n_assets_down','n_assets_up',
]

ALL_FEATURES = (
    TECH_FEATURES
    + [f for f in SENTIMENT_FEATURES if f in df_master.columns]
    + [f for f in MACRO_FEATURES if f in df_master.columns]
)

TARGET_DIRECTION = 'target_direction'   # Will price go up next 20d?
TARGET_CRASH     = 'target_crash'       # Will there be >10% drawdown?
TARGET_VOL       = 'target_vol_regime'  # High volatility regime?

# ── Robust data prep — tolerates NaNs in features and targets ────────────
# Step 1: Only require targets to be non-null (features will be imputed)
target_cols = [c for c in [TARGET_DIRECTION, TARGET_CRASH] if c in df_master.columns]
df_model = df_master.dropna(subset=target_cols).copy()
df_model = df_model.sort_values('date').reset_index(drop=True)

# Step 2: Only keep feature columns that actually exist in the merged table
feature_cols_avail = [c for c in ALL_FEATURES if c in df_model.columns]

# Step 3: Drop rows where MORE THAN 70% of features are NaN
#         (keeps early rows that are missing only long-window features)
feat_df = df_model[feature_cols_avail]
nan_frac = feat_df.isnull().mean(axis=1)
df_model = df_model[nan_frac < 0.70].reset_index(drop=True)

print(f"Rows after target dropna      : {len(df_master.dropna(subset=target_cols)):,}")
print(f"Rows after 70% NaN filter     : {len(df_model):,}")
print(f"Features available            : {len(feature_cols_avail)} / {len(ALL_FEATURES)}")

if len(df_model) == 0:
    raise RuntimeError(
        "Still 0 rows after filtering — your tickers likely have fewer than "
        "200 trading days each. Either load more tickers (increase max_tickers) "
        "or reduce the start_date to an earlier year so tickers have more history."
    )

feat_df_clean = df_model[feature_cols_avail].copy()

# Replace all-NaN columns with 0 so the imputer doesn't crash on them
all_nan_cols = feat_df_clean.columns[feat_df_clean.isnull().all()].tolist()
if all_nan_cols:
    print(f"   ⚠  Filling {len(all_nan_cols)} all-NaN columns with 0: {all_nan_cols}")
    feat_df_clean[all_nan_cols] = 0.0

X_raw = feat_df_clean.values
y_dir   = df_model[TARGET_DIRECTION].values.astype(int)
y_crash = df_model[TARGET_CRASH].values.astype(int)
y_vol   = df_model[TARGET_VOL].values.astype(int) if TARGET_VOL in df_model.columns else y_dir.copy()

print(f"\nModel samples : {len(X_raw):,}")
print(f"Features used : {X_raw.shape[1]}")
print(f"Direction      : Up={y_dir.mean():.1%} | Down={1-y_dir.mean():.1%}")
print(f"Crash events   : {y_crash.mean():.1%} of samples")

# Time-series train/test split (last 20% as test — no leakage)
# Ensure at least 50 rows in each split
split_idx = max(50, int(len(X_raw) * 0.80))
split_idx = min(split_idx, len(X_raw) - 10)  # always keep ≥10 test rows
X_tr_raw, X_te_raw = X_raw[:split_idx], X_raw[split_idx:]
y_dir_tr,  y_dir_te  = y_dir[:split_idx],   y_dir[split_idx:]
y_crash_tr, y_crash_te = y_crash[:split_idx], y_crash[split_idx:]
y_vol_tr, y_vol_te = y_vol[:split_idx], y_vol[split_idx:]

print(f"Train rows: {len(X_tr_raw):,}  |  Test rows: {len(X_te_raw):,}")

# Impute + scale — SimpleImputer handles remaining NaNs column-by-column
imputer = SimpleImputer(strategy='median')
X_tr = imputer.fit_transform(X_tr_raw)
X_te = imputer.transform(X_te_raw)

scaler = StandardScaler()
X_tr_s = scaler.fit_transform(X_tr)
X_te_s = scaler.transform(X_te)


# ── MODEL 1: Price Direction Classifier ─────────────────────────────────
print("\n── MODEL 1: Price Direction (Up/Down) ──")
rf_dir = RandomForestClassifier(
    n_estimators=300, max_depth=8, min_samples_leaf=5,
    class_weight='balanced', random_state=42, n_jobs=-1
)
gb_dir = GradientBoostingClassifier(
    n_estimators=200, max_depth=4, learning_rate=0.05,
    subsample=0.8, random_state=42
)
lr_dir = LogisticRegression(C=0.5, max_iter=1000, random_state=42)

rf_dir.fit(X_tr_s, y_dir_tr)
gb_dir.fit(X_tr_s, y_dir_tr)
lr_dir.fit(X_tr_s, y_dir_tr)

direction_model = VotingClassifier(
    estimators=[('rf', rf_dir), ('gb', gb_dir), ('lr', lr_dir)],
    voting='soft', weights=[2, 2, 1]
)
direction_model.fit(X_tr_s, y_dir_tr)
dir_preds = direction_model.predict(X_te_s)
dir_proba = direction_model.predict_proba(X_te_s)[:, 1]

dir_acc = accuracy_score(y_dir_te, dir_preds)
dir_auc = roc_auc_score(y_dir_te, dir_proba)
print(f"   Accuracy : {dir_acc:.4f}")
print(f"   ROC-AUC  : {dir_auc:.4f}")
print(f"   Sentiment features contributed: "
      f"{sum(1 for f in SENTIMENT_FEATURES if f in [c for c in ALL_FEATURES if c in df_model.columns])}"
      f" / {len(SENTIMENT_FEATURES)} features")


# ── MODEL 2: Crash / Market Shock Probability ───────────────────────────
print("\n── MODEL 2: Market Crash Probability ──")
rf_crash = RandomForestClassifier(
    n_estimators=300, max_depth=6, min_samples_leaf=3,
    class_weight='balanced', random_state=42, n_jobs=-1
)
gb_crash = GradientBoostingClassifier(
    n_estimators=200, max_depth=3, learning_rate=0.05,
    subsample=0.8, random_state=42
)

rf_crash.fit(X_tr_s, y_crash_tr)
gb_crash.fit(X_tr_s, y_crash_tr)

crash_model = VotingClassifier(
    estimators=[('rf', rf_crash), ('gb', gb_crash)],
    voting='soft', weights=[1, 1]
)
crash_model.fit(X_tr_s, y_crash_tr)
crash_preds = crash_model.predict(X_te_s)
crash_proba = crash_model.predict_proba(X_te_s)[:, 1]

crash_acc = accuracy_score(y_crash_te, crash_preds)
try:
    crash_auc = roc_auc_score(y_crash_te, crash_proba)
except ValueError:
    crash_auc = 0.5
print(f"   Accuracy : {crash_acc:.4f}")
print(f"   ROC-AUC  : {crash_auc:.4f}")
print(f"   Crash events detected: {crash_preds.sum()} / {y_crash_te.sum()} actual")


# ── MODEL 3: Volatility Regime Estimator ────────────────────────────────
print("\n── MODEL 3: Volatility Regime (High/Low) ──")
vol_model = RandomForestClassifier(
    n_estimators=200, max_depth=6, min_samples_leaf=5,
    class_weight='balanced', random_state=42, n_jobs=-1
)
vol_model.fit(X_tr_s, y_vol_tr)
vol_preds = vol_model.predict(X_te_s)
vol_proba = vol_model.predict_proba(X_te_s)[:, 1]

vol_acc = accuracy_score(y_vol_te, vol_preds)
vol_auc = roc_auc_score(y_vol_te, vol_proba)
print(f"   Accuracy : {vol_acc:.4f}")
print(f"   ROC-AUC  : {vol_auc:.4f}")


# ── MODEL 4: News Sentiment → Price Impact Regressor ────────────────────
print("\n── MODEL 4: News Sentiment → 5-Day Price Impact ──")

# Build: does high news sentiment predict 5-day return?
if 'mean_sentiment' in df_model.columns and 'ret_5d' in df_model.columns:
    sent_df = df_model.dropna(subset=['mean_sentiment', 'ret_5d']).copy()
    Xs = sent_df[['mean_sentiment', 'std_sentiment', 'n_articles',
                  'pct_positive', 'pct_negative', 'sentiment_mom',
                  'market_mean_sentiment', 'ret_1d', 'vol_20']].values
    Xs = np.nan_to_num(Xs, nan=0)
    ys = sent_df['ret_5d'].values.astype(float)

    split2 = int(len(Xs) * 0.80)
    Xs_tr, Xs_te = Xs[:split2], Xs[split2:]
    ys_tr, ys_te = ys[:split2], ys[split2:]

    sc2 = StandardScaler()
    Xs_tr_s = sc2.fit_transform(Xs_tr)
    Xs_te_s = sc2.transform(Xs_te)

    sentiment_impact_model = GradientBoostingRegressor(
        n_estimators=200, max_depth=4, learning_rate=0.05,
        subsample=0.8, random_state=42
    )
    sentiment_impact_model.fit(Xs_tr_s, ys_tr)
    si_preds = sentiment_impact_model.predict(Xs_te_s)
    si_mae = mean_absolute_error(ys_te, si_preds)
    si_r2  = r2_score(ys_te, si_preds)
    print(f"   MAE : {si_mae:.5f}")
    print(f"   R²  : {si_r2:.4f}")

    # Sentiment scaler needed for news-impact model
    sentiment_scaler = sc2
else:
    print("   ⚠  Sentiment features missing — skipping news-impact model")
    sentiment_impact_model = None
    sentiment_scaler = None
    si_r2 = 0.0

print("\n✅ CELL 5 COMPLETE — All 4 models trained")


# ════════════════════════════════════════════════════════════════════════════
# KAGGLE CELL 6 — Evaluate Models & Plot Results
# ════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 65)
print("CELL 6 — Evaluation & Visualisation")
print("=" * 65)

fig, axes = plt.subplots(2, 3, figsize=(20, 12))
fig.patch.set_facecolor('#04060a')
fig.suptitle('Finance Bandersnatch — Market ML Model Evaluation',
             color='white', fontsize=14, fontweight='bold')

for ax in axes.flat:
    ax.set_facecolor('#0c1220')
    for spine in ax.spines.values():
        spine.set_color('#1a2640')
    ax.tick_params(colors='#8ba3c7')

# 1. Feature importance — Direction model (using inner RF)
ax = axes[0, 0]
feat_names = [c for c in ALL_FEATURES if c in df_model.columns]
imps = rf_dir.feature_importances_
top_n = 15
idx = np.argsort(imps)[-top_n:]
colors = ['#00ff88' if f in SENTIMENT_FEATURES else
          '#00d4ff' if f in MACRO_FEATURES else
          '#a78bfa' for f in [feat_names[i] for i in idx]]
ax.barh([feat_names[i] for i in idx], imps[idx], color=colors)
ax.set_title('Top Feature Importances\n(Direction Model)', color='white')
from matplotlib.patches import Patch
legend_els = [Patch(facecolor='#00ff88', label='Sentiment'),
              Patch(facecolor='#00d4ff', label='Technical'),
              Patch(facecolor='#a78bfa', label='Macro')]
ax.legend(handles=legend_els, facecolor='#0c1220', labelcolor='white', fontsize=7)

# 2. Confusion matrix — Direction
ax = axes[0, 1]
cm = confusion_matrix(y_dir_te, dir_preds)
sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', ax=ax,
            xticklabels=['Down','Up'], yticklabels=['Down','Up'])
ax.set_title(f'Direction Confusion Matrix\nAUC={dir_auc:.3f}', color='white')

# 3. Crash probability distribution
ax = axes[0, 2]
ax.hist(crash_proba[y_crash_te==0], bins=30, alpha=0.7,
        color='#00d4ff', label='No Crash', density=True)
ax.hist(crash_proba[y_crash_te==1], bins=30, alpha=0.7,
        color='#ff4560', label='Crash', density=True)
ax.axvline(0.5, color='white', linestyle='--', alpha=0.5)
ax.set_title(f'Crash Probability Distribution\nAUC={crash_auc:.3f}', color='white')
ax.legend(facecolor='#0c1220', labelcolor='white', fontsize=8)
ax.set_xlabel('Predicted Crash Probability', color='#8ba3c7')

# 4. Sentiment vs price return scatter
ax = axes[1, 0]
if 'mean_sentiment' in df_model.columns:
    sample = df_model.sample(min(2000, len(df_model)), random_state=42)
    sc_colors = np.where(sample['ret_5d'].values > 0, '#00ff88', '#ff4560')
    ax.scatter(sample['mean_sentiment'], sample['ret_5d'],
               c=sc_colors, alpha=0.3, s=8)
    ax.axhline(0, color='white', alpha=0.3)
    ax.axvline(0, color='white', alpha=0.3)
    ax.set_title('News Sentiment vs 5-Day Return', color='white')
    ax.set_xlabel('Mean Daily Sentiment', color='#8ba3c7')
    ax.set_ylabel('5-Day Price Return', color='#8ba3c7')
else:
    ax.text(0.5, 0.5, 'No sentiment data', transform=ax.transAxes,
            ha='center', color='white')

# 5. Volatility regime timeline
ax = axes[1, 1]
if 'vol_20' in df_model.columns:
    timeline = df_model.groupby('date')['vol_20'].mean().reset_index()
    timeline = timeline.sort_values('date')
    ax.fill_between(range(len(timeline)), timeline['vol_20'],
                    alpha=0.6, color='#00d4ff')
    ax.axhline(timeline['vol_20'].mean(), color='#ff4560',
               linestyle='--', alpha=0.7, label='Mean vol')
    ax.set_title('Average Market Volatility Over Time', color='white')
    ax.set_ylabel('Annualised Volatility', color='#8ba3c7')
    ax.legend(facecolor='#0c1220', labelcolor='white', fontsize=8)

# 6. Model performance summary
ax = axes[1, 2]
ax.axis('off')
models = ['Direction\nClassifier', 'Crash\nDetector',
          'Volatility\nRegime', 'Sentiment\nImpact']
accs   = [dir_acc, crash_acc, vol_acc, max(0, si_r2)]
labels = ['Accuracy', 'Accuracy', 'Accuracy', 'R²']
colors = ['#00ff88', '#ff4560', '#a78bfa', '#fbbf24']
y_pos  = np.arange(len(models))
ax.barh(y_pos, accs, color=colors, height=0.5)
for i, (acc, lbl) in enumerate(zip(accs, labels)):
    ax.text(acc + 0.01, i, f'{acc:.3f} ({lbl})', va='center',
            color='white', fontsize=9)
ax.set_xlim(0, 1.15)
ax.set_yticks(y_pos)
ax.set_yticklabels(models, color='white', fontsize=9)
ax.set_title('Model Performance Summary', color='white')
ax.set_facecolor('#0c1220')

plt.tight_layout()
plt.savefig('market_model_evaluation.png', dpi=150,
            bbox_inches='tight', facecolor='#04060a')
plt.close()
print("   📊 Saved: market_model_evaluation.png")
print("✅ CELL 6 COMPLETE — Evaluation complete")


# ════════════════════════════════════════════════════════════════════════════
# KAGGLE CELL 7 — Build Unified Prediction Engine & Export
# ════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 65)
print("CELL 7 — Build Market Model & Export")
print("=" * 65)


class MarketModel:
    """
    Unified market prediction engine loaded by the backend simulation.
    Wraps all trained models behind a single .predict() interface.

    Usage in backend (simulation_engine.py):
        from ml_loader import predict_market_regime
        regime_info = predict_market_regime(features_dict)
    """

    REGIME_NAMES = {0: 'crash', 1: 'bear', 2: 'neutral', 3: 'bull', 4: 'boom'}

    # Base quarterly returns per regime (used to generate simulation returns)
    REGIME_QUARTERLY_RETURNS = {
        'crash':   {'stocks': -0.22, 'gold':  0.12, 'volatility': 0.45},
        'bear':    {'stocks': -0.08, 'gold':  0.04, 'volatility': 0.28},
        'neutral': {'stocks':  0.02, 'gold':  0.01, 'volatility': 0.15},
        'bull':    {'stocks':  0.10, 'gold': -0.01, 'volatility': 0.12},
        'boom':    {'stocks':  0.22, 'gold': -0.02, 'volatility': 0.20},
    }

    def __init__(self, direction_model, crash_model, vol_model,
                 sentiment_impact_model, scaler, imputer,
                 sentiment_scaler, feature_cols, sentiment_feature_cols):
        self.direction_model         = direction_model
        self.crash_model             = crash_model
        self.vol_model               = vol_model
        self.sentiment_impact_model  = sentiment_impact_model
        self.scaler                  = scaler
        self.imputer                 = imputer
        self.sentiment_scaler        = sentiment_scaler
        self.feature_cols            = feature_cols
        self.sentiment_feature_cols  = sentiment_feature_cols
        self.trained_at              = str(datetime.today().date())

    def predict(self, feature_dict: dict,
                news_features: dict = None) -> dict:
        """
        Main prediction interface.

        Args:
            feature_dict: dict mapping feature name → value for technical/macro features
            news_features: optional dict with sentiment features
                           {mean_sentiment, n_articles, pct_positive, pct_negative, ...}

        Returns:
            dict with:
                regime, bull_prob, bear_prob, crash_prob,
                vol_regime, predicted_stock_return,
                predicted_gold_return, predicted_volatility,
                news_impact (if news_features provided)
        """
        # Build feature vector
        row = np.array([[feature_dict.get(f, 0.0) for f in self.feature_cols]])
        row = self.imputer.transform(row)
        row = self.scaler.transform(row)

        # Predictions
        bull_prob  = float(self.direction_model.predict_proba(row)[0][1])
        crash_prob = float(self.crash_model.predict_proba(row)[0][1])
        vol_prob   = float(self.vol_model.predict_proba(row)[0][1])

        # Derive regime from probabilities
        if crash_prob > 0.45:
            regime = 'crash'
        elif bull_prob < 0.35:
            regime = 'bear' if crash_prob < 0.25 else 'crash'
        elif bull_prob > 0.70 and crash_prob < 0.10:
            regime = 'boom'
        elif bull_prob > 0.55:
            regime = 'bull'
        else:
            regime = 'neutral'

        base = self.REGIME_QUARTERLY_RETURNS[regime]
        vol_scale = 1.5 if vol_prob > 0.6 else 1.0

        result = {
            'regime':                  regime,
            'bull_prob':               round(bull_prob, 4),
            'bear_prob':               round(1 - bull_prob, 4),
            'crash_prob':              round(crash_prob, 4),
            'vol_regime':              'high' if vol_prob > 0.5 else 'low',
            'vol_prob':                round(vol_prob, 4),
            'predicted_stock_return':  round(
                base['stocks'] * vol_scale + np.random.normal(0, base['volatility'] * 0.25), 4),
            'predicted_gold_return':   round(
                base['gold']   + np.random.normal(0, 0.03), 4),
            'predicted_volatility':    round(
                base['volatility'] * vol_scale + np.random.normal(0, 0.03), 4),
        }

        # News impact
        if (news_features is not None and
                self.sentiment_impact_model is not None and
                self.sentiment_scaler is not None):
            try:
                sent_cols = ['mean_sentiment', 'std_sentiment', 'n_articles',
                             'pct_positive', 'pct_negative', 'sentiment_mom',
                             'market_mean_sentiment', 'ret_1d', 'vol_20']
                sent_row = np.array([[news_features.get(c, 0.0) for c in sent_cols]])
                sent_row = self.sentiment_scaler.transform(sent_row)
                news_impact = float(self.sentiment_impact_model.predict(sent_row)[0])
                result['news_impact'] = round(news_impact, 4)

                # Shift return prediction based on news
                result['predicted_stock_return'] += news_impact * 0.5
                result['predicted_stock_return']  = round(
                    result['predicted_stock_return'], 4)
            except Exception:
                result['news_impact'] = 0.0
        else:
            result['news_impact'] = 0.0

        return result

    def predict_batch(self, feature_dicts: list) -> list:
        """Predict for multiple feature dicts at once."""
        return [self.predict(fd) for fd in feature_dicts]


# Build and test the model
feature_cols = [c for c in ALL_FEATURES if c in df_model.columns]
sent_cols    = ['mean_sentiment','std_sentiment','n_articles',
                'pct_positive','pct_negative','sentiment_mom',
                'market_mean_sentiment','ret_1d','vol_20']

market_model = MarketModel(
    direction_model        = direction_model,
    crash_model            = crash_model,
    vol_model              = vol_model,
    sentiment_impact_model = sentiment_impact_model,
    scaler                 = scaler,
    imputer                = imputer,
    sentiment_scaler       = sentiment_scaler,
    feature_cols           = feature_cols,
    sentiment_feature_cols = sent_cols,
)

# Smoke test
test_features = {f: float(X_te_s[0][i]) for i, f in enumerate(feature_cols)}
test_news = {'mean_sentiment': 0.15, 'std_sentiment': 0.1, 'n_articles': 12,
             'pct_positive': 0.6, 'pct_negative': 0.2, 'sentiment_mom': 0.05,
             'market_mean_sentiment': 0.08, 'ret_1d': 0.005, 'vol_20': 0.18}
test_output = market_model.predict(test_features, news_features=test_news)

print("🔍 MarketModel smoke test:")
for k, v in test_output.items():
    print(f"   {k:35s}: {v}")

# Save
OUTPUT_DIR = './model_output'
os.makedirs(OUTPUT_DIR, exist_ok=True)

joblib.dump(market_model, f'{OUTPUT_DIR}/market_model.pkl', compress=3)
joblib.dump(scaler,       f'{OUTPUT_DIR}/market_scaler.pkl', compress=3)
joblib.dump(imputer,      f'{OUTPUT_DIR}/market_imputer.pkl', compress=3)

metadata = {
    'model_type':          'MarketModel',
    'version':             '2.0.0',
    'trained_at':          str(datetime.today().date()),
    'feature_cols':        feature_cols,
    'n_features':          len(feature_cols),
    'n_train_samples':     int(len(X_tr_s)),
    'n_test_samples':      int(len(X_te_s)),
    'datasets_used':       ['NASDAQ Stock Market', 'Massive Stock News', 'Global Market 2008+'],
    'performance': {
        'direction_accuracy': round(float(dir_acc),   4),
        'direction_auc':      round(float(dir_auc),   4),
        'crash_accuracy':     round(float(crash_acc), 4),
        'crash_auc':          round(float(crash_auc), 4),
        'volatility_accuracy':round(float(vol_acc),   4),
        'news_impact_r2':     round(float(si_r2),     4),
    },
    'regime_map': MarketModel.REGIME_NAMES,
}
with open(f'{OUTPUT_DIR}/market_metadata.json', 'w') as f:
    json.dump(metadata, f, indent=2)

print(f"\n📁 Files saved to {OUTPUT_DIR}/:")
for fname in sorted(os.listdir(OUTPUT_DIR)):
    size = os.path.getsize(f'{OUTPUT_DIR}/{fname}')
    print(f"   📦 {fname:40s} ({size/1024:.1f} KB)")

print("\n" + "=" * 65)
print("MARKET ML TRAINING COMPLETE")
print("=" * 65)
print(f"  Direction AUC   : {dir_auc:.4f}")
print(f"  Crash AUC       : {crash_auc:.4f}")
print(f"  Volatility Acc  : {vol_acc:.4f}")
print(f"  News Impact R²  : {si_r2:.4f}")
print("\n  ✅ Copy ./model_output/ to backend/ml_models/")
print("  ✅ NOTEBOOK 1 COMPLETE\n")
