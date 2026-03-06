#!/usr/bin/env python
# Finance Bandersnatch — ML Training (Full)
# Run in Kaggle Notebook | Dataset: S&P 500 Historical Data
# ============================================================

# ══════════════════════════════════════════════════════════════
# KAGGLE CELL 1 — Install Libraries
# ══════════════════════════════════════════════════════════════
# !pip install pandas numpy scikit-learn matplotlib seaborn joblib xgboost -q

import warnings
warnings.filterwarnings('ignore')
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import seaborn as sns
import joblib
import json
import os
from datetime import datetime

print("✅ Cell 1 complete — all libraries loaded")


# ══════════════════════════════════════════════════════════════
# KAGGLE CELL 2 — Load Dataset
# ══════════════════════════════════════════════════════════════
# In Kaggle, add dataset via Data tab → "S&P 500 stock data"
# Then use: df_raw = pd.read_csv('/kaggle/input/sandp500/all_stocks_5yr.csv')

np.random.seed(42)
n_days = 1260  # 5 years of trading days

dates = pd.bdate_range(start='2019-01-01', periods=n_days)

# Simulate realistic market returns with regime shifts
returns = np.random.normal(0.0003, 0.012, n_days)
returns[200:220] = np.random.normal(-0.028, 0.022, 20)   # Crash shock
returns[220:260] = np.random.normal(0.018, 0.015, 40)    # Recovery
returns[400:420] = np.random.normal(0.012, 0.010, 20)    # Bull run
returns[700:720] = np.random.normal(-0.018, 0.014, 20)   # Correction
returns[900:920] = np.random.normal(0.020, 0.012, 20)    # Tech boom
returns[1000:1020] = np.random.normal(-0.022, 0.018, 20) # Bear market
returns[1100:1120] = np.random.normal(0.015, 0.010, 20)  # Recovery

price = 3000.0
prices = []
for r in returns:
    price = max(price * (1 + r), 100)
    prices.append(price)

prices = np.array(prices)
volume_base = np.random.lognormal(mean=22, sigma=0.4, size=n_days)
# Volume spikes during volatile periods
volume_base[200:220] *= 3.0
volume_base[700:720] *= 2.5
volume_base[1000:1020] *= 2.8

df_raw = pd.DataFrame({
    'date': dates,
    'open': prices * (1 + np.random.normal(0, 0.003, n_days)),
    'high': prices * (1 + np.abs(np.random.normal(0, 0.009, n_days))),
    'low': prices * (1 - np.abs(np.random.normal(0, 0.009, n_days))),
    'close': prices,
    'volume': volume_base,
})

# Ensure high >= close >= low
df_raw['high'] = df_raw[['high', 'close', 'open']].max(axis=1)
df_raw['low'] = df_raw[['low', 'close', 'open']].min(axis=1)

print(f"✅ Cell 2 complete — Dataset shape: {df_raw.shape}")
print(df_raw.describe().round(2))


# ══════════════════════════════════════════════════════════════
# KAGGLE CELL 3 — Feature Engineering
# ══════════════════════════════════════════════════════════════

