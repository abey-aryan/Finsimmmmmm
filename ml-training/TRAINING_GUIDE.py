"""
Finance Bandersnatch - ML Model Training Guide
Comprehensive guide for training dynamic models using Kaggle datasets
"""

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# OVERVIEW
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

"""
Finance Bandersnatch uses three dynamic ML models to generate realistic gameplay:

1. LIFE EVENTS MODEL (train_life_events.py)
   - Generates realistic life events (marriage, job loss, inheritance, etc.)
   - Predicts events based on player's age, wealth, employment, market conditions
   - Makes gameplay feel alive with unexpected opportunities and challenges

2. FRAUD DETECTION MODEL (train_fraud_models.py)
   - Generates fraud opportunities that scale with player wealth/risk
   - Predicts detection probability (law enforcement watching closely?)
   - Calculates realistic penalties based on fraud severity
   - Teaches players about financial crime consequences

3. SCAMS & GREY ZONES MODEL (train_scams_models.py)
   - Educational: Generates realistic scams players might encounter IRL
   - Teaches identification and avoidance of social engineering
   - Predicts temptation level, financial loss, and educational value
   - Covers phishing, crypto scams, ponzi schemes, fake advisors, etc.
"""

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# PART 1: SETUP & DEPENDENCIES
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

"""
STEP 1: Install Required Libraries
─────────────────────────────────────

pip install pandas numpy scikit-learn matplotlib seaborn joblib

Required packages:
  - pandas: Data manipulation and CSV loading
  - numpy: Numerical computing
  - scikit-learn: ML algorithms (RandomForest, scaling, metrics)
  - matplotlib: Data visualization
  - seaborn: Statistical data visualization
  - joblib: Model serialization (optional, pickle is used instead)

Python version: 3.8+ recommended
"""

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# PART 2: KAGGLE DATASETS
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

"""
RECOMMENDED KAGGLE DATASETS
═════════════════════════════════════════════════════════════════════

1. FOR LIFE EVENTS MODEL
   ──────────────────────
   
   Primary Options:
   • "Life Expectancy WHO Dataset" (kaggle.com/datasets/kumarajarshi/life-expectancy-who)
   • "World Bank Open Data - Income & Health"
   • "Demographic & Health Survey Data"
   
   Alternative (Create synthetic):
   • Use demographics data + career progression patterns
   • Mix income levels with major life event probabilities
   • Include age-based life stage progressions
   
   What to look for:
   - Age, income, wealth/savings, employment status
   - Family size, education level, health indicators
   - Major life events (marriage, children, relocations, career changes)
   - Employment history and transitions


2. FOR FRAUD DETECTION MODEL
   ──────────────────────────
   
   Primary Options:
   • "Credit Card Fraud Detection" (kaggle.com/datasets/mlg-ulb/creditcardfraud)
   • "IEEE-CIS Fraud Detection" (kaggle.com/datasets/c1w9c3v7/ieee-cis-fraud-detection)
   • "Financial Fraud Detection Dataset"
   
   What to look for:
   - Transaction amounts and patterns
   - Risk indicators (velocity, location, device changes)
   - Fraud type classification
   - Detection outcomes and penalties
   - Recidivism rates (repeat offender patterns)
   
   Data preprocessing needed:
   - Convert to quarterly or annual events instead of individual transactions
   - Aggregate by person/entity for player-level fraud opportunities
   - Calculate conviction risk from historical fraud patterns


3. FOR SCAMS & GREY ZONES MODEL
   ──────────────────────────────
   
   Primary Options:
   • "Fraud Detection & Analysis Dataset"
   • "Customer Fraud Detection"
   • "Online Fraud Detection Dataset"
   • "Phishing Websites Dataset"
   
   Alternative (Research-based):
   • FTC Consumer Sentinel data (free public)
   • BBB Scam Tracker (crowdsourced)
   • Academic fraud datasets from security papers
   
   What to look for:
   - Scam types and categories
   - Victim demographics and vulnerability factors
   - Financial losses per scam
   - Victim recovery stories (educational value)
   - Temporal patterns (seasonal scams)
   
   Creating synthetic data:
   - Use real scam databases mapped to player demographics
   - Generate vulnerability profiles (age, literacy, FOMO tendency)
   - Vary temptation based on recent wins/losses (overconfidence effect)
"""

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# PART 3: DOWNLOADING DATASETS FROM KAGGLE
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

