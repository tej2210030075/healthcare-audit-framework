import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.model_selection import train_test_split
import joblib
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Tuple, Any

class EHRAnomalyDetector:
    """
    AI-powered anomaly detection for EHR access patterns
    """
    
    def __init__(self, contamination=0.1):
        self.contamination = contamination
        self.model = IsolationForest(
            contamination=contamination,
            random_state=42,
            n_estimators=100
        )
        self.scaler = StandardScaler()
        self.label_encoders = {}
        self.feature_names = []
        self.is_trained = False
        
        # Setup logging
        logging.basicConfig(level=logging.INFO)
        self.logger = logging.getLogger(__name__)
    
    def extract_features(self, audit_data: pd.DataFrame) -> pd.DataFrame:
        """
        Extract relevant features from audit data for anomaly detection
        """
        features = pd.DataFrame()
        
        # Time-based features
        audit_data['timestamp'] = pd.to_datetime(audit_data['timestamp'])
        features['hour_of_day'] = audit_data['timestamp'].dt.hour
        features['day_of_week'] = audit_data['timestamp'].dt.dayofweek
        features['is_weekend'] = (audit_data['timestamp'].dt.dayofweek >= 5).astype(int)
        features['is_night_shift'] = ((audit_data['timestamp'].dt.hour >= 22) | 
                                     (audit_data['timestamp'].dt.hour <= 6)).astype(int)
        
        # User behavior features - handle both camelCase and snake_case
        user_id_col = 'user_id' if 'user_id' in audit_data.columns else 'userId'
        patient_id_col = 'patient_id' if 'patient_id' in audit_data.columns else 'patientId'
        
        user_stats = audit_data.groupby(user_id_col).agg({
            'timestamp': 'count',
            patient_id_col: 'nunique'
        }).rename(columns={'timestamp': 'access_frequency', patient_id_col: 'unique_patients'})
        
        # Merge user stats without including user_id in features
        user_mapping = audit_data[[user_id_col]].reset_index().merge(user_stats, left_on=user_id_col, right_index=True)
        features['access_frequency'] = user_mapping['access_frequency'].values
        features['unique_patients'] = user_mapping['unique_patients'].values
        
        # Access pattern features
        features['action_encoded'] = self._encode_categorical('action', audit_data['action'])
        features['resource_encoded'] = self._encode_categorical('resource', audit_data['resource'])
        
        # IP and location features (simplified) - handle both formats
        ip_col = 'ip_address' if 'ip_address' in audit_data.columns else 'ipAddress'
        features['ip_encoded'] = self._encode_categorical('ip_address', audit_data[ip_col])
        
        # Session-based features
        features['session_duration'] = self._calculate_session_duration(audit_data)
        features['rapid_access'] = self._detect_rapid_access(audit_data)
        
        self.feature_names = features.columns.tolist()
        return features
    
    def _encode_categorical(self, column_name: str, data: pd.Series) -> pd.Series:
        """
        Encode categorical variables with label encoding
        """
        if column_name not in self.label_encoders:
            self.label_encoders[column_name] = LabelEncoder()
            return pd.Series(self.label_encoders[column_name].fit_transform(data))
        else:
            # Handle unseen categories
            known_categories = set(self.label_encoders[column_name].classes_)
            data_filled = data.apply(lambda x: x if x in known_categories else 'unknown')
            
            if 'unknown' not in known_categories:
                # Add 'unknown' category
                self.label_encoders[column_name].classes_ = np.append(
                    self.label_encoders[column_name].classes_, 'unknown'
                )
            
            return pd.Series(self.label_encoders[column_name].transform(data_filled))
    
    def _calculate_session_duration(self, audit_data: pd.DataFrame) -> pd.Series:
        """
        Calculate session duration for each access
        """
        # Use access_duration if available, otherwise use a default
        if 'access_duration' in audit_data.columns:
            return audit_data['access_duration']
        elif 'sessionDuration' in audit_data.columns:
            return audit_data['sessionDuration']
        else:
            # Fallback to placeholder values
            return pd.Series([np.random.normal(30, 10) for _ in range(len(audit_data))])
    
    def _detect_rapid_access(self, audit_data: pd.DataFrame) -> pd.Series:
        """
        Detect rapid successive access patterns
        """
        rapid_access = []
        for _, row in audit_data.iterrows():
            # Simplified rapid access detection
            rapid_access.append(0)  # Placeholder
        return pd.Series(rapid_access)
    
    def train(self, audit_data: pd.DataFrame) -> Dict[str, Any]:
        """
        Train the anomaly detection model
        """
        self.logger.info("Starting model training...")
        
        # Extract features
        features = self.extract_features(audit_data)
        
        # Scale features
        features_scaled = self.scaler.fit_transform(features)
        
        # Train model
        self.model.fit(features_scaled)
        self.is_trained = True
        
        # Calculate training metrics
        anomaly_scores = self.model.decision_function(features_scaled)
        predictions = self.model.predict(features_scaled)
        
        training_results = {
            'total_samples': len(features),
            'anomalies_detected': np.sum(predictions == -1),
            'anomaly_rate': np.sum(predictions == -1) / len(features),
            'mean_anomaly_score': np.mean(anomaly_scores),
            'feature_count': len(self.feature_names)
        }
        
        self.logger.info(f"Training completed: {training_results}")
        return training_results
    
    def predict(self, audit_data: pd.DataFrame) -> Tuple[np.ndarray, np.ndarray, List[Dict]]:
        """
        Predict anomalies in new audit data
        """
        if not self.is_trained:
            raise ValueError("Model must be trained before making predictions")
        
        # Extract features
        features = self.extract_features(audit_data)
        
        # Scale features
        features_scaled = self.scaler.transform(features)
        
        # Make predictions
        predictions = self.model.predict(features_scaled)
        anomaly_scores = self.model.decision_function(features_scaled)
        
        # Generate explanations for anomalies
        explanations = []
        for i, (pred, score) in enumerate(zip(predictions, anomaly_scores)):
            if pred == -1:  # Anomaly detected
                explanation = self._generate_explanation(features.iloc[i], score)
                explanations.append(explanation)
            else:
                explanations.append({'is_anomaly': False, 'explanation': 'Normal access pattern'})
        
        return predictions, anomaly_scores, explanations
    
    def _generate_explanation(self, feature_row: pd.Series, anomaly_score: float) -> Dict[str, Any]:
        """
        Generate human-readable explanation for anomaly detection
        """
        explanation = {
            'is_anomaly': True,
            'anomaly_score': float(anomaly_score),
            'risk_level': self._calculate_risk_level(anomaly_score),
            'factors': []
        }
        
        # Analyze key factors contributing to anomaly
        if feature_row['is_night_shift'] == 1:
            explanation['factors'].append('Access during night shift hours')
        
        if feature_row['is_weekend'] == 1:
            explanation['factors'].append('Access during weekend')
        
        if feature_row['access_frequency'] > 100:  # Threshold
            explanation['factors'].append('High access frequency for user')
        
        if feature_row['unique_patients'] > 50:  # Threshold
            explanation['factors'].append('Access to unusually high number of patients')
        
        # Generate summary explanation
        if explanation['factors']:
            explanation['explanation'] = f"Anomalous access detected due to: {', '.join(explanation['factors'])}"
        else:
            explanation['explanation'] = "Anomalous access pattern detected based on statistical analysis"
        
        return explanation
    
    def _calculate_risk_level(self, anomaly_score: float) -> str:
        """
        Calculate risk level based on anomaly score
        """
        if anomaly_score < -0.5:
            return 'HIGH'
        elif anomaly_score < -0.2:
            return 'MEDIUM'
        else:
            return 'LOW'
    
    def save_model(self, filepath: str):
        """
        Save trained model to disk
        """
        if not self.is_trained:
            raise ValueError("Model must be trained before saving")
        
        model_data = {
            'model': self.model,
            'scaler': self.scaler,
            'label_encoders': self.label_encoders,
            'feature_names': self.feature_names,
            'contamination': self.contamination
        }
        
        joblib.dump(model_data, filepath)
        self.logger.info(f"Model saved to {filepath}")
    
    def load_model(self, filepath: str):
        """
        Load trained model from disk
        """
        model_data = joblib.load(filepath)
        
        self.model = model_data['model']
        self.scaler = model_data['scaler']
        self.label_encoders = model_data['label_encoders']
        self.feature_names = model_data['feature_names']
        self.contamination = model_data['contamination']
        self.is_trained = True
        
        self.logger.info(f"Model loaded from {filepath}")