"""
Finance Bandersnatch - Life Events Model Training
Train a dynamic ML model for life event prediction using real-world datasets

This script trains a machine learning model that predicts life events a person
might encounter based on their financial status, age, market conditions, and 
life factors.

KAGGLE DATASETS TO USE:
  - "Life Expectancy (WHO)" or similar life events dataset
  - "Personal Finance Dataset" for income/wealth correlations
  - Your own synthetic dataset with life event history

USAGE:
    python train_life_events.py --dataset path/to/dataset.csv
    python train_life_events.py --dataset data.csv --model-output backend/ml_models

EXPECTED CSV COLUMNS:
    age, income, wealth, debt, employment_years, market_volatility,
    risk_tolerance, family_size, education_level, event_occurred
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
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import (
    classification_report, 
    confusion_matrix, 
    accuracy_score, 
    f1_score,
    precision_score,
    recall_score
)

import warnings
warnings.filterwarnings('ignore')


class LifeEventsModelTrainer:
    """
    Train ML models to predict life events dynamically.
    
    Life events include:
    - Job changes (promotion, loss, career shift)
    - Life milestones (marriage, divorce, child birth)
    - Financial events (house purchase, inheritance)
    - Health events (crisis, recovery)
    - Education completion
    """
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 1: INITIALIZATION & CONFIGURATION
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    # Define all possible life events (expanded set)
    LIFE_EVENTS = [
        "job_promotion",
        "job_loss",
        "career_change",
        "marriage",
        "divorce",
        "health_crisis",
        "inheritance",
        "home_purchase",
        "child_birth",
        "education_completion",
        "business_startup",
        "lawsuit",
        "accident",
        "family_support_need",
        "no_event"
    ]
    
    # Feature requirements for model
    REQUIRED_FEATURES = [
        'age', 'income', 'wealth', 'debt', 'employment_years',
        'market_volatility', 'risk_tolerance', 'family_size',
        'education_level'
    ]
    
    # Model hyperparameters (can be tuned)
    HYPERPARAMS = {
        'rf': {
            'n_estimators': 100,
            'max_depth': 15,
            'min_samples_split': 10,
            'min_samples_leaf': 5,
            'random_state': 42,
            'n_jobs': -1
        },
        'gb': {
            'n_estimators': 100,
            'learning_rate': 0.1,
            'max_depth': 7,
            'min_samples_split': 10,
            'random_state': 42
        }
    }
    
    def __init__(self, model_output_dir: str = "backend/ml_models"):
        """
        Initialize the trainer.
        
        Args:
            model_output_dir: Directory to save trained models
        """
        self.model_output_dir = Path(model_output_dir)
        self.model_output_dir.mkdir(parents=True, exist_ok=True)
        
        self.scaler = StandardScaler()
        self.label_encoder = LabelEncoder()
        
        self.rf_model = None
        self.gb_model = None
        self.metadata = {}
        
        print(f"✓ Initialized LifeEventsModelTrainer")
        print(f"  Output directory: {self.model_output_dir}")
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 2: DATA LOADING & VALIDATION
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    def load_dataset(self, csv_path: str) -> pd.DataFrame:
        """
        Load and validate the training dataset.
        
        Args:
            csv_path: Path to CSV file with life events data
            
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
        
        # Check for event column (target)
        event_cols = [col for col in df.columns if 'event' in col.lower()]
        if not event_cols:
            raise ValueError("No 'event' column found in dataset")
        
        self.target_col = event_cols[0]
        print(f"  Target column: {self.target_col}")
        
        # Check for required features
        missing_features = [f for f in self.REQUIRED_FEATURES if f not in df.columns]
        if missing_features:
            print(f"⚠ Missing features: {missing_features}")
            print(f"  Available columns: {df.columns.tolist()}")
            print(f"  Will use available columns for training")
        
        # Data info
        print(f"\n  Event distribution:")
        print(df[self.target_col].value_counts())
        
        return df
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 3: DATA PREPROCESSING
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    def preprocess_data(self, df: pd.DataFrame):
        """
        Prepare data for model training:
        - Handle missing values
        - Encode categorical variables
        - Scale numerical features
        - Split into train/test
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
            # Fill numeric columns with median
            numeric_cols = df_clean.select_dtypes(include=[np.number]).columns
            for col in numeric_cols:
                df_clean[col].fillna(df_clean[col].median(), inplace=True)
        else:
            print("  None")
        
        # Encode target variable
        self.label_encoder.fit(df_clean[self.target_col])
        y = self.label_encoder.transform(df_clean[self.target_col])
        
        # Select features (use available columns)
        available_features = [f for f in self.REQUIRED_FEATURES if f in df_clean.columns]
        X = df_clean[available_features]
        
        print(f"\nUsing {len(available_features)} features: {available_features}")
        
        # Scale numerical features
        X_scaled = self.scaler.fit_transform(X)
        X_scaled_df = pd.DataFrame(X_scaled, columns=available_features)
        
        # Split data
        X_train, X_test, y_train, y_test = train_test_split(
            X_scaled_df, y, test_size=0.2, random_state=42, stratify=y
        )
        
        print(f"\n✓ Data preprocessing complete")
        print(f"  Training samples: {len(X_train)}")
        print(f"  Test samples: {len(X_test)}")
        
        return X_train, X_test, y_train, y_test, available_features
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 4: MODEL TRAINING
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    def train_models(self, X_train, X_test, y_train, y_test, features):
        """Train both Random Forest and Gradient Boosting models"""
        
        print("\n" + "="*60)
        print("TRAINING MODELS")
        print("="*60)
        
        # Model 1: Random Forest
        print("\n🌲 Training Random Forest Classifier...")
        self.rf_model = RandomForestClassifier(**self.HYPERPARAMS['rf'])
        self.rf_model.fit(X_train, y_train)
        
        rf_pred = self.rf_model.predict(X_test)
        rf_accuracy = accuracy_score(y_test, rf_pred)
        print(f"  ✓ Accuracy: {rf_accuracy:.4f}")
        
        # Model 2: Gradient Boosting
        print("\n📈 Training Gradient Boosting Classifier (Primary)...")
        self.gb_model = GradientBoostingClassifier(**self.HYPERPARAMS['gb'])
        self.gb_model.fit(X_train, y_train)
        
        gb_pred = self.gb_model.predict(X_test)
        gb_accuracy = accuracy_score(y_test, gb_pred)
        gb_f1 = f1_score(y_test, gb_pred, average='weighted')
        gb_precision = precision_score(y_test, gb_pred, average='weighted')
        gb_recall = recall_score(y_test, gb_pred, average='weighted')
        
        print(f"  ✓ Accuracy:  {gb_accuracy:.4f}")
        print(f"  ✓ F1-Score:  {gb_f1:.4f}")
        print(f"  ✓ Precision: {gb_precision:.4f}")
        print(f"  ✓ Recall:    {gb_recall:.4f}")
        
        # Feature importance
        feature_importance = pd.DataFrame({
            'feature': features,
            'importance': self.gb_model.feature_importances_
        }).sort_values('importance', ascending=False)
        
        print(f"\n🔍 Top 5 Most Important Features:")
        print(feature_importance.head().to_string(index=False))
        
        # Store metrics for metadata
        self.metadata = {
            'gb_accuracy': float(gb_accuracy),
            'gb_f1': float(gb_f1),
            'gb_precision': float(gb_precision),
            'gb_recall': float(gb_recall),
            'rf_accuracy': float(rf_accuracy),
            'features': features,
            'feature_importance': feature_importance.to_dict(orient='list')
        }
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 5: MODEL EVALUATION & REPORTING
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    def evaluate_models(self, X_test, y_test):
        """Generate detailed evaluation reports"""
        
        print("\n" + "="*60)
        print("MODEL EVALUATION")
        print("="*60)
        
        gb_pred = self.gb_model.predict(X_test)
        
        print("\n📊 Classification Report (Gradient Boosting):")
        print(classification_report(
            y_test, gb_pred,
            target_names=self.label_encoder.classes_
        ))
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 6: MODEL PERSISTENCE
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    def save_models(self):
        """Serialize and save all models and preprocessors"""
        
        print("\n" + "="*60)
        print("SAVING MODELS")
        print("="*60)
        
        # Save primary model (Gradient Boosting)
        model_path = self.model_output_dir / "life_events_model.pkl"
        pickle.dump(self.gb_model, open(model_path, "wb"))
        print(f"✓ Saved: {model_path.name}")
        
        # Save backup Random Forest
        rf_path = self.model_output_dir / "life_events_rf_backup.pkl"
        pickle.dump(self.rf_model, open(rf_path, "wb"))
        print(f"✓ Saved: {rf_path.name}")
        
        # Save scaler
        scaler_path = self.model_output_dir / "life_events_scaler.pkl"
        pickle.dump(self.scaler, open(scaler_path, "wb"))
        print(f"✓ Saved: {scaler_path.name}")
        
        # Save label encoder
        encoder_path = self.model_output_dir / "life_events_encoder.pkl"
        pickle.dump(self.label_encoder, open(encoder_path, "wb"))
        print(f"✓ Saved: {encoder_path.name}")
        
        # Save metadata
        metadata_path = self.model_output_dir / "life_events_metadata.json"
        self.metadata['trained_date'] = datetime.now().isoformat()
        self.metadata['event_classes'] = self.label_encoder.classes_.tolist()
        
        with open(metadata_path, "w") as f:
            json.dump(self.metadata, f, indent=2)
        print(f"✓ Saved: {metadata_path.name}")
        
        print("\n✅ All models saved successfully!")
        return model_path, scaler_path, encoder_path
    
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    # SECTION 7: END-TO-END TRAINING PIPELINE
    # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    
    def train_pipeline(self, csv_path: str):
        """
        Execute complete training pipeline:
        1. Load and validate data
        2. Preprocess (scale, encode, split)
        3. Train models
        4. Evaluate performance
        5. Save artifacts
        """
        print("\n" + "🎯 "*30)
        print("LIFE EVENTS MODEL TRAINING PIPELINE")
        print("🎯 "*30)
        
        # Step 1: Load
        df = self.load_dataset(csv_path)
        
        # Step 2: Preprocess
        X_train, X_test, y_train, y_test, features = self.preprocess_data(df)
        
        # Step 3: Train
        self.train_models(X_train, X_test, y_train, y_test, features)
        
        # Step 4: Evaluate
        self.evaluate_models(X_test, y_test)
        
        # Step 5: Save
        self.save_models()
        
        print("\n" + "="*60)
        print("✨ TRAINING COMPLETE")
        print("="*60)
        print(f"\nModels are ready for integration with the game engine!")


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# MAIN ENTRY POINT
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Train life events prediction model using custom dataset"
    )
    parser.add_argument(
        "--dataset",
        type=str,
        required=True,
        help="Path to CSV dataset with life events data"
    )
    parser.add_argument(
        "--model-output",
        type=str,
        default="backend/ml_models",
        help="Directory to save trained models (default: backend/ml_models)"
    )
    
    args = parser.parse_args()
    
    # Initialize and run
    trainer = LifeEventsModelTrainer(model_output_dir=args.model_output)
    trainer.train_pipeline(args.dataset)
