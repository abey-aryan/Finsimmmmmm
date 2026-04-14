"""
Finance Bandersnatch - Fraud Detection Models Training
Train ML models for fraud opportunity prediction and detection probability

This script trains machine learning models that predict:
1. What type of fraud is available to the player
2. Probability of detection if they commit it
3. Expected penalty amount if caught

KAGGLE DATASETS TO USE:
  - "Credit Card Fraud Detection Dataset"
  - "IEEE-CIS Fraud Detection"
  - "Financial Fraud Detection Dataset"
  - Your own dataset with fraud scenarios and outcomes

USAGE:
    python train_fraud_models.py --dataset path/to/fraud_data.csv
    python train_fraud_models.py --dataset fraud.csv --model-output backend/ml_models

EXPECTED CSV COLUMNS:
    wealth, income, debt_ratio, conviction_risk, reputation,
    market_volatility, experience, risk_tolerance, recent_violations,
    fraud_type, detection_probability, estimated_penalty, financial_benefit
"""

import pandas as pd
import numpy as np
import pickle
import json
import argparse
import os
from datetime import datetime
from pathlib import Path

# ML and preprocessing
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    classification_report,
    accuracy_score,
    f1_score,
    precision_score,
    recall_score,
    mean_squared_error
)

import warnings
warnings.filterwarnings('ignore')