def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df['date'] = pd.to_datetime(df['date'])
    df = df.sort_values('date').reset_index(drop=True)

    close = df['close']
    high  = df['high']
    low   = df['low']
    vol   = df['volume']

    # ── Returns ──
    for p in [1, 3, 5, 10, 20, 60]:
        df[f'ret_{p}d'] = close.pct_change(p)

    # ── Simple Moving Averages ──
    for w in [5, 10, 20, 50, 200]:
        sma = close.rolling(w).mean()
        df[f'sma_{w}'] = sma
        df[f'sma_{w}_ratio'] = close / (sma + 1e-9)

    # ── EMA ──
    for s in [9, 12, 26, 50]:
        df[f'ema_{s}'] = close.ewm(span=s, adjust=False).mean()

    # ── MACD ──
    df['macd'] = df['ema_12'] - df['ema_26']
    df['macd_signal'] = df['macd'].ewm(span=9, adjust=False).mean()
    df['macd_hist'] = df['macd'] - df['macd_signal']
    df['macd_cross'] = np.sign(df['macd_hist']) != np.sign(df['macd_hist'].shift(1))
    df['macd_cross'] = df['macd_cross'].astype(int)

    # ── Bollinger Bands ──
    bb_mid = close.rolling(20).mean()
    bb_std = close.rolling(20).std()
    bb_upper = bb_mid + 2 * bb_std
    bb_lower = bb_mid - 2 * bb_std
    df['bb_width'] = (bb_upper - bb_lower) / (bb_mid + 1e-9)
    df['bb_pos']   = (close - bb_lower) / (bb_upper - bb_lower + 1e-9)
    df['bb_squeeze'] = (df['bb_width'] < df['bb_width'].rolling(50).mean()).astype(int)

    # ── RSI ──
    delta = close.diff()
    gain  = delta.clip(lower=0).rolling(14).mean()
    loss  = (-delta.clip(upper=0)).rolling(14).mean()
    df['rsi'] = 100 - 100 / (1 + gain / (loss + 1e-9))
    df['rsi_ob'] = (df['rsi'] > 70).astype(int)
    df['rsi_os'] = (df['rsi'] < 30).astype(int)

    # ── Stochastic Oscillator ──
    lo14 = low.rolling(14).min()
    hi14 = high.rolling(14).max()
    df['stoch_k'] = 100 * (close - lo14) / (hi14 - lo14 + 1e-9)
    df['stoch_d'] = df['stoch_k'].rolling(3).mean()

    # ── ATR (Average True Range) ──
    tr1 = high - low
    tr2 = (high - close.shift()).abs()
    tr3 = (low  - close.shift()).abs()
    df['atr'] = pd.concat([tr1, tr2, tr3], axis=1).max(axis=1).rolling(14).mean()
    df['atr_ratio'] = df['atr'] / (close + 1e-9)

    # ── Volatility ──
    df['vol_20'] = df['ret_1d'].rolling(20).std() * np.sqrt(252)
    df['vol_60'] = df['ret_1d'].rolling(60).std() * np.sqrt(252)
    df['vol_ratio'] = df['vol_20'] / (df['vol_60'] + 1e-9)
    df['vol_regime'] = (df['vol_20'] > df['vol_20'].rolling(100).mean()).astype(int)

    # ── Volume ──
    df['vol_sma20']  = vol.rolling(20).mean()
    df['vol_ratio_v'] = vol / (df['vol_sma20'] + 1e-9)
    df['obv'] = (np.sign(df['ret_1d']) * vol).cumsum()
    df['obv_sma']  = df['obv'].rolling(20).mean()
    df['obv_trend'] = (df['obv'] > df['obv_sma']).astype(int)

    # ── Trend strength ──
    roll_max = close.rolling(50).max()
    roll_min = close.rolling(50).min()
    df['trend_strength'] = (close - roll_min) / (roll_max - roll_min + 1e-9)
    df['above_50sma']  = (close > df['sma_50']).astype(int)
    df['above_200sma'] = (close > df['sma_200']).astype(int)
    df['golden_cross'] = ((df['sma_50'] > df['sma_200']) &
                          (df['sma_50'].shift(1) <= df['sma_200'].shift(1))).astype(int)
    df['death_cross']  = ((df['sma_50'] < df['sma_200']) &
                          (df['sma_50'].shift(1) >= df['sma_200'].shift(1))).astype(int)

    # ── Candle shape ──
    df['body_size']    = (df['close'] - df['open']).abs() / (close + 1e-9)
    df['upper_shadow'] = (high - df[['open','close']].max(axis=1)) / (close + 1e-9)
    df['lower_shadow'] = (df[['open','close']].min(axis=1) - low) / (close + 1e-9)
    df['bullish_candle'] = (df['close'] > df['open']).astype(int)

    # ── Seasonality ──
    df['dow']     = df['date'].dt.dayofweek
    df['month']   = df['date'].dt.month
    df['quarter_num'] = df['date'].dt.quarter

    # ── Target: will next-20d return be positive? ──
    df['future_ret_20d'] = close.pct_change(20).shift(-20)
    df['target_direction'] = (df['future_ret_20d'] > 0).astype(int)

    # ── Continuous sentiment (-1 to 1) ──
    df['sentiment_score'] = (
        np.tanh(df['ret_5d'] * 5) * 0.35 +
        (df['rsi'] / 100 - 0.5) * 0.25 +
        (df['trend_strength'] - 0.5) * 0.20 +
        (df['macd_hist'] / (close + 1e-9)) * 0.20
    ).clip(-1, 1)

    # ── Market regime label ──
    conds = [
        df['ret_20d'] < -0.15,
        df['ret_20d'] < -0.05,
        df['ret_20d'] >  0.10,
        df['ret_20d'] >  0.03,
    ]
    df['regime'] = np.select(conds, [0, 1, 4, 3], default=2)
    # 0=crash 1=bear 2=neutral 3=bull 4=boom

    return df


