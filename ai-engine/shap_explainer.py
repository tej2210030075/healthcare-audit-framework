import shap
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
import plotly.graph_objects as go
import plotly.express as px
from plotly.subplots import make_subplots
import json
import base64
from io import BytesIO
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
import xgboost as xgb
import lightgbm as lgb
import logging
from typing import Dict, List, Tuple, Any, Optional
import warnings
warnings.filterwarnings('ignore')

logger = logging.getLogger(__name__)

class SHAPExplainer:
    """
    SHAP-based Explainable AI for EHR Audit Anomaly Detection
    Provides comprehensive explanations for anomaly detection decisions
    """
    
    def __init__(self):
        self.model = None
        self.explainer = None
        self.scaler = StandardScaler()
        self.label_encoders = {}
        self.feature_names = []
        self.background_data = None
        self.is_trained = False
        
        # Initialize SHAP
        shap.initjs()
        
    def prepare_features(self, data: pd.DataFrame) -> pd.DataFrame:
        """
        Prepare and engineer features for anomaly detection
        """
        try:
            df = data.copy()
            
            # Convert timestamp to datetime if it's a string
            if 'timestamp' in df.columns:
                df['timestamp'] = pd.to_datetime(df['timestamp'])
                
                # Extract time-based features
                df['hour_of_day'] = df['timestamp'].dt.hour
                df['day_of_week'] = df['timestamp'].dt.dayofweek
                df['is_weekend'] = df['day_of_week'].isin([5, 6]).astype(int)
                df['is_night_shift'] = ((df['hour_of_day'] >= 22) | (df['hour_of_day'] <= 6)).astype(int)
                df['is_business_hours'] = ((df['hour_of_day'] >= 8) & (df['hour_of_day'] <= 17)).astype(int)
                
                # Remove original timestamp
                df = df.drop('timestamp', axis=1)
            
            # Encode categorical variables
            categorical_columns = ['action', 'resource', 'ehr_system', 'department', 'user_id', 'patient_id']
            
            for col in categorical_columns:
                if col in df.columns:
                    if col not in self.label_encoders:
                        self.label_encoders[col] = LabelEncoder()
                        df[f'{col}_encoded'] = self.label_encoders[col].fit_transform(df[col].astype(str))
                    else:
                        # Handle unseen categories
                        try:
                            df[f'{col}_encoded'] = self.label_encoders[col].transform(df[col].astype(str))
                        except ValueError:
                            # For unseen categories, assign a default value
                            df[f'{col}_encoded'] = 0
                    
                    # Drop original categorical column
                    df = df.drop(col, axis=1)
            
            # Create user behavior features
            if 'user_id_encoded' in df.columns:
                user_stats = df.groupby('user_id_encoded').agg({
                    'patient_id_encoded': 'nunique',  # unique patients accessed
                    'action_encoded': 'count'  # total actions
                }).rename(columns={
                    'patient_id_encoded': 'unique_patients_accessed',
                    'action_encoded': 'total_actions'
                })
                
                df = df.merge(user_stats, left_on='user_id_encoded', right_index=True, how='left')
            
            # Create patient access frequency features
            if 'patient_id_encoded' in df.columns:
                patient_stats = df.groupby('patient_id_encoded').agg({
                    'user_id_encoded': 'nunique',  # unique users accessing
                    'action_encoded': 'count'  # total accesses
                }).rename(columns={
                    'user_id_encoded': 'unique_users_accessing',
                    'action_encoded': 'total_patient_accesses'
                })
                
                df = df.merge(patient_stats, left_on='patient_id_encoded', right_index=True, how='left')
            
            # Handle missing values
            df = df.fillna(0)
            
            # Store feature names
            self.feature_names = df.columns.tolist()
            
            return df
            
        except Exception as e:
            logger.error(f"Error in feature preparation: {str(e)}")
            raise
    
    def train_model(self, data: pd.DataFrame, model_type: str = 'isolation_forest') -> Dict[str, Any]:
        """
        Train anomaly detection model with SHAP explainability
        """
        try:
            # Prepare features
            X = self.prepare_features(data)
            
            # Scale features
            X_scaled = self.scaler.fit_transform(X)
            X_scaled_df = pd.DataFrame(X_scaled, columns=X.columns)
            
            # Store background data for SHAP
            self.background_data = X_scaled_df.sample(min(100, len(X_scaled_df)))
            
            if model_type == 'isolation_forest':
                self.model = IsolationForest(
                    contamination=0.1,
                    random_state=42,
                    n_estimators=100
                )
                self.model.fit(X_scaled)
                
                # Create SHAP explainer for Isolation Forest
                self.explainer = shap.Explainer(
                    self.model.decision_function,
                    self.background_data
                )
                
            elif model_type == 'xgboost':
                # For XGBoost, we need labels (simulate anomalies)
                isolation_model = IsolationForest(contamination=0.1, random_state=42)
                anomaly_labels = isolation_model.fit_predict(X_scaled)
                y = (anomaly_labels == -1).astype(int)  # 1 for anomaly, 0 for normal
                
                X_train, X_test, y_train, y_test = train_test_split(
                    X_scaled_df, y, test_size=0.2, random_state=42
                )
                
                self.model = xgb.XGBClassifier(
                    random_state=42,
                    eval_metric='logloss'
                )
                self.model.fit(X_train, y_train)
                
                # Create SHAP explainer for XGBoost
                self.explainer = shap.TreeExplainer(self.model)
                
            elif model_type == 'lightgbm':
                # Similar to XGBoost
                isolation_model = IsolationForest(contamination=0.1, random_state=42)
                anomaly_labels = isolation_model.fit_predict(X_scaled)
                y = (anomaly_labels == -1).astype(int)
                
                X_train, X_test, y_train, y_test = train_test_split(
                    X_scaled_df, y, test_size=0.2, random_state=42
                )
                
                self.model = lgb.LGBMClassifier(
                    random_state=42,
                    verbose=-1
                )
                self.model.fit(X_train, y_train)
                
                # Create SHAP explainer for LightGBM
                self.explainer = shap.TreeExplainer(self.model)
            
            self.is_trained = True
            
            return {
                'model_type': model_type,
                'feature_count': len(self.feature_names),
                'training_samples': len(X),
                'status': 'trained'
            }
            
        except Exception as e:
            logger.error(f"Error in model training: {str(e)}")
            raise
    
    def explain_prediction(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Generate SHAP-based explanation for a single prediction
        """
        try:
            if not self.is_trained:
                raise ValueError("Model not trained. Call train_model first.")
            
            # Convert single data point to DataFrame
            df = pd.DataFrame([data])
            
            # Prepare features
            X = self.prepare_features(df)
            
            # Scale features
            X_scaled = self.scaler.transform(X)
            X_scaled_df = pd.DataFrame(X_scaled, columns=X.columns)
            
            # Get prediction
            if hasattr(self.model, 'decision_function'):
                anomaly_score = self.model.decision_function(X_scaled)[0]
                is_anomaly = anomaly_score < 0
                confidence = abs(anomaly_score)
            else:
                prediction_proba = self.model.predict_proba(X_scaled)[0]
                is_anomaly = prediction_proba[1] > 0.5
                confidence = prediction_proba[1]
                anomaly_score = prediction_proba[1]
            
            # Generate SHAP values
            shap_values = self.explainer(X_scaled_df)
            
            # Extract SHAP values for the prediction
            if hasattr(shap_values, 'values'):
                if len(shap_values.values.shape) == 3:  # Multi-class
                    feature_impacts = shap_values.values[0, :, 1]  # Anomaly class
                else:
                    feature_impacts = shap_values.values[0]
            else:
                feature_impacts = shap_values[0]
            
            # Create feature importance ranking
            feature_importance = []
            for i, (feature, impact) in enumerate(zip(self.feature_names, feature_impacts)):
                feature_importance.append({
                    'feature': feature,
                    'shap_value': float(impact),
                    'feature_value': float(X_scaled_df.iloc[0, i]),
                    'abs_impact': abs(float(impact)),
                    'direction': 'increases_anomaly' if impact > 0 else 'decreases_anomaly'
                })
            
            # Sort by absolute impact
            feature_importance.sort(key=lambda x: x['abs_impact'], reverse=True)
            
            # Generate explanation text
            explanation_text = self._generate_explanation_text(
                feature_importance[:5], is_anomaly, confidence
            )
            
            # Risk level assessment
            risk_level = self._assess_risk_level(confidence, is_anomaly)
            
            return {
                'is_anomaly': bool(is_anomaly),
                'anomaly_score': float(anomaly_score),
                'confidence': float(confidence),
                'risk_level': risk_level,
                'explanation': explanation_text,
                'feature_importance': feature_importance[:10],  # Top 10 features
                'shap_summary': {
                    'base_value': float(shap_values.base_values[0]) if hasattr(shap_values, 'base_values') else 0.0,
                    'total_impact': float(sum(feature_impacts)),
                    'top_positive_features': [f for f in feature_importance if f['shap_value'] > 0][:3],
                    'top_negative_features': [f for f in feature_importance if f['shap_value'] < 0][:3]
                }
            }
            
        except Exception as e:
            logger.error(f"Error in explanation generation: {str(e)}")
            raise
    
    def generate_global_explanations(self) -> Dict[str, Any]:
        """
        Generate global model explanations using SHAP
        """
        try:
            if not self.is_trained or self.background_data is None:
                raise ValueError("Model not trained or background data not available")
            
            # Generate SHAP values for background data
            shap_values = self.explainer(self.background_data)
            
            # Extract SHAP values
            if hasattr(shap_values, 'values'):
                if len(shap_values.values.shape) == 3:  # Multi-class
                    values = shap_values.values[:, :, 1]  # Anomaly class
                else:
                    values = shap_values.values
            else:
                values = shap_values
            
            # Calculate feature importance
            feature_importance = np.abs(values).mean(axis=0)
            
            # Create global feature importance
            global_importance = []
            for i, (feature, importance) in enumerate(zip(self.feature_names, feature_importance)):
                global_importance.append({
                    'feature': feature,
                    'importance': float(importance),
                    'mean_shap_value': float(values[:, i].mean()),
                    'std_shap_value': float(values[:, i].std())
                })
            
            # Sort by importance
            global_importance.sort(key=lambda x: x['importance'], reverse=True)
            
            # Generate summary statistics
            summary_stats = {
                'total_features': len(self.feature_names),
                'most_important_feature': global_importance[0]['feature'],
                'feature_importance_distribution': {
                    'mean': float(feature_importance.mean()),
                    'std': float(feature_importance.std()),
                    'min': float(feature_importance.min()),
                    'max': float(feature_importance.max())
                }
            }
            
            return {
                'global_feature_importance': global_importance,
                'summary_statistics': summary_stats,
                'model_behavior': self._generate_model_behavior_insights(global_importance),
                'feature_interactions': self._analyze_feature_interactions(values)
            }
            
        except Exception as e:
            logger.error(f"Error in global explanation generation: {str(e)}")
            raise
    
    def create_shap_plots(self, data: Dict[str, Any]) -> Dict[str, str]:
        """
        Create SHAP visualization plots and return as base64 encoded images
        """
        try:
            # Convert single data point to DataFrame
            df = pd.DataFrame([data])
            X = self.prepare_features(df)
            X_scaled = self.scaler.transform(X)
            X_scaled_df = pd.DataFrame(X_scaled, columns=X.columns)
            
            # Generate SHAP values
            shap_values = self.explainer(X_scaled_df)
            
            plots = {}
            
            # 1. Waterfall plot
            fig, ax = plt.subplots(figsize=(10, 6))
            shap.plots.waterfall(shap_values[0], show=False)
            plt.tight_layout()
            plots['waterfall'] = self._fig_to_base64(fig)
            plt.close(fig)
            
            # 2. Force plot (as matplotlib)
            fig, ax = plt.subplots(figsize=(12, 4))
            shap.plots.force(shap_values[0], show=False, matplotlib=True)
            plt.tight_layout()
            plots['force'] = self._fig_to_base64(fig)
            plt.close(fig)
            
            # 3. Bar plot of feature importance
            fig, ax = plt.subplots(figsize=(10, 6))
            shap.plots.bar(shap_values[0], show=False)
            plt.tight_layout()
            plots['bar'] = self._fig_to_base64(fig)
            plt.close(fig)
            
            return plots
            
        except Exception as e:
            logger.error(f"Error creating SHAP plots: {str(e)}")
            return {}
    
    def _generate_explanation_text(self, top_features: List[Dict], is_anomaly: bool, confidence: float) -> str:
        """
        Generate human-readable explanation text
        """
        if is_anomaly:
            explanation = f"This access pattern is flagged as ANOMALOUS with {confidence:.2%} confidence. "
        else:
            explanation = f"This access pattern appears NORMAL with {confidence:.2%} confidence. "
        
        if top_features:
            explanation += "Key factors influencing this decision:\n"
            for i, feature in enumerate(top_features[:3], 1):
                feature_name = self._humanize_feature_name(feature['feature'])
                impact_direction = "increases" if feature['shap_value'] > 0 else "decreases"
                explanation += f"{i}. {feature_name} {impact_direction} anomaly likelihood (impact: {feature['shap_value']:.3f})\n"
        
        return explanation
    
    def _assess_risk_level(self, confidence: float, is_anomaly: bool) -> str:
        """
        Assess risk level based on confidence and anomaly status
        """
        if not is_anomaly:
            return 'LOW'
        
        if confidence >= 0.8:
            return 'CRITICAL'
        elif confidence >= 0.6:
            return 'HIGH'
        elif confidence >= 0.4:
            return 'MEDIUM'
        else:
            return 'LOW'
    
    def _humanize_feature_name(self, feature_name: str) -> str:
        """
        Convert technical feature names to human-readable format
        """
        name_mapping = {
            'hour_of_day': 'Time of access',
            'day_of_week': 'Day of week',
            'is_weekend': 'Weekend access',
            'is_night_shift': 'Night shift access',
            'is_business_hours': 'Business hours access',
            'action_encoded': 'Type of action',
            'resource_encoded': 'Resource accessed',
            'department_encoded': 'Department',
            'user_id_encoded': 'User identity',
            'patient_id_encoded': 'Patient identity',
            'unique_patients_accessed': 'Number of unique patients accessed',
            'total_actions': 'Total number of actions',
            'unique_users_accessing': 'Number of users accessing patient',
            'total_patient_accesses': 'Total patient access frequency'
        }
        
        return name_mapping.get(feature_name, feature_name.replace('_', ' ').title())
    
    def _generate_model_behavior_insights(self, global_importance: List[Dict]) -> str:
        """
        Generate insights about overall model behavior
        """
        top_features = global_importance[:5]
        
        insights = "The anomaly detection model primarily focuses on:\n"
        for i, feature in enumerate(top_features, 1):
            feature_name = self._humanize_feature_name(feature['feature'])
            insights += f"{i}. {feature_name} (importance: {feature['importance']:.3f})\n"
        
        insights += "\nThis suggests the model is most sensitive to temporal patterns, "
        insights += "user behavior variations, and access frequency anomalies."
        
        return insights
    
    def _analyze_feature_interactions(self, shap_values: np.ndarray) -> List[str]:
        """
        Analyze feature interactions from SHAP values
        """
        interactions = []
        
        # Simple correlation analysis between SHAP values
        correlations = np.corrcoef(shap_values.T)
        
        # Find strong correlations
        for i in range(len(self.feature_names)):
            for j in range(i+1, len(self.feature_names)):
                if abs(correlations[i, j]) > 0.5:
                    feature1 = self._humanize_feature_name(self.feature_names[i])
                    feature2 = self._humanize_feature_name(self.feature_names[j])
                    correlation_type = "positively" if correlations[i, j] > 0 else "negatively"
                    interactions.append(
                        f"{feature1} and {feature2} are {correlation_type} correlated "
                        f"in their impact on anomaly detection"
                    )
        
        return interactions[:5]  # Return top 5 interactions
    
    def _fig_to_base64(self, fig) -> str:
        """
        Convert matplotlib figure to base64 encoded string
        """
        buffer = BytesIO()
        fig.savefig(buffer, format='png', dpi=150, bbox_inches='tight')
        buffer.seek(0)
        image_base64 = base64.b64encode(buffer.getvalue()).decode()
        buffer.close()
        return f"data:image/png;base64,{image_base64}"