"""
OPTION A: Using Kaggle CLI (Recommended)
────────────────────────────────────────

1. Install Kaggle CLI:
   pip install kaggle

2. Get your API credentials:
   - Go to kaggle.com/account
   - Scroll down, click "Create New API Token"
   - This downloads kaggle.json
   - Place it in ~/.kaggle/kaggle.json
   - On Windows: C:\\Users\\YOUR_USERNAME\\.kaggle\\kaggle.json

3. Download datasets:
   kaggle datasets download -d kumarajarshi/life-expectancy-who
   kaggle datasets download -d mlg-ulb/creditcardfraud
   
   For competitions:
   kaggle competitions download -c ieee-fraud-detection


OPTION B: Manual Download from Kaggle.com
─────────────────────────────────────────

1. Visit dataset URL
2. Click "Download" button
3. Extract CSV files to ml-training/data/ folder
4. Pass path to training script


OPTION C: Create Synthetic Data
───────────────────────────────

If you can't access real datasets, create synthetic ones:
  - Use Python to generate realistic distributions
  - Base parameters on real-world statistics
  - Include realistic correlations (age → health, income → wealth)
  - See 'create_synthetic_datasets.py' for examples
"""

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# PART 4: PREPARING YOUR DATA
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

"""
IMPORTANT: Column Names Matter
═══════════════════════════════

The training scripts automatically detect target columns by looking for
keywords in column names. Make sure your CSV has these columns:


FOR LIFE EVENTS (train_life_events.py):
────────────────────────────────────────
✓ Required input features:
  - age
  - income
  - wealth (or savings, net_worth)
  - debt
  - employment_years (or years_employed)
  - market_volatility
  - risk_tolerance
  - family_size
  - education_level

✓ Target (must exist):
  - event (or event_type, life_event) - values like "marriage", "job_loss", etc.


FOR FRAUD DETECTION (train_fraud_models.py):
─────────────────────────────────────────────
✓ Required input features:
  - wealth
  - income
  - debt_ratio
  - conviction_risk (0-1)
  - reputation (0-100)
  - market_volatility
  - experience (years)
  - risk_tolerance
  - recent_violations (count)

✓ Targets (must exist):
  - fraud_type (or fraud, fraud_category)
  - detection_probability (0-1, or detection_rate)
  - estimated_penalty (in USD, or penalty)


FOR SCAMS DETECTION (train_scams_models.py):
──────────────────────────────────────────────
✓ Required input features:
  - wealth
  - income
  - financial_literacy (1-10 scale)
  - age
  - experience_years
  - prior_losses (in USD)
  - market_conditions (1-10 scale)
  - fomo_index (1-10 scale, fear of missing out)
  - social_media_exposure (1-10 scale)
  - recent_wins (count)

✓ Targets (must exist):
  - scam_type (like "phishing", "crypto_rug_pull", etc.)
  - financial_loss (in USD)
  - temptation_level (0-100 scale)
  - education_value (points/score)


DATA CLEANING TIPS:
───────────────────

1. Remove rows where target is missing
2. Fill numeric NaN values with median
3. Drop duplicate rows
4. Check for outliers (extreme wealth values should still be valid)
5. Ensure all values are in expected ranges:
   - Probabilities: 0-1
   - Percentages: 0-100
   - Ages: 18-100
   - Financial amounts: non-negative
"""

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# PART 5: RUNNING THE TRAINING SCRIPTS
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