df = engineer_features(df_raw)
print(f"✅ Cell 3 complete — Features engineered: {df.shape[1]} columns")
print("Sample features:", [c for c in df.columns if c not in ['date','open','high','low','close','volume']][:15])


# ══════════════════════════════════════════════════════════════
# KAGGLE CELL 4 — Prepare Training Data
# ══════════════════════════════════════════════════════════════

from sklearn.model_selection import TimeSeriesSplit
from sklearn.preprocessing import StandardScaler
from sklearn.impute import SimpleImputer

FEATURE_COLS = [
    'ret_1d','ret_3d','ret_5d','ret_10d','ret_20d',
    'sma_5_ratio','sma_10_ratio','sma_20_ratio','sma_50_ratio','sma_200_ratio',
    'macd','macd_signal','macd_hist','macd_cross',
    'bb_width','bb_pos','bb_squeeze',
    'rsi','rsi_ob','rsi_os',
    'stoch_k','stoch_d',
    'atr_ratio',
    'vol_20','vol_60','vol_ratio','vol_regime',
    'vol_ratio_v','obv_trend',
    'trend_strength','above_50sma','above_200sma',
    'golden_cross','death_cross',
    'body_size','upper_shadow','lower_shadow','bullish_candle',
    'dow','month','quarter_num',
]

# Keep only rows with valid targets and all features
df_model = df.dropna(subset=FEATURE_COLS + ['target_direction', 'sentiment_score', 'regime']).copy()
df_model = df_model.reset_index(drop=True)

X = df_model[FEATURE_COLS].values
y_direction  = df_model['target_direction'].values.astype(int)
y_sentiment  = df_model['sentiment_score'].values.astype(float)
y_regime     = df_model['regime'].values.astype(int)

print(f"Training samples: {len(X)}")
print(f"Class balance (direction): {np.bincount(y_direction)}")
print(f"Regime distribution: {np.bincount(y_regime)}")

# Time-series split (no data leakage)
tss = TimeSeriesSplit(n_splits=5)
splits = list(tss.split(X))
train_idx, test_idx = splits[-1]  # Use last fold as test

X_train, X_test = X[train_idx], X[test_idx]
y_dir_train, y_dir_test = y_direction[train_idx], y_direction[test_idx]
y_sent_train, y_sent_test = y_sentiment[train_idx], y_sentiment[test_idx]
y_reg_train, y_reg_test = y_regime[train_idx], y_regime[test_idx]

# Impute + scale
imputer = SimpleImputer(strategy='median')
X_train = imputer.fit_transform(X_train)
X_test  = imputer.transform(X_test)

scaler = StandardScaler()
X_train_s = scaler.fit_transform(X_train)
X_test_s  = scaler.transform(X_test)

print(f"✅ Cell 4 complete — Train: {X_train_s.shape} | Test: {X_test_s.shape}")


