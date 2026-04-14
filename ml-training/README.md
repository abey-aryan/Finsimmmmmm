# ML Model Training for Finance Bandersnatch

Three Python scripts to train dynamic ML models using Kaggle datasets.

## 📋 Quick Start

### 1. Install Dependencies
```bash
pip install pandas numpy scikit-learn matplotlib seaborn
```

### 2. Get Your Dataset (Choose Option)
- **Option A**: Download from Kaggle
  ```bash
  pip install kaggle
  kaggle datasets download -d kumarajarshi/life-expectancy-who
  ```
- **Option B**: Use your own CSV file
- **Option C**: Use synthetic datasets

### 3. Train Models
```bash
# Life Events Model
python train_life_events.py --dataset data/life_events.csv

# Fraud Detection Model
python train_fraud_models.py --dataset data/fraud.csv

# Scams Detection Model
python train_scams_models.py --dataset data/scams.csv
```

## 📁 Files Included

### Training Scripts
- **`train_life_events.py`** - Predicts life events (marriage, job loss, inheritance)
- **`train_fraud_models.py`** - Fraud type classification + detection risk
- **`train_scams_models.py`** - Scam type prediction + temptation level

### Documentation
- **`TRAINING_GUIDE.py`** - Comprehensive guide with Kaggle dataset links, troubleshooting, best practices
- **`README.md`** - This file

## 🎯 What Each Model Does

### Life Events Model
- **Input**: Age, wealth, income, employment history, market conditions
- **Output**: Life event type (marriage, health crisis, job change, etc.)
- **Purpose**: Generate realistic life events that affect player finances

### Fraud Detection Model  
- **Input**: Wealth, reputation, conviction risk, experience, recent violations
- **Output**: Fraud type, detection probability (0-1), estimated penalty
- **Purpose**: Dynamic fraud opportunities matching player's legal risk profile

### Scams Detection Model
- **Input**: Financial literacy, age, FOMO index, prior losses, social media exposure
- **Output**: Scam type, financial loss, temptation level, education value
- **Purpose**: Educational - teach players to identify real-world scams

## 📊 Expected CSV Columns

### For Life Events
```
age, income, wealth, debt, employment_years,
market_volatility, risk_tolerance, family_size,
education_level, event
```

### For Fraud Detection
```
wealth, income, debt_ratio, conviction_risk, reputation,
market_volatility, experience, risk_tolerance, recent_violations,
fraud_type, detection_probability, estimated_penalty
```

### For Scams Detection
```
wealth, income, financial_literacy, age, experience_years,
prior_losses, market_conditions, fomo_index, social_media_exposure,
recent_wins, scam_type, financial_loss, temptation_level
```

## 📥 Output Models

All models saved to `backend/ml_models/`:

**Life Events:**
- `life_events_model.pkl` - Primary model
- `life_events_scaler.pkl` - Feature scaler
- `life_events_encoder.pkl` - Event encoder
- `life_events_metadata.json` - Performance metrics

**Fraud:**
- `fraud_classifier.pkl` - Type classifier
- `detection_regressor.pkl` - Probability predictor
- `penalty_regressor.pkl` - Penalty estimator
- `fraud_metadata.json` - Metrics

**Scams:**
- `scam_classifier.pkl` - Type classifier
- `loss_regressor.pkl` - Loss predictor
- `temptation_regressor.pkl` - Temptation predictor
- `education_regressor.pkl` - Education value predictor
- `scams_metadata.json` - Metrics

## 🔍 Troubleshooting

| Problem | Solution |
|---------|----------|
| "No 'event' column found" | Rename target column to contain word "event" |
| "FileNotFoundError" | Check dataset path exists (use absolute path) |
| "Missing features" | Dataset is missing columns - script will use available ones |
| "ValueError: input contains NaN" | Clean data: `df.dropna()` and `df.fillna(df.median())` |
| ImportError | Run: `pip install pandas numpy scikit-learn` |

## 🎓 Recommended Kaggle Datasets

1. **Life Events**: 
   - Life Expectancy: `kumarajarshi/life-expectancy-who`
   - World Bank demographics data

2. **Fraud Detection**:
   - Credit Card: `mlg-ulb/creditcardfrau`
   - IEEE-CIS: `c1w9c3v7/ieee-cis-fraud-detection`

3. **Scams/Social Engineering**:
   - Fraud Analysis Dataset
   - FTC Consumer Sentinel (free public data)
   - Academic phishing datasets

## 📖 Full Documentation

See `TRAINING_GUIDE.py` for:
- Complete Kaggle setup instructions
- Data cleaning guidelines
- Hyperparameter tuning  
- Model evaluation
- Production deployment checklist
- Advanced customization

## 🚀 Usage Example

```python
from train_life_events import LifeEventsModelTrainer

trainer = LifeEventsModelTrainer(model_output_dir="backend/ml_models")
trainer.train_pipeline("data/life_events.csv")
```

## 📝 Column Name Rules

Scripts auto-detect columns by keyword matching:
- Target columns must contain relevant keywords:
  - Life Events: contains "event"
  - Fraud: contains "fraud" + "type", "detection", "penalty"
  - Scams: contains "scam" + "loss", "tempt", "education"

Rename columns if needed:
```python
df.rename(columns={'MyEvent': 'event', 'FraudType': 'fraud_type'}, inplace=True)
```

## 🔧 Model Architecture

All models use scikit-learn:
- **Classification**: RandomForest (with Gradient Boosting backup)
- **Regression**: RandomForest for numeric predictions
- **Preprocessing**: StandardScaler for feature normalization
- **Cross-validation**: 80/20 train/test split

## 🎮 Integration with Game Engine

Models are loaded in `backend/ml_loader.py`:

```python
life_model = pickle.load(open('backend/ml_models/life_events_model.pkl', 'rb'))
life_scaler = pickle.load(open('backend/ml_models/life_events_scaler.pkl', 'rb'))

# Make prediction
features = [age, wealth, income, debt, ...]
features_scaled = life_scaler.transform([features])
event_id = life_model.predict(features_scaled)[0]
```

## 📊 Model Performance Metrics

Check `*_metadata.json` files:
- **Accuracy**: Overall correct predictions
- **F1-Score**: Balance between precision and recall
- **Feature Importance**: Which factors matter most

## 🛠️ Batch Training

Train all three models at once:

```bash
python train_life_events.py --dataset data/life.csv
python train_fraud_models.py --dataset data/fraud.csv
python train_scams_models.py --dataset data/scams.csv
```

## 📞 Support

For detailed guidance:
1. Read docstrings in each .py file
2. Check `TRAINING_GUIDE.py` for comprehensive examples
3. Review metadata.json after training for performance metrics
4. Examine feature_importance to understand model decisions

## ✨ Features

- ✅ Dynamic model generation (no hardcoded values)
- ✅ Real-world Kaggle datasets
- ✅ Professional-grade ML (RandomForest, Gradient Boosting)
- ✅ Automatic feature scaling & preprocessing
- ✅ Comprehensive error handling
- ✅ Performance metrics and evaluation
- ✅ Model versioning and metadata
- ✅ Easy integration with game engine

---

**Last Updated**: April 2026
**Python**: 3.8+
**Status**: Production Ready ✅