"""
BASIC USAGE
═══════════════════════════════════════════════════════════════════

1. TRAIN LIFE EVENTS MODEL
   ──────────────────────────
   
   python train_life_events.py --dataset path/to/life_events.csv
   
   Example:
   python train_life_events.py --dataset data/life_expectancy.csv
   python train_life_events.py --dataset data/life.csv --model-output backend/ml_models


2. TRAIN FRAUD DETECTION MODEL
   ─────────────────────────────
   
   python train_fraud_models.py --dataset path/to/fraud_data.csv
   
   Example:
   python train_fraud_models.py --dataset data/creditcard_fraud.csv
   python train_fraud_models.py --dataset data/fraud.csv --model-output backend/ml_models


3. TRAIN SCAMS DETECTION MODEL
   ────────────────────────────
   
   python train_scams_models.py --dataset path/to/scams_data.csv
   
   Example:
   python train_scams_models.py --dataset data/scams_dataset.csv
   python train_scams_models.py --dataset data/scams.csv --model-output backend/ml_models


ADVANCED OPTIONS
═════════════════

--model-output: Specify where to save models (default: backend/ml_models)
  python train_life_events.py --dataset data.csv --model-output /custom/path/

Multiple datasets (run separately):
  python train_life_events.py --dataset data/life.csv
  python train_fraud_models.py --dataset data/fraud.csv
  python train_scams_models.py --dataset data/scams.csv


BATCH TRAINING (All at once)
──────────────────────────────

Create a batch_train.py script:

#!/usr/bin/env python3
import subprocess
import os

datasets = {
    'life': 'data/life_events.csv',
    'fraud': 'data/fraud.csv',
    'scams': 'data/scams.csv'
}

for model_type, dataset_path in datasets.items():
    if model_type == 'life':
        cmd = ['python', 'train_life_events.py', '--dataset', dataset_path]
    elif model_type == 'fraud':
        cmd = ['python', 'train_fraud_models.py', '--dataset', dataset_path]
    else:
        cmd = ['python', 'train_scams_models.py', '--dataset', dataset_path]
    
    print(f"\\n{'='*60}")
    print(f"Training {model_type} model...")
    print(f"{'='*60}")
    subprocess.run(cmd)

print("\\n✨ All models trained successfully!")
"""

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# PART 6: OUTPUT & MODEL FILES
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

"""
GENERATED MODEL FILES
═════════════════════════════════════════════════════════════════════

After training, models are saved to backend/ml_models/:


LIFE EVENTS MODEL
──────────────────
✓ life_events_model.pkl         - Primary model (Gradient Boosting)
✓ life_events_rf_backup.pkl     - Backup (Random Forest)
✓ life_events_scaler.pkl        - Feature scaler (for new predictions)
✓ life_events_encoder.pkl       - Event type encoder
✓ life_events_metadata.json     - Model performance, features, importance


FRAUD DETECTION MODELS
──────────────────────
✓ fraud_classifier.pkl          - Fraud type classifier
✓ detection_regressor.pkl       - Detection probability predictor
✓ penalty_regressor.pkl         - Penalty amount predictor
✓ fraud_scaler.pkl              - Feature scaler
✓ fraud_encoder.pkl             - Fraud type encoder
✓ fraud_metadata.json           - Accuracy, metrics, feature importance


SCAMS DETECTION MODELS
──────────────────────
✓ scam_classifier.pkl           - Scam type classifier
✓ loss_regressor.pkl            - Financial loss predictor
✓ temptation_regressor.pkl      - Temptation level predictor
✓ education_regressor.pkl       - Education value predictor
✓ scams_scaler.pkl              - Feature scaler
✓ scam_encoder.pkl              - Scam type encoder
✓ scams_metadata.json           - Accuracy, metrics, features


LOADING MODELS FOR INFERENCE
──────────────────────────────

In your game engine (backend/ml_loader.py):

    import pickle

    # Load models
    life_model = pickle.load(open('backend/ml_models/life_events_model.pkl', 'rb'))
    fraud_classifier = pickle.load(open('backend/ml_models/fraud_classifier.pkl', 'rb'))
    scam_classifier = pickle.load(open('backend/ml_models/scam_classifier.pkl', 'rb'))
    
    # Load preprocessing objects
    life_scaler = pickle.load(open('backend/ml_models/life_events_scaler.pkl', 'rb'))
    life_encoder = pickle.load(open('backend/ml_models/life_events_encoder.pkl', 'rb'))
    
    # Make predictions
    features_scaled = life_scaler.transform(player_features)
    event_prediction = life_model.predict(features_scaled)[0]
    event_name = life_encoder.inverse_transform([event_prediction])[0]
"""

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# PART 7: TROUBLESHOOTING
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