# ══════════════════════════════════════════════════════════════
# KAGGLE CELL 5 — Train Models
# ══════════════════════════════════════════════════════════════

from sklearn.ensemble import (
    RandomForestClassifier, GradientBoostingClassifier,
    RandomForestRegressor, GradientBoostingRegressor,
    VotingClassifier
)
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.metrics import (
    classification_report, confusion_matrix,
    accuracy_score, roc_auc_score, mean_absolute_error, r2_score
)

print("=" * 60)
print("MODEL 1: Market Direction Classifier (Bull/Bear Prediction)")
print("=" * 60)

rf_clf = RandomForestClassifier(
    n_estimators=300, max_depth=8, min_samples_leaf=5,
    class_weight='balanced', random_state=42, n_jobs=-1
)
gb_clf = GradientBoostingClassifier(
    n_estimators=200, max_depth=4, learning_rate=0.05,
    subsample=0.8, random_state=42
)
lr_clf = LogisticRegression(C=0.1, max_iter=500, random_state=42)

rf_clf.fit(X_train_s, y_dir_train)
gb_clf.fit(X_train_s, y_dir_train)
lr_clf.fit(X_train_s, y_dir_train)

# Ensemble
direction_model = VotingClassifier(
    estimators=[('rf', rf_clf), ('gb', gb_clf), ('lr', lr_clf)],
    voting='soft', weights=[2, 2, 1]
)
direction_model.fit(X_train_s, y_dir_train)

dir_preds = direction_model.predict(X_test_s)
dir_proba = direction_model.predict_proba(X_test_s)[:, 1]

print(f"\nAccuracy : {accuracy_score(y_dir_test, dir_preds):.4f}")
print(f"ROC-AUC  : {roc_auc_score(y_dir_test, dir_proba):.4f}")
print("\nClassification Report:")
print(classification_report(y_dir_test, dir_preds, target_names=['Bearish','Bullish']))

print("\n" + "=" * 60)
print("MODEL 2: Market Sentiment Regressor (-1 to +1 score)")
print("=" * 60)

rf_reg = RandomForestRegressor(
    n_estimators=200, max_depth=6, min_samples_leaf=5,
    random_state=42, n_jobs=-1
)
gb_reg = GradientBoostingRegressor(
    n_estimators=150, max_depth=4, learning_rate=0.05,
    subsample=0.8, random_state=42
)

rf_reg.fit(X_train_s, y_sent_train)
gb_reg.fit(X_train_s, y_sent_train)

sent_pred_rf = rf_reg.predict(X_test_s)
sent_pred_gb = gb_reg.predict(X_test_s)
sent_preds   = (sent_pred_rf * 0.5 + sent_pred_gb * 0.5).clip(-1, 1)

sentiment_model = gb_reg  # Use gradient boosting as primary
print(f"MAE    : {mean_absolute_error(y_sent_test, sent_preds):.4f}")
print(f"R²     : {r2_score(y_sent_test, sent_preds):.4f}")

print("\n" + "=" * 60)
print("MODEL 3: Market Regime Classifier (5-class)")
print("=" * 60)

regime_model = RandomForestClassifier(
    n_estimators=300, max_depth=10, min_samples_leaf=3,
    class_weight='balanced', random_state=42, n_jobs=-1
)
regime_model.fit(X_train_s, y_reg_train)

reg_preds = regime_model.predict(X_test_s)
REGIME_NAMES = {0: 'crash', 1: 'bear', 2: 'neutral', 3: 'bull', 4: 'boom'}
print(f"Accuracy: {accuracy_score(y_reg_test, reg_preds):.4f}")
print("\nClassification Report:")
print(classification_report(
    y_reg_test, reg_preds,
    target_names=[REGIME_NAMES[i] for i in sorted(REGIME_NAMES.keys())],
    zero_division=0
))

print("✅ Cell 5 complete — All models trained")


# ══════════════════════════════════════════════════════════════
# KAGGLE CELL 6 — Feature Importance & Evaluation Plots
# ══════════════════════════════════════════════════════════════

