"""
Finance Bandersnatch - Scams & Grey Zones Detection Model Training
Train ML models for social engineering scams and grey-zone financial opportunities

This script trains models that dynamically generate realistic scams and
grey-zone financial offers that players might encounter in real life.

The models predict:
1. Type of scam/grey-zone opportunity
2. Financial loss if player falls for it
3. Temptation level (how attractive is the offer?)
4. Educational value (what can player learn?)

KAGGLE DATASETS TO USE:
  - "Fraud Detection & Analysis Dataset"
  - "Consumer Awareness on Scams"
  - "Online Fraud Detection"
  - Real-world scam databases and financial crime research

USAGE:
    python train_scams_models.py --dataset scams_data.csv
    python train_scams_models.py --dataset scams.csv --model-output backend/ml_models

EXPECTED CSV COLUMNS:
    wealth, income, financial_literacy, age, experience_years,
    prior_losses, market_conditions, fomo_index, social_media_exposure,
    recent_wins, scam_type, financial_loss, temptation_level, education_value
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


class ScamsGreyZonesModelTrainer:
    """
    Train ML models for scam prediction and social engineering simulation.
    
    Educational Purpose:
    This module trains models to generate realistic scams that players
    might encounter in real life, helping them learn to identify and
    avoid financial fraud and social engineering attacks.
    
    Scam Categories:
    - Phishing and credential theft
    - Crypto/investment scams (rug pulls, ponzi)
    - Social engineering (fake advisor, romance scams)
    - Unregistered securities and MLM schemes
    - Advance fee fraud
    """
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 1: SCAM TYPES & CONFIGURATION
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    SCAM_TYPES = [
        "crypto_rug_pull",          # Token value collapses after initial hype
        "ponzi_scheme",             # Returns paid from new investors, not real profits
        "phishing_attack",          # Fake email/website steals credentials
        "investment_fraud",         # Fake investment opportunity with false returns
        "fake_advisor",             # Imposter financial advisor
        "mlm_scheme",               # Multi-level marketing (pyramid scheme variant)
        "unregistered_securities",  # Illegal securities sold by unlicensed dealers
        "advance_fee_fraud",        # Pay upfront for future gains that never come
        "romance_scam",             # Fake relationship to extract money
        "pump_and_dump",            # Artificially inflate stock price then sell
        "fake_lending",             # Predatory lending with hidden fees
        "tech_support_scam"         # Fake tech support demanding payment
    ]
    
    # Player vulnerability factors
    REQUIRED_FEATURES = [
        'wealth', 'income', 'financial_literacy', 'age', 'experience_years',
        'prior_losses', 'market_conditions', 'fomo_index', 'social_media_exposure',
        'recent_wins'
    ]
    
    # Model hyperparameters
    HYPERPARAMS = {
        'classifier': {
            'n_estimators': 100,
            'max_depth': 14,
            'min_samples_split': 10,
            'random_state': 42,
            'n_jobs': -1
        },
        'regressor': {
            'n_estimators': 100,
            'max_depth': 14,
            'min_samples_split': 10,
            'random_state': 42,
            'n_jobs': -1
        }
    }
    
    def __init__(self, model_output_dir: str = "backend/ml_models"):
        """
        Initialize the scams/grey zones trainer.
        
        Args:
            model_output_dir: Directory to save trained models
        """
        self.model_output_dir = Path(model_output_dir)
        self.model_output_dir.mkdir(parents=True, exist_ok=True)
        
        self.scaler = StandardScaler()
        self.scam_encoder = LabelEncoder()
        
        self.scam_classifier = None
        self.loss_regressor = None
        self.temptation_regressor = None
        self.education_regressor = None
        self.metadata = {}
        
        print(f"✓ Initialized ScamsGreyZonesModelTrainer")
        print(f"  Output directory: {self.model_output_dir}")
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 2: DATA LOADING & VALIDATION
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    def load_dataset(self, csv_path: str) -> pd.DataFrame:
        """
        Load and validate scams dataset.
        
        Args:
            csv_path: Path to CSV file with scam scenarios and outcomes
            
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
        scam_cols = [col for col in df.columns if 'scam' in col.lower() and 'type' in col.lower()]
        loss_cols = [col for col in df.columns if 'loss' in col.lower() or 'financial' in col.lower()]
        tempt_cols = [col for col in df.columns if 'tempt' in col.lower()]
        edu_cols = [col for col in df.columns if 'education' in col.lower() or 'learn' in col.lower()]
        
        self.scam_col = scam_cols[0] if scam_cols else None
        self.loss_col = loss_cols[0] if loss_cols else None
        self.tempt_col = tempt_cols[0] if tempt_cols else None
        self.edu_col = edu_cols[0] if edu_cols else None
        
        print(f"\n  Target columns:")
        print(f"    Scam Type: {self.scam_col}")
        print(f"    Financial Loss: {self.loss_col}")
        print(f"    Temptation: {self.tempt_col}")
        print(f"    Education Value: {self.edu_col}")
        
        if self.scam_col:
            print(f"\n  Scam type distribution:")
            print(df[self.scam_col].value_counts())
        
        return df
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 3: DATA PREPROCESSING & VULNERABILITY ANALYSIS
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    def preprocess_data(self, df: pd.DataFrame):
        """
        Prepare scams dataset for model training.
        
        Steps:
        1. Handle missing values
        2. Analyze vulnerability factors:
           - Low financial literacy = higher scam susceptibility
           - High FOMO = more likely to fall for time-pressure tactics
           - Recent wins = overconfidence effect
           - Prior losses = desperate for quick recovery
        3. Encode scam types
        4. Scale features
        5. Split into train/test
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
        
        # Analyze vulnerability factors
        print(f"\nVulnerability Analysis:")
        if 'financial_literacy' in df_clean.columns:
            avg_literacy = df_clean['financial_literacy'].mean()
            print(f"  Average Financial Literacy: {avg_literacy:.1f}/10")
        if 'fomo_index' in df_clean.columns:
            avg_fomo = df_clean['fomo_index'].mean()
            print(f"  Average FOMO Index: {avg_fomo:.1f}/10")
        if 'recent_wins' in df_clean.columns:
            avg_wins = df_clean['recent_wins'].mean()
            print(f"  Average Recent Wins: {avg_wins:.1f}")
        
        # Encode scam types
        if self.scam_col:
            self.scam_encoder.fit(df_clean[self.scam_col])
            y_scam = self.scam_encoder.transform(df_clean[self.scam_col])
        else:
            y_scam = None
        
        # Get target variables
        y_loss = df_clean[self.loss_col].values if self.loss_col else None
        y_tempt = df_clean[self.tempt_col].values if self.tempt_col else None
        y_edu = df_clean[self.edu_col].values if self.edu_col else None
        
        # Select features
        available_features = [f for f in self.REQUIRED_FEATURES if f in df_clean.columns]
        X = df_clean[available_features]
        
        print(f"\nUsing {len(available_features)} vulnerability factors: {available_features}")
        
        # Scale features (standardize vulnerability metrics)
        X_scaled = self.scaler.fit_transform(X)
        X_scaled_df = pd.DataFrame(X_scaled, columns=available_features)
        
        # Split data
        if y_scam is not None:
            X_train, X_test, y_scam_train, y_scam_test = train_test_split(
                X_scaled_df, y_scam, test_size=0.2, random_state=42, stratify=y_scam
            )
        else:
            X_train, X_test = train_test_split(
                X_scaled_df, test_size=0.2, random_state=42
            )
            y_scam_train = y_scam_test = None
        
        print(f"\n✓ Data preprocessing complete")
        print(f"  Training samples: {len(X_train)}")
        print(f"  Test samples: {len(X_test)}")
        
        return X_train, X_test, y_scam_train, y_scam_test, y_loss, y_tempt, y_edu, available_features
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 4: MODEL TRAINING FOR SCAM PREDICTION
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    def train_models(self, X_train, X_test, y_scam_train, y_scam_test,
                     y_loss, y_tempt, y_edu, features):
        """
        Train four specialized models:
        1. Scam Type Classifier: What type of scam encounters the player
        2. Loss Regressor: How much can they lose if they fall for it
        3. Temptation Regressor: How psychologically attractive is the offer
        4. Education Regressor: What they learn from these scams
        """
        
        print("\n" + "="*60)
        print("TRAINING SCAMS DETECTION MODELS")
        print("="*60)
        
        # Model 1: Scam Type Classification
        if y_scam_train is not None:
            print("\n🪤 Training Scam Type Classifier...")
            self.scam_classifier = RandomForestClassifier(**self.HYPERPARAMS['classifier'])
            self.scam_classifier.fit(X_train, y_scam_train)
            
            scam_pred = self.scam_classifier.predict(X_test)
            scam_accuracy = accuracy_score(y_scam_test, scam_pred)
            scam_f1 = f1_score(y_scam_test, scam_pred, average='weighted')
            scam_precision = precision_score(y_scam_test, scam_pred, average='weighted')
            
            print(f"  ✓ Accuracy: {scam_accuracy:.4f}")
            print(f"  ✓ F1-Score: {scam_f1:.4f}")
            print(f"  ✓ Precision: {scam_precision:.4f}")
            
            self.metadata['scam_accuracy'] = float(scam_accuracy)
            self.metadata['scam_f1'] = float(scam_f1)
        
        # Model 2: Financial Loss Estimation
        if y_loss is not None:
            print("\n💰 Training Financial Loss Regressor...")
            y_loss_array = np.array(y_loss)
            self.loss_regressor = RandomForestRegressor(**self.HYPERPARAMS['regressor'])
            self.loss_regressor.fit(X_train, y_loss_array[:len(X_train)])
            
            loss_pred = self.loss_regressor.predict(X_test)
            loss_rmse = np.sqrt(mean_squared_error(y_loss_array[len(X_train):len(X_train)+len(X_test)], loss_pred))
            
            print(f"  ✓ RMSE: ${loss_rmse:,.0f}")
            self.metadata['loss_rmse'] = float(loss_rmse)
        
        # Model 3: Temptation Level (psychological appeal)
        if y_tempt is not None:
            print("\n⚡ Training Temptation Level Regressor...")
            y_tempt_array = np.array(y_tempt)
            self.temptation_regressor = RandomForestRegressor(**self.HYPERPARAMS['regressor'])
            self.temptation_regressor.fit(X_train, y_tempt_array[:len(X_train)])
            
            tempt_pred = self.temptation_regressor.predict(X_test)
            tempt_rmse = np.sqrt(mean_squared_error(y_tempt_array[len(X_train):len(X_train)+len(X_test)], tempt_pred))
            
            print(f"  ✓ RMSE: {tempt_rmse:.4f} (temptation points)")
            self.metadata['temptation_rmse'] = float(tempt_rmse)
        
        # Model 4: Educational Value
        if y_edu is not None:
            print("\n📚 Training Education Value Regressor...")
            y_edu_array = np.array(y_edu)
            self.education_regressor = RandomForestRegressor(**self.HYPERPARAMS['regressor'])
            self.education_regressor.fit(X_train, y_edu_array[:len(X_train)])
            
            edu_pred = self.education_regressor.predict(X_test)
            edu_rmse = np.sqrt(mean_squared_error(y_edu_array[len(X_train):len(X_train)+len(X_test)], edu_pred))
            
            print(f"  ✓ RMSE: {edu_rmse:.4f} (education points)")
            self.metadata['education_rmse'] = float(edu_rmse)
        
        # Feature importance (from classifier)
        if self.scam_classifier:
            feature_importance = pd.DataFrame({
                'feature': features,
                'importance': self.scam_classifier.feature_importances_
            }).sort_values('importance', ascending=False)
            
            print(f"\n🔍 Top 5 Vulnerability Factors:")
            print(feature_importance.head().to_string(index=False))
            
            self.metadata['feature_importance'] = feature_importance.to_dict(orient='list')
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 5: MODEL EVALUATION & SCAM ANALYSIS
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    def evaluate_models(self, X_test, y_scam_test):
        """Generate educational evaluation reports on scam detection"""
        
        print("\n" + "="*60)
        print("MODEL EVALUATION & SCAM ANALYSIS")
        print("="*60)
        
        if self.scam_classifier and y_scam_test is not None:
            scam_pred = self.scam_classifier.predict(X_test)
            
            print("\n📊 Scam Type Detection Report:")
            print(classification_report(
                y_scam_test, scam_pred,
                target_names=self.scam_encoder.classes_
            ))
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 6: MODEL PERSISTENCE
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    def save_models(self):
        """Serialize all scam detection models"""
        
        print("\n" + "="*60)
        print("SAVING MODELS")
        print("="*60)
        
        # Save classifiers/regressors
        if self.scam_classifier:
            path = self.model_output_dir / "scam_classifier.pkl"
            pickle.dump(self.scam_classifier, open(path, "wb"))
            print(f"✓ Saved: {path.name}")
        
        if self.loss_regressor:
            path = self.model_output_dir / "loss_regressor.pkl"
            pickle.dump(self.loss_regressor, open(path, "wb"))
            print(f"✓ Saved: {path.name}")
        
        if self.temptation_regressor:
            path = self.model_output_dir / "temptation_regressor.pkl"
            pickle.dump(self.temptation_regressor, open(path, "wb"))
            print(f"✓ Saved: {path.name}")
        
        if self.education_regressor:
            path = self.model_output_dir / "education_regressor.pkl"
            pickle.dump(self.education_regressor, open(path, "wb"))
            print(f"✓ Saved: {path.name}")
        
        # Save scaler and encoder
        scaler_path = self.model_output_dir / "scams_scaler.pkl"
        pickle.dump(self.scaler, open(scaler_path, "wb"))
        print(f"✓ Saved: {scaler_path.name}")
        
        encoder_path = self.model_output_dir / "scam_encoder.pkl"
        pickle.dump(self.scam_encoder, open(encoder_path, "wb"))
        print(f"✓ Saved: {encoder_path.name}")
        
        # Save metadata
        metadata_path = self.model_output_dir / "scams_metadata.json"
        self.metadata['trained_date'] = datetime.now().isoformat()
        self.metadata['scam_types'] = self.scam_encoder.classes_.tolist()
        self.metadata['features_used'] = self.REQUIRED_FEATURES
        self.metadata['purpose'] = "Educational: Teach players to identify real-world scams"
        
        with open(metadata_path, "w") as f:
            json.dump(self.metadata, f, indent=2)
        print(f"✓ Saved: {metadata_path.name}")
        
        print("\n✅ All scam detection models saved successfully!")
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 7: COMPLETE TRAINING PIPELINE
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    def train_pipeline(self, csv_path: str):
        """
        Execute scam detection training pipeline:
        1. Load scam scenarios dataset
        2. Analyze player vulnerability factors
        3. Preprocess and normalize
        4. Train classifier and regressors
        5. Evaluate prediction accuracy
        6. Save all models
        """
        print("\n" + "🎯 "*30)
        print("SCAMS & GREY ZONES MODEL TRAINING PIPELINE")
        print("🎯 "*30)
        print("\nEducational Purpose: Generate realistic scams players might encounter")
        
        # Step 1: Load
        df = self.load_dataset(csv_path)
        
        # Step 2: Preprocess
        X_train, X_test, y_scam_train, y_scam_test, y_loss, y_tempt, y_edu, features = self.preprocess_data(df)
        
        # Step 3: Train
        self.train_models(X_train, X_test, y_scam_train, y_scam_test, y_loss, y_tempt, y_edu, features)
        
        # Step 4: Evaluate
        self.evaluate_models(X_test, y_scam_test)
        
        # Step 5: Save
        self.save_models()
        
        print("\n" + "="*60)
        print("✨ TRAINING COMPLETE")
        print("="*60)
        print(f"\nScam detection models ready for educational game integration!")
        print(f"Players will learn to identify real-world financial fraud tactics.")


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# MAIN ENTRY POINT
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Train scam and grey zones detection models (Educational)"
    )
    parser.add_argument(
        "--dataset",
        type=str,
        required=True,
        help="Path to CSV dataset with scam scenarios"
    )
    parser.add_argument(
        "--model-output",
        type=str,
        default="backend/ml_models",
        help="Directory to save trained models (default: backend/ml_models)"
    )
    
    args = parser.parse_args()
    
    # Initialize and run
    trainer = ScamsGreyZonesModelTrainer(model_output_dir=args.model_output)
    trainer.train_pipeline(args.dataset)