"""
COMMON ISSUES & FIXES
══════════════════════════════════════════════════════════════════

Problem: "No 'event' column found in dataset"
─────────────────────────────────────────────
Cause: Target column name doesn't contain 'event' keyword
Fix: Rename your target column to contain 'event':
  - life_event → event
  - event_type → event
  - Create new column: df['event'] = df['your_column_name']


Problem: "Missing features: [...]"
─────────────────────────────────
Cause: Your CSV doesn't have all required feature columns
Fix: Either:
  1. Add the missing features to your dataset
  2. The script will work with available features (less accurate)


Problem: "FileNotFoundError: Dataset not found"
───────────────────────────────────────────────
Cause: Wrong path to CSV file
Fix: Check:
  1. Is the path correct? (use absolute path if unsure)
  2. Does the file exist? (python: os.path.exists('path/to/file.csv'))
  3. Is it a CSV file? (should end with .csv)


Problem: "ValueError: input contains NaN"
──────────────────────────────────────────
Cause: Dataset has missing values
Fix: Clean your data:
  df = df.dropna(subset=['target_column'])  # Remove missing targets
  df.fillna(df.median(numeric_only=True), inplace=True)  # Fill numeric columns


Problem: Low model accuracy
───────────────────────────
Cause: Insufficient or low-quality training data
Fix:
  1. Use more data (minimum 500 samples recommended)
  2. Ensure features are meaningful and correlated with target
  3. Check for data quality issues (outliers, wrong types)
  4. Adjust hyperparameters in code (e.g., max_depth, n_estimators)


Problem: ImportError (sklearn, pandas, etc.)
─────────────────────────────────────────────
Cause: Dependencies not installed
Fix: pip install pandas numpy scikit-learn
"""

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# PART 8: CUSTOMIZATION & ADVANCED
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

"""
MODIFYING HYPERPARAMETERS
═════════════════════════════════════════════════════════════════════

Edit the HYPERPARAMS dictionary in each training script:

For RandomForest:
  'n_estimators': 100      → Increase for more accurate, slower
  'max_depth': 15          → Increase for more complex patterns
  'min_samples_split': 10  → Decrease for smaller groups, prevent overfitting

For GradientBoosting:
  'learning_rate': 0.1     → Lower = more conservative, fewer false positives
  'n_estimators': 100      → More trees = more accuracy
  'max_depth': 7           → Lower depth for simpler decisions


ADDING NEW FEATURES
─────────────────────

1. Add column to CSV dataset
2. Add to REQUIRED_FEATURES list in code
3. Script automatically includes available features
4. Model retrains with new information


USING A/B TESTING
──────────────────

Train multiple models with different hyperparameters:

  model_v1 = train_life_events.py --dataset data.csv
  model_v2 = train_life_events.py --dataset data.csv
  
Edit HYPERPARAMS between runs, then compare metadata files:
  - Check accuracy and metrics in metadata.json
  - Compare feature importance rankings
  - Choose best performing version for production


ENSEMBLE MODELS
────────────────

Combine predictions from multiple models for better results:
  - Average predictions from Random Forest and Gradient Boosting
  - Weight predictions by model accuracy
  - Implement in ml_loader.py during inference
"""

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# PART 9: BEST PRACTICES
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

"""
DO's AND DON'Ts FOR BETTER RESULTS
═════════════════════════════════════════════════════════════════════

DO:
✓ Use balanced datasets (similar number of examples per class)
✓ Clean data thoroughly (remove outliers, fix NaN)
✓ Use meaningful feature names (model is easier to debug)
✓ Keep 80/20 train/test split (script does this automatically)
✓ Retrain periodically with new data
✓ Monitor model performance in production

DON'T:
✗ Train on too little data (< 100 samples per class)
✗ Use highly correlated features (redundant information)
✗ Over-tune hyperparameters on test set (causes overfitting)
✗ Ignore missing values (impacts model quality)
✗ Include personally identifiable information (privacy concern)
✗ Assume perfect predictions (ML models make mistakes)


PRODUCTION CHECKLIST
─────────────────────

Before deploying models:
  □ Test on new, unseen data (not training set)
  □ Monitor accuracy metrics (precision, recall, F1)
  □ Check feature importance makes business sense
  □ Version control models and training code
  □ Document data sources and preprocessing steps
  □ Set up monitoring for model drift (accuracy drops over time)
  □ Have rollback plan if model performs poorly
  □ Log all predictions for future analysis
"""

print("\n" + "="*70)
print("📚 ML MODEL TRAINING GUIDE - Complete")
print("="*70)
print("\nFor more information, see docstrings in training scripts:")
print("  - train_life_events.py")
print("  - train_fraud_models.py")
print("  - train_scams_models.py")
print("="*70)