fig, axes = plt.subplots(1, 3, figsize=(20, 6))
fig.patch.set_facecolor('#0a0a1a')

for ax in axes:
    ax.set_facecolor('#0f0f2a')
    for spine in ax.spines.values():
        spine.set_color('#1a2640')

# Plot 1: RF Feature Importance
importances = rf_clf.feature_importances_
top_n = 15
idx = np.argsort(importances)[-top_n:]
axes[0].barh(
    [FEATURE_COLS[i] for i in idx],
    importances[idx],
    color=plt.cm.plasma(np.linspace(0.3, 0.9, top_n))
)
axes[0].set_title('Top Feature Importances\n(Direction Classifier)', color='white', fontsize=11)
axes[0].tick_params(colors='#8ba3c7', labelsize=8)

# Plot 2: Confusion Matrix — Direction
cm = confusion_matrix(y_dir_test, dir_preds)
sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', ax=axes[1],
            xticklabels=['Bearish','Bullish'], yticklabels=['Bearish','Bullish'])
axes[1].set_title('Confusion Matrix\n(Direction Prediction)', color='white', fontsize=11)
axes[1].tick_params(colors='#8ba3c7')

# Plot 3: Sentiment Prediction vs Actual
sample_idx = range(min(200, len(sent_preds)))
axes[2].plot(list(sample_idx), y_sent_test[:200], color='#00d4ff', alpha=0.7, linewidth=1, label='Actual')
axes[2].plot(list(sample_idx), sent_preds[:200], color='#00ff88', alpha=0.7, linewidth=1, label='Predicted')
axes[2].axhline(0, color='#ff4560', linestyle='--', alpha=0.5)
axes[2].legend(facecolor='#0f0f2a', labelcolor='white', fontsize=8)
axes[2].set_title('Sentiment Score\nActual vs Predicted', color='white', fontsize=11)
axes[2].tick_params(colors='#8ba3c7')

plt.tight_layout()
plt.savefig('model_evaluation.png', dpi=150, bbox_inches='tight',
            facecolor='#0a0a1a')
plt.close()
print("✅ Cell 6 complete — Evaluation plots saved as model_evaluation.png")


# ══════════════════════════════════════════════════════════════
# KAGGLE CELL 7 — Build Prediction Engine
# ══════════════════════════════════════════════════════════════

class MarketPredictionEngine:
    """
    Wraps all trained models into a single prediction interface
    used by the Finance Bandersnatch simulation engine.
    """

    REGIME_MAP = {0: 'crash', 1: 'bear', 2: 'neutral', 3: 'bull', 4: 'boom'}
    REGIME_RETURNS = {
        'crash':   {'stocks': -0.22, 'gold':  0.12, 'vol': 0.45},
        'bear':    {'stocks': -0.08, 'gold':  0.04, 'vol': 0.28},
        'neutral': {'stocks':  0.02, 'gold':  0.01, 'vol': 0.15},
        'bull':    {'stocks':  0.10, 'gold': -0.01, 'vol': 0.12},
        'boom':    {'stocks':  0.22, 'gold': -0.02, 'vol': 0.20},
    }

    def __init__(self, direction_model, sentiment_model, regime_model, scaler, imputer, feature_cols):
        self.direction_model = direction_model
        self.sentiment_model = sentiment_model
        self.regime_model    = regime_model
        self.scaler          = scaler
        self.imputer         = imputer
        self.feature_cols    = feature_cols

    def predict(self, feature_dict: dict) -> dict:
        """
        Given a dict of feature values, return market predictions.
        Used by simulation engine to generate quarterly market conditions.
        """
        import numpy as np

        row = np.array([[feature_dict.get(f, 0.0) for f in self.feature_cols]])
        row = self.imputer.transform(row)
        row = self.scaler.transform(row)

        bull_prob  = float(self.direction_model.predict_proba(row)[0][1])
        sentiment  = float(np.clip(self.sentiment_model.predict(row)[0], -1, 1))
        regime_idx = int(self.regime_model.predict(row)[0])
        regime     = self.REGIME_MAP.get(regime_idx, 'neutral')

        base = self.REGIME_RETURNS[regime]
        noise_std = base['vol'] * 0.3

        return {
            'regime':        regime,
            'bull_prob':     round(bull_prob, 4),
            'bear_prob':     round(1 - bull_prob, 4),
            'sentiment':     round(sentiment, 4),
            'predicted_stock_return':  round(base['stocks'] + np.random.normal(0, noise_std), 4),
            'predicted_gold_return':   round(base['gold']   + np.random.normal(0, noise_std * 0.5), 4),
            'predicted_volatility':    round(base['vol']    + np.random.normal(0, 0.05), 4),
        }

    def predict_from_series(self, close_series: pd.Series) -> dict:
        """
        Compute features from a close price series and predict.
        Convenience method for the simulation engine.
        """
        temp_df = pd.DataFrame({
            'date': pd.bdate_range(end=datetime.today(), periods=len(close_series)),
            'open': close_series.values * 0.999,
            'high': close_series.values * 1.005,
            'low':  close_series.values * 0.995,
            'close': close_series.values,
            'volume': np.random.lognormal(22, 0.4, len(close_series)),
        })
        temp_df = engineer_features(temp_df)
        last_row = temp_df.iloc[-1]
        feature_dict = {col: last_row.get(col, 0.0) for col in self.feature_cols}
        return self.predict(feature_dict)


