"""
Finance Bandersnatch - ML Training Guide & Scripts
Training models for scam detection and grey zone action prediction
"""

# ═══════════════════════════════════════════════════════════════════
# ML Training Guide: Scams & Grey Zone Actions
# ═══════════════════════════════════════════════════════════════════

"""
OVERVIEW:
This guide walks you through training machine learning models to detect
and predict scam vulnerabilities and grey zone ethical dilemmas in investment scenarios.

Two Model Types:
1. SCAM_MODEL:     Predicts likelihood a player will fall for scams
2. GREY_ZONE_MODEL: Predicts likelihood a player will engage in grey zone actions

TRAINING WORKFLOW:
1. Collect training data from simulations
2. Generate feature vectors from behavioral data
3. Train classification models
4. Evaluate model performance
5. Save models for prediction
"""

import json
import pickle
import numpy as np
import pandas as pd
from pathlib import Path
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score, roc_curve
import matplotlib.pyplot as plt
from typing import Dict, List, Tuple


class ScamMLTrainer:
    """Train models for scam vulnerability and grey zone action detection"""

    def __init__(self, model_dir: str = "ml-training"):
        self.model_dir = Path(model_dir)
        self.model_dir.mkdir(exist_ok=True)
        self.scaler_scam = StandardScaler()
        self.scaler_grey = StandardScaler()

    def extract_behavioral_features(self, behavior_data: Dict) -> np.ndarray:
        """
        Extract feature vector from behavior data
        
        Features:
        - Risk tolerance indicators
        - Loss aversion patterns
        - Information seeking behavior
        - Trading frequency
        - Portfolio diversification
        - Tax efficiency score
        - Discipline score
        - Past ethical violations
        """
        features = []

        # Risk indicators
        features.append(behavior_data.get("risk_tolerance", 0.5))
        features.append(behavior_data.get("loss_aversion", 0.5))
        
        # Activity patterns
        features.append(behavior_data.get("trading_frequency", 0.5))
        features.append(behavior_data.get("information_seeking", 0.5))
        
        # Portfolio metrics
        features.append(behavior_data.get("diversification_score", 0.5))
        features.append(behavior_data.get("concentration", 0.5))
        
        # Decision quality
        features.append(behavior_data.get("tax_efficiency", 0.5))
        features.append(behavior_data.get("discipline_score", 50) / 100)
        features.append(behavior_data.get("emotional_control", 0.5))
        
        # History
        features.append(behavior_data.get("past_fraud_count", 0) / 5)  # Normalize
        features.append(behavior_data.get("past_scam_falls", 0) / 5)
        features.append(behavior_data.get("ethical_score", 100) / 100)
        
        # Demographic/context
        features.append(behavior_data.get("experience_level", 1) / 3)  # 1-3 scale
        features.append(behavior_data.get("quarters_played", 0) / 40)  # Normalize

        return np.array(features, dtype=np.float32)

    def generate_training_data(
        self, simulation_records: List[Dict]
    ) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
        """
        Generate training data from simulation records
        
        Returns:
        - X_scam: Features for scam vulnerability model
        - y_scam: Labels (1 = fell for scam, 0 = avoided)
        - X_grey: Features for grey zone model
        - y_grey: Labels (1 = engaged in grey zone, 0 = avoided)
        """
        X_scam = []
        y_scam = []
        X_grey = []
        y_grey = []

        for record in simulation_records:
            behavioral = record.get("behavioral_data", {})
            features = self.extract_behavioral_features(behavioral)

            # Scam label: 1 if player fell for scams, 0 otherwise
            scam_events = record.get("scam_events", [])
            fell_for_scam = 1 if any(e.get("fell_for_scam", False) for e in scam_events) else 0

            X_scam.append(features)
            y_scam.append(fell_for_scam)

            # Grey zone label: 1 if player engaged in grey zone, 0 otherwise
            grey_events = record.get("grey_zone_events", [])
            engaged_grey = 1 if any(e.get("detected") is not None for e in grey_events) else 0

            X_grey.append(features)
            y_grey.append(engaged_grey)

        return (
            np.array(X_scam, dtype=np.float32),
            np.array(y_scam, dtype=np.int32),
            np.array(X_grey, dtype=np.float32),
            np.array(y_grey, dtype=np.int32),
        )

    def train_scam_model(self, X_train: np.ndarray, y_train: np.ndarray) -> RandomForestClassifier:
        """Train model to predict scam vulnerability"""
        print("🎯 Training Scam Detection Model...")

        # Scale features
        X_scaled = self.scaler_scam.fit_transform(X_train)

        # Train Random Forest (good for interpretability)
        model = RandomForestClassifier(
            n_estimators=100,
            max_depth=15,
            min_samples_split=10,
            min_samples_leaf=5,
            random_state=42,
            class_weight="balanced",  # Handle imbalanced data
            n_jobs=-1,
        )

        model.fit(X_scaled, y_train)
        print("✅ Scam model trained successfully!")
        print(f"   - Training classes: {np.unique(y_train)}")
        print(f"   - Positive class frequency: {np.mean(y_train):.2%}")

        return model

    def train_grey_zone_model(self, X_train: np.ndarray, y_train: np.ndarray) -> GradientBoostingClassifier:
        """Train model to predict grey zone action engagement"""
        print("🎯 Training Grey Zone Decision Model...")

        # Scale features
        X_scaled = self.scaler_grey.fit_transform(X_train)

        # Use Gradient Boosting for better performance on imbalanced data
        model = GradientBoostingClassifier(
            n_estimators=150,
            learning_rate=0.05,
            max_depth=8,
            min_samples_split=10,
            min_samples_leaf=5,
            subsample=0.8,
            random_state=42,
        )

        model.fit(X_scaled, y_train)
        print("✅ Grey zone model trained successfully!")
        print(f"   - Training classes: {np.unique(y_train)}")
        print(f"   - Positive class frequency: {np.mean(y_train):.2%}")

        return model

    def evaluate_model(
        self,
        model,
        X_test: np.ndarray,
        y_test: np.ndarray,
        model_name: str,
        scaler,
    ):
        """Evaluate model performance"""
        print(f"\n📊 Evaluating {model_name}...")

        X_scaled = scaler.transform(X_test)
        y_pred = model.predict(X_scaled)
        y_pred_proba = model.predict_proba(X_scaled)[:, 1]

        # Classification report
        print(classification_report(y_test, y_pred, target_names=["Avoided", "Engaged/Fell-for"]))

        # ROC-AUC
        auc = roc_auc_score(y_test, y_pred_proba)
        print(f"ROC-AUC Score: {auc:.4f}")

        # Confusion matrix
        cm = confusion_matrix(y_test, y_pred)
        print(f"Confusion Matrix:\n{cm}")

        return {"auc": auc, "y_pred": y_pred, "y_pred_proba": y_pred_proba}

    def save_models(self, scam_model, grey_model, output_dir: str = "ml-training"):
        """Save trained models and scalers"""
        output_path = Path(output_dir) / "models"
        output_path.mkdir(exist_ok=True)

        # Save models
        pickle.dump(scam_model, open(output_path / "scam_vulnerability_model.pkl", "wb"))
        pickle.dump(grey_model, open(output_path / "grey_zone_model.pkl", "wb"))

        # Save scalers
        pickle.dump(self.scaler_scam, open(output_path / "scaler_scam.pkl", "wb"))
        pickle.dump(self.scaler_grey, open(output_path / "scaler_grey.pkl", "wb"))

        print(f"\n✅ Models saved to {output_path}")

    def load_models(self, model_dir: str = "ml-training/models"):
        """Load pre-trained models"""
        model_path = Path(model_dir)

        try:
            scam_model = pickle.load(open(model_path / "scam_vulnerability_model.pkl", "rb"))
            grey_model = pickle.load(open(model_path / "grey_zone_model.pkl", "rb"))
            self.scaler_scam = pickle.load(open(model_path / "scaler_scam.pkl", "rb"))
            self.scaler_grey = pickle.load(open(model_path / "scaler_grey.pkl", "rb"))

            print("✅ Models loaded successfully!")
            return scam_model, grey_model
        except FileNotFoundError:
            print("❌ Model files not found. Please train models first.")
            return None, None

    def predict_scam_vulnerability(self, behavior_data: Dict, scam_model) -> Tuple[float, str]:
        """
        Predict probability player will fall for scams
        
        Returns:
        - Probability (0.0 to 1.0)
        - Risk level (Low/Medium/High)
        """
        features = self.extract_behavioral_features(behavior_data).reshape(1, -1)
        X_scaled = self.scaler_scam.transform(features)
        probability = scam_model.predict_proba(X_scaled)[0, 1]

        if probability < 0.33:
            risk_level = "Low Risk"
        elif probability < 0.66:
            risk_level = "Medium Risk"
        else:
            risk_level = "High Risk"

        return probability, risk_level

    def predict_grey_zone_likelihood(self, behavior_data: Dict, grey_model) -> Tuple[float, str]:
        """
        Predict likelihood player will engage in grey zone actions
        
        Returns:
        - Probability (0.0 to 1.0)
        - Ethical profile
        """
        features = self.extract_behavioral_features(behavior_data).reshape(1, -1)
        X_scaled = self.scaler_grey.transform(features)
        probability = grey_model.predict_proba(X_scaled)[0, 1]

        if probability < 0.33:
            profile = "Strongly Ethical"
        elif probability < 0.66:
            profile = "Pragmatic"
        else:
            profile = "Opportunistic"

        return probability, profile

    def plot_feature_importance(self, model, model_name: str = "Model"):
        """Plot feature importance for interpretability"""
        if not hasattr(model, "feature_importances_"):
            print(f"Model {model_name} doesn't support feature importance")
            return

        feature_names = [
            "Risk Tolerance", "Loss Aversion", "Trading Freq", "Info Seeking",
            "Diversification", "Concentration", "Tax Efficiency", "Discipline",
            "Emotional Control", "Past Fraud", "Past Scams", "Ethical Score",
            "Experience", "Quarters Played"
        ]

        importances = model.feature_importances_
        indices = np.argsort(importances)[::-1][:10]

        plt.figure(figsize=(10, 6))
        plt.title(f"{model_name} - Top 10 Important Features")
        plt.bar(range(10), importances[indices])
        plt.xticks(range(10), [feature_names[i] for i in indices], rotation=45, ha="right")
        plt.ylabel("Importance")
        plt.tight_layout()
        plt.savefig(f"feature_importance_{model_name.lower().replace(' ', '_')}.png")
        print(f"✅ Feature importance plot saved: feature_importance_{model_name.lower()}.png")