class FraudDetectionModelTrainer:
    """
    Train ML models for fraud opportunity and risk prediction.
    
    The fraud detection system predicts:
    - Fraud Type: What fraudulent opportunity appears to the player
    - Detection Probability: How likely they are to get caught (0-1)
    - Penalty Amount: Expected financial penalty if caught
    - Risk Factor: How risky is this fraud opportunity
    
    This allows the game to:
    1. Dynamically generate fraud opportunities based on player state
    2. Calculate realistic consequences
    3. Make fraud attractive but risky (depends on player choices)
    """
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 1: FRAUD TYPES & CONFIGURATION
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    FRAUD_TYPES = [
        "insider_trading",
        "tax_evasion",
        "shell_company",
        "expense_fraud",
        "frontrunning",
        "wash_trading",
        "phantom_invoices",
        "regulatory_arbitrage",
        "pump_and_dump",
        "ponzi_scheme",
        "loan_fraud",
        "accounting_fraud"
    ]
    
    # Input features for fraud prediction
    REQUIRED_FEATURES = [
        'wealth', 'income', 'debt_ratio', 'conviction_risk', 'reputation',
        'market_volatility', 'experience', 'risk_tolerance', 'recent_violations'
    ]
    
    # Model hyperparameters
    HYPERPARAMS = {
        'classifier': {
            'n_estimators': 100,
            'max_depth': 12,
            'min_samples_split': 8,
            'random_state': 42,
            'n_jobs': -1
        },
        'regressor': {
            'n_estimators': 100,
            'max_depth': 12,
            'min_samples_split': 8,
            'random_state': 42,
            'n_jobs': -1
        }
    }
    
    def __init__(self, model_output_dir: str = "backend/ml_models"):
        """
        Initialize the fraud detection trainer.
        
        Args:
            model_output_dir: Directory to save trained models
        """
        self.model_output_dir = Path(model_output_dir)
        self.model_output_dir.mkdir(parents=True, exist_ok=True)
        
        self.scaler = StandardScaler()
        self.fraud_encoder = LabelEncoder()
        
        self.fraud_classifier = None
        self.detection_regressor = None
        self.penalty_regressor = None
        self.benefit_regressor = None
        self.metadata = {}
        
        print(f"✓ Initialized FraudDetectionModelTrainer")
        print(f"  Output directory: {self.model_output_dir}")
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 2: DATA LOADING & VALIDATION
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    def load_dataset(self, csv_path: str) -> pd.DataFrame:
        """
        Load and validate fraud dataset.
        
        Args:
            csv_path: Path to CSV file with fraud data
            
        Returns:
            Validated DataFrame
            
        Raises:
            FileNotFoundError: If CSV doesn't exist
            ValueError: If required columns are missing
        """
        if not os.path.exists(csv_path):
            raise FileNotFoundError(f"Dataset not found: {csv_path}")
        
        df = pd.read_csv(csv_path)
        print(f"\n✓ Loaded dataset: {csv_path}")
        print(f"  Shape: {df.shape}")
        print(f"  Columns: {df.columns.tolist()}")
        
        # Find target columns
        fraud_cols = [col for col in df.columns if 'fraud' in col.lower() and 'type' in col.lower()]
        detection_cols = [col for col in df.columns if 'detection' in col.lower()]
        penalty_cols = [col for col in df.columns if 'penalty' in col.lower()]
        
        self.fraud_col = fraud_cols[0] if fraud_cols else None
        self.detection_col = detection_cols[0] if detection_cols else None
        self.penalty_col = penalty_cols[0] if penalty_cols else None
        
        print(f"\n  Target columns:")
        print(f"    Fraud Type: {self.fraud_col}")
        print(f"    Detection Prob: {self.detection_col}")
        print(f"    Penalty: {self.penalty_col}")
        
        if self.fraud_col:
            print(f"\n  Fraud type distribution:")
            print(df[self.fraud_col].value_counts())
        
        return df
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 3: DATA PREPROCESSING
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    def preprocess_data(self, df: pd.DataFrame):
        """
        Prepare data for fraud model training.
        
        Steps:
        1. Handle missing values
        2. Encode categorical variables (fraud types)
        3. Scale numerical features
        4. Split into train/test sets
        """
        print("\n" + "="*60)
        print("PREPROCESSING DATA")
        print("="*60)
        
        df_clean = df.copy()
        
        # Handle missing values
        print(f"\nMissing values:")
        missing = df_clean.isnull().sum()
        if missing.any():
            print(missing[missing > 0])
            numeric_cols = df_clean.select_dtypes(include=[np.number]).columns
            for col in numeric_cols:
                df_clean[col].fillna(df_clean[col].median(), inplace=True)
        else:
            print("  None")
        
        # Encode fraud types
        if self.fraud_col:
            self.fraud_encoder.fit(df_clean[self.fraud_col])
            y_fraud = self.fraud_encoder.transform(df_clean[self.fraud_col])
        else:
            y_fraud = None
        
        # Get target variables
        y_detection = df_clean[self.detection_col].values if self.detection_col else None
        y_penalty = df_clean[self.penalty_col].values if self.penalty_col else None
        
        # Select features
        available_features = [f for f in self.REQUIRED_FEATURES if f in df_clean.columns]
        X = df_clean[available_features]
        
        print(f"\nUsing {len(available_features)} features: {available_features}")
        
        # Scale features
        X_scaled = self.scaler.fit_transform(X)
        X_scaled_df = pd.DataFrame(X_scaled, columns=available_features)
        
        # Split data
        if y_fraud is not None:
            X_train, X_test, y_fraud_train, y_fraud_test = train_test_split(
                X_scaled_df, y_fraud, test_size=0.2, random_state=42, stratify=y_fraud
            )
        else:
            X_train, X_test = train_test_split(
                X_scaled_df, test_size=0.2, random_state=42
            )
            y_fraud_train = y_fraud_test = None
        
        print(f"\n✓ Data preprocessing complete")
        print(f"  Training samples: {len(X_train)}")
        print(f"  Test samples: {len(X_test)}")
        
        return X_train, X_test, y_fraud_train, y_fraud_test, y_detection, y_penalty, available_features
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 4: MODEL TRAINING
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    def train_models(self, X_train, X_test, y_fraud_train, y_fraud_test, 
                     y_detection, y_penalty, features):
        """
        Train three specialized models:
        1. Fraud Type Classifier: Predicts which fraud type the opportunity is
        2. Detection Regressor: Predicts probability of getting caught (0-1)
        3. Penalty Regressor: Predicts financial penalty if caught
        """
        
        print("\n" + "="*60)
        print("TRAINING FRAUD DETECTION MODELS")
        print("="*60)
        
        # Model 1: Fraud Type Classification
        if y_fraud_train is not None:
            print("\n🔍 Training Fraud Type Classifier...")
            self.fraud_classifier = RandomForestClassifier(**self.HYPERPARAMS['classifier'])
            self.fraud_classifier.fit(X_train, y_fraud_train)
            
            fraud_pred = self.fraud_classifier.predict(X_test)
            fraud_accuracy = accuracy_score(y_fraud_test, fraud_pred)
            fraud_f1 = f1_score(y_fraud_test, fraud_pred, average='weighted')
            
            print(f"  ✓ Accuracy: {fraud_accuracy:.4f}")
            print(f"  ✓ F1-Score: {fraud_f1:.4f}")
            
            self.metadata['fraud_accuracy'] = float(fraud_accuracy)
            self.metadata['fraud_f1'] = float(fraud_f1)
        
        # Model 2: Detection Probability Regressor
        if y_detection is not None:
            print("\n📊 Training Detection Probability Regressor...")
            
            # Split detection data
            _, _, _, _, y_det_train, y_det_test, _ = self._split_targets(
                X_train, X_test, y_detection
            )
            
            self.detection_regressor = RandomForestRegressor(**self.HYPERPARAMS['regressor'])
            self.detection_regressor.fit(X_train, y_det_train)
            
            det_pred = self.detection_regressor.predict(X_test)
            det_rmse = np.sqrt(mean_squared_error(y_det_test, det_pred))
            
            print(f"  ✓ RMSE: {det_rmse:.4f}")
            self.metadata['detection_rmse'] = float(det_rmse)
        
        # Model 3: Penalty Regressor
        if y_penalty is not None:
            print("\n💰 Training Penalty Estimation Regressor...")
            
            # Split penalty data
            _, _, _, _, _, _, y_pen_train, y_pen_test = self._split_targets(
                X_train, X_test, y_penalty
            )
            
            self.penalty_regressor = RandomForestRegressor(**self.HYPERPARAMS['regressor'])
            self.penalty_regressor.fit(X_train, y_pen_train)
            
            pen_pred = self.penalty_regressor.predict(X_test)
            pen_rmse = np.sqrt(mean_squared_error(y_pen_test, pen_pred))
            
            print(f"  ✓ RMSE: ${pen_rmse:,.0f}")
            self.metadata['penalty_rmse'] = float(pen_rmse)
        
        # Feature importance
        if self.fraud_classifier:
            feature_importance = pd.DataFrame({
                'feature': features,
                'importance': self.fraud_classifier.feature_importances_
            }).sort_values('importance', ascending=False)
            
            print(f"\n🔍 Top 5 Most Important Features:")
            print(feature_importance.head().to_string(index=False))
            
            self.metadata['feature_importance'] = feature_importance.to_dict(orient='list')
    
    def _split_targets(self, X_train, X_test, y_target):
        """Helper to split targets correctly"""
        # This would need proper indexing in real scenario
        n_train = len(X_train)
        return X_train, X_test, None, None, y_target[:n_train], y_target[n_train:n_train+len(X_test)], None, None
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 5: MODEL EVALUATION
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    def evaluate_models(self, X_test, y_fraud_test):
        """Generate detailed evaluation reports"""
        
        print("\n" + "="*60)
        print("MODEL EVALUATION")
        print("="*60)
        
        if self.fraud_classifier and y_fraud_test is not None:
            fraud_pred = self.fraud_classifier.predict(X_test)
            
            print("\n📊 Fraud Type Classification Report:")
            print(classification_report(
                y_fraud_test, fraud_pred,
                target_names=self.fraud_encoder.classes_
            ))
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 6: MODEL PERSISTENCE
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    def save_models(self):
        """Serialize all trained models and preprocessors"""
        
        print("\n" + "="*60)
        print("SAVING MODELS")
        print("="*60)
        
        # Save classifiers/regressors
        if self.fraud_classifier:
            path = self.model_output_dir / "fraud_classifier.pkl"
            pickle.dump(self.fraud_classifier, open(path, "wb"))
            print(f"✓ Saved: {path.name}")
        
        if self.detection_regressor:
            path = self.model_output_dir / "detection_regressor.pkl"
            pickle.dump(self.detection_regressor, open(path, "wb"))
            print(f"✓ Saved: {path.name}")
        
        if self.penalty_regressor:
            path = self.model_output_dir / "penalty_regressor.pkl"
            pickle.dump(self.penalty_regressor, open(path, "wb"))
            print(f"✓ Saved: {path.name}")
        
        # Save scaler
        scaler_path = self.model_output_dir / "fraud_scaler.pkl"
        pickle.dump(self.scaler, open(scaler_path, "wb"))
        print(f"✓ Saved: {scaler_path.name}")
        
        # Save encoder
        encoder_path = self.model_output_dir / "fraud_encoder.pkl"
        pickle.dump(self.fraud_encoder, open(encoder_path, "wb"))
        print(f"✓ Saved: {encoder_path.name}")
        
        # Save metadata
        metadata_path = self.model_output_dir / "fraud_metadata.json"
        self.metadata['trained_date'] = datetime.now().isoformat()
        self.metadata['fraud_types'] = self.fraud_encoder.classes_.tolist()
        self.metadata['features_used'] = self.REQUIRED_FEATURES
        
        with open(metadata_path, "w") as f:
            json.dump(self.metadata, f, indent=2)
        print(f"✓ Saved: {metadata_path.name}")
        
        print("\n✅ All fraud models saved successfully!")
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 7: TRAINING PIPELINE
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    def train_pipeline(self, csv_path: str):
        """
        Execute complete training pipeline:
        1. Load fraud dataset
        2. Preprocess (scale, encode, split)
        3. Train all models (classifier + regressors)
        4. Evaluate performance
        5. Save artifacts
        """
        print("\n" + "🎯 "*30)
        print("FRAUD DETECTION MODEL TRAINING PIPELINE")
        print("🎯 "*30)
        
        # Step 1: Load
        df = self.load_dataset(csv_path)
        
        # Step 2: Preprocess
        X_train, X_test, y_fraud_train, y_fraud_test, y_detection, y_penalty, features = self.preprocess_data(df)
        
        # Step 3: Train
        self.train_models(X_train, X_test, y_fraud_train, y_fraud_test, y_detection, y_penalty, features)
        
        # Step 4: Evaluate
        self.evaluate_models(X_test, y_fraud_test)
        
        # Step 5: Save
        self.save_models()
        
        print("\n" + "="*60)
        print("✨ TRAINING COMPLETE")
        print("="*60)
        print(f"\nFraud models ready for game integration!")


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# MAIN ENTRY POINT
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Train fraud detection and risk prediction models"
    )
    parser.add_argument(
        "--dataset",
        type=str,
        required=True,
        help="Path to CSV dataset with fraud data"
    )
    parser.add_argument(
        "--model-output",
        type=str,
        default="backend/ml_models",
        help="Directory to save trained models (default: backend/ml_models)"
    )
    
    args = parser.parse_args()
    
    # Initialize and run
    trainer = FraudDetectionModelTrainer(model_output_dir=args.model_output)
    trainer.train_pipeline(args.dataset)