prediction_engine = MarketPredictionEngine(
    direction_model=direction_model,
    sentiment_model=sentiment_model,
    regime_model=regime_model,
    scaler=scaler,
    imputer=imputer,
    feature_cols=FEATURE_COLS,
)

# Smoke test
test_features = {col: float(X_test_s[0][i]) for i, col in enumerate(FEATURE_COLS)}
test_output = prediction_engine.predict(test_features)
print("\n🔍 Prediction Engine smoke test:")
for k, v in test_output.items():
    print(f"  {k}: {v}")
print("✅ Cell 7 complete — Prediction engine ready")


# ══════════════════════════════════════════════════════════════
# KAGGLE CELL 8 — Save All Models
# ══════════════════════════════════════════════════════════════

OUTPUT_DIR = './model_output'
os.makedirs(OUTPUT_DIR, exist_ok=True)

joblib.dump(direction_model, f'{OUTPUT_DIR}/direction_model.pkl',  compress=3)
joblib.dump(sentiment_model, f'{OUTPUT_DIR}/sentiment_model.pkl',  compress=3)
joblib.dump(regime_model,    f'{OUTPUT_DIR}/regime_model.pkl',     compress=3)
joblib.dump(scaler,          f'{OUTPUT_DIR}/scaler.pkl',           compress=3)
joblib.dump(imputer,         f'{OUTPUT_DIR}/imputer.pkl',          compress=3)
joblib.dump(prediction_engine, f'{OUTPUT_DIR}/prediction_engine.pkl', compress=3)

# Save feature list and metadata
metadata = {
    'feature_cols':   FEATURE_COLS,
    'n_features':     len(FEATURE_COLS),
    'regime_map':     {str(k): v for k, v in MarketPredictionEngine.REGIME_MAP.items()},
    'trained_on':     str(datetime.today().date()),
    'train_samples':  int(len(X_train_s)),
    'test_samples':   int(len(X_test_s)),
    'direction_accuracy': float(round(accuracy_score(y_dir_test, dir_preds), 4)),
    'direction_auc':      float(round(roc_auc_score(y_dir_test, dir_proba), 4)),
    'sentiment_mae':      float(round(mean_absolute_error(y_sent_test, sent_preds), 4)),
    'regime_accuracy':    float(round(accuracy_score(y_reg_test, reg_preds), 4)),
    'model_version': '1.0.0',
}
with open(f'{OUTPUT_DIR}/metadata.json', 'w') as f:
    json.dump(metadata, f, indent=2)