# ─── Example Training Workflow ─────────────────────────────────────
def train_models_from_simulation_data(simulation_records: List[Dict]):
    """
    Complete training workflow
    
    Usage:
    ```python
    # Load your simulation records
    records = load_simulation_data("path/to/records.json")
    
    # Train models
    train_models_from_simulation_data(records)
    ```
    """
    print("🚀 Starting ML Model Training Pipeline...")
    print("=" * 60)

    # Initialize trainer
    trainer = ScamMLTrainer()

    # Generate training data
    print("\n📚 Generating training features...")
    X_scam, y_scam, X_grey, y_grey = trainer.generate_training_data(simulation_records)

    print(f"   - Scam data: {X_scam.shape[0]} samples, {X_scam.shape[1]} features")
    print(f"   - Grey zone data: {X_grey.shape[0]} samples, {X_grey.shape[1]} features")

    # Split data
    X_scam_train, X_scam_test, y_scam_train, y_scam_test = train_test_split(
        X_scam, y_scam, test_size=0.2, random_state=42, stratify=y_scam
    )
    X_grey_train, X_grey_test, y_grey_train, y_grey_test = train_test_split(
        X_grey, y_grey, test_size=0.2, random_state=42, stratify=y_grey
    )

    # Train models
    print("\n🤖 Training models...")
    scam_model = trainer.train_scam_model(X_scam_train, y_scam_train)
    grey_model = trainer.train_grey_zone_model(X_grey_train, y_grey_train)

    # Evaluate
    print("\n📊 Model Evaluation:")
    trainer.evaluate_model(scam_model, X_scam_test, y_scam_test, "Scam Vulnerability Model", trainer.scaler_scam)
    trainer.evaluate_model(grey_model, X_grey_test, y_grey_test, "Grey Zone Engagement Model", trainer.scaler_grey)

    # Feature importance
    print("\n🔍 Feature Analysis:")
    trainer.plot_feature_importance(scam_model, "Scam Model")
    trainer.plot_feature_importance(grey_model, "Grey Zone Model")

    # Save
    trainer.save_models(scam_model, grey_model)

    print("\n" + "=" * 60)
    print("✅ Training complete! Models ready for deployment.")
    return trainer, scam_model, grey_model


# ─── Data Collection Guide ─────────────────────────────────────────
"""
HOW TO COLLECT TRAINING DATA:

1. Play through simulations and record behavior:
   - Run simulations with different difficulty levels
   - Cover various player profiles and strategies
   - Include both successful and failed scenarios

2. Export simulation records with behavioral data:
   {
     "behavioral_data": {
       "risk_tolerance": 0-1,
       "loss_aversion": 0-1,
       "trading_frequency": 0-1,
       "information_seeking": 0-1,
       "diversification_score": 0-1,
       "tax_efficiency": 0-1,
       "discipline_score": 0-100,
       "emotional_control": 0-1,
       "ethical_score": 0-100,
       "experience_level": 1-3,
       "quarters_played": 0-40
     },
     "scam_events": [
       {"fell_for_scam": true/false, ...}
     ],
     "grey_zone_events": [
       {"detected": true/false/null, ...}
     ]
   }

3. Collect minimum 500+ records for good model performance

4. Run training pipeline with collected data
"""


if __name__ == "__main__":
    print("🎯 ML Training Module Ready")
    print("Use: train_models_from_simulation_data(records) to train models")