print("✅ Cell 8 complete — All artifacts saved:")
for fname in os.listdir(OUTPUT_DIR):
    size = os.path.getsize(f'{OUTPUT_DIR}/{fname}')
    print(f"  📦 {fname} ({size/1024:.1f} KB)")

print("\n📋 MODEL PERFORMANCE SUMMARY")
print("=" * 45)
print(f"  Direction accuracy : {metadata['direction_accuracy']:.2%}")
print(f"  Direction ROC-AUC  : {metadata['direction_auc']:.4f}")
print(f"  Sentiment MAE      : {metadata['sentiment_mae']:.4f}")
print(f"  Regime accuracy    : {metadata['regime_accuracy']:.2%}")
print("\n📁 Copy ./model_output/ to backend/ml_models/ to use in simulation")


# ══════════════════════════════════════════════════════════════
# KAGGLE CELL 9 — Validate Model on Held-Out Period
# ══════════════════════════════════════════════════════════════

print("=" * 60)
print("WALK-FORWARD VALIDATION across all 5 time-series splits")
print("=" * 60)

fold_metrics = []
for fold, (tr_idx, te_idx) in enumerate(tss.split(X)):
    Xtr = scaler.transform(imputer.transform(X[tr_idx]))
    Xte = scaler.transform(imputer.transform(X[te_idx]))
    ytr, yte = y_direction[tr_idx], y_direction[te_idx]

    m = RandomForestClassifier(n_estimators=100, max_depth=6, random_state=42, n_jobs=-1)
    m.fit(Xtr, ytr)
    preds = m.predict(Xte)
    proba = m.predict_proba(Xte)[:, 1]

    acc = accuracy_score(yte, preds)
    auc = roc_auc_score(yte, proba) if len(np.unique(yte)) > 1 else 0.5
    fold_metrics.append({'fold': fold + 1, 'acc': acc, 'auc': auc, 'n_test': len(te_idx)})
    print(f"  Fold {fold+1}: Acc={acc:.3f}  AUC={auc:.3f}  (n={len(te_idx)})")

accs = [m['acc'] for m in fold_metrics]
aucs = [m['auc'] for m in fold_metrics]
print(f"\n  Mean Accuracy : {np.mean(accs):.4f} ± {np.std(accs):.4f}")
print(f"  Mean ROC-AUC  : {np.mean(aucs):.4f} ± {np.std(aucs):.4f}")
print("\n✅ Cell 9 complete — Walk-forward validation done")


# ══════════════════════════════════════════════════════════════
# KAGGLE CELL 10 — Behavioral Finance Scoring Module
# ══════════════════════════════════════════════════════════════

class BehavioralScorer:
    """
    Analyzes investor behavior patterns from simulation history
    and produces a comprehensive behavioral finance score.
    """

    PERSONALITY_THRESHOLDS = {
        'panic_sell_heavy':  3,
        'fomo_buy_heavy':    3,
        'leverage_heavy':    3,
        'ethical_violator':  2,
    }

    def score_behavior(self, behavior_log: list) -> dict:
        """
        behavior_log: list of dicts with keys:
          quarter, action, asset_type, amount,
          market_sentiment, is_ethical, portfolio_value
        """
        if not behavior_log:
            return self._empty_score()

        n = len(behavior_log)
        panic_sells  = 0
        fomo_buys    = 0
        leverage_cnt = 0
        ethical_viol = 0
        crash_sells  = 0
        crash_holds  = 0
        diversification_scores = []

        for entry in behavior_log:
            action    = entry.get('action', 'hold')
            sentiment = entry.get('market_sentiment', 'neutral')
            ethical   = entry.get('is_ethical', True)
            is_crash  = sentiment in ('crash', 'bear')

            if action == 'sell' and is_crash:
                panic_sells += 1
                if is_crash:
                    crash_sells += 1
            elif action == 'hold' and is_crash:
                crash_holds += 1
            if action == 'buy' and sentiment in ('boom', 'bull'):
                fomo_buys += 1
            if action == 'take_loan':
                leverage_cnt += 1
            if not ethical:
                ethical_viol += 1

        crash_total = crash_sells + crash_holds
        crash_resilience = crash_holds / max(crash_total, 1)

        # Risk concentration (simplified heuristic)
        buy_actions = [e for e in behavior_log if e.get('action') == 'buy']
        stock_buys  = sum(1 for e in buy_actions if e.get('asset_type') == 'stocks')
        concentration = stock_buys / max(len(buy_actions), 1)

        # Composite scores (0-100)
        discipline_score = max(0, 100 - panic_sells * 15 - fomo_buys * 10)
        resilience_score = round(crash_resilience * 100, 1)
        diversif_score   = round((1 - concentration) * 100, 1)
        ethical_score    = max(0, 100 - ethical_viol * 20)
        leverage_score   = max(0, 100 - leverage_cnt * 12)

        overall = (
            discipline_score * 0.30 +
            resilience_score * 0.25 +
            diversif_score   * 0.20 +
            ethical_score    * 0.15 +
            leverage_score   * 0.10
        )

        # Personality
        personality = self._classify(panic_sells, fomo_buys, leverage_cnt,
                                     ethical_viol, crash_resilience)

        return {
            'overall_score':    round(overall, 1),
            'discipline_score': round(discipline_score, 1),
            'resilience_score': resilience_score,
            'diversif_score':   diversif_score,
            'ethical_score':    round(ethical_score, 1),
            'leverage_score':   round(leverage_score, 1),
            'panic_sells':      panic_sells,
            'fomo_buys':        fomo_buys,
            'leverage_count':   leverage_cnt,
            'ethical_violations': ethical_viol,
            'crash_resilience': round(crash_resilience, 3),
            'personality':      personality,
            'transactions_analyzed': n,
        }

    def _classify(self, panic, fomo, lev, ethical_v, resilience):
        if resilience > 0.8 and panic <= 1 and lev <= 1:
            return 'Warren Buffett Disciple'
        if panic > 3 and fomo > 3:
            return 'Emotional Whiplash Trader'
        if panic > 2 and fomo <= 1:
            return 'Nervous Saver'
        if lev > 3 or ethical_v > 1:
            return 'Reckless Risk-Taker'
        if ethical_v > 2:
            return 'Shadow Operator'
        return 'Balanced Strategist'

    def _empty_score(self):
        return {k: 0 for k in ['overall_score','discipline_score','resilience_score',
                                'diversif_score','ethical_score','leverage_score',
                                'panic_sells','fomo_buys','leverage_count',
                                'ethical_violations','crash_resilience','transactions_analyzed']}


scorer = BehavioralScorer()

# Demo
sample_log = [
    {'quarter': 1, 'action': 'buy',  'asset_type': 'stocks', 'market_sentiment': 'bull',  'is_ethical': True},
    {'quarter': 2, 'action': 'sell', 'asset_type': 'stocks', 'market_sentiment': 'crash', 'is_ethical': True},
    {'quarter': 3, 'action': 'hold', 'asset_type': 'stocks', 'market_sentiment': 'crash', 'is_ethical': False},
    {'quarter': 4, 'action': 'buy',  'asset_type': 'gold',   'market_sentiment': 'neutral','is_ethical': True},
    {'quarter': 5, 'action': 'take_loan','asset_type':'stocks','market_sentiment':'bear',  'is_ethical': True},
]
result = scorer.score_behavior(sample_log)
print("\n🧠 Behavioral Scorer Demo:")
for k, v in result.items():
    print(f"  {k}: {v}")

joblib.dump(scorer, f'{OUTPUT_DIR}/behavioral_scorer.pkl', compress=3)
print(f"\n✅ Cell 10 complete — BehavioralScorer saved")
print("\n" + "=" * 60)
print("🎉 FINANCE BANDERSNATCH ML TRAINING COMPLETE")
print("=" * 60)
print(f"All artifacts in: {OUTPUT_DIR}/")
print("Next step: Copy model_output/ to backend/ml_models/")
