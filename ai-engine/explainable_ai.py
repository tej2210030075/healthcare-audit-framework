import shap
import numpy as np
try:
    import lime
    import lime.tabular
    LIME_AVAILABLE = True
except ImportError:
    LIME_AVAILABLE = False
    print("Warning: LIME not available, using SHAP only")
import pandas as pd
from typing import Dict, List, Any, Tuple
import matplotlib.pyplot as plt
import json
from datetime import datetime

class ExplainableAI:
    """
    Explainable AI module for providing transparency in anomaly detection decisions
    """
    
    def __init__(self, model, feature_names: List[str], training_data: np.ndarray):
        self.model = model
        self.feature_names = feature_names
        self.training_data = training_data
        
        # Initialize SHAP explainer
        self.shap_explainer = shap.Explainer(
            self.model.decision_function, 
            training_data
        )
        
        # Initialize LIME explainer if available
        if LIME_AVAILABLE:
            self.lime_explainer = lime.tabular.LimeTabularExplainer(
                training_data,
                feature_names=feature_names,
                class_names=['Normal', 'Anomaly'],
                mode='regression'
            )
        else:
            self.lime_explainer = None
    
    def explain_prediction(self, instance: np.ndarray, method: str = 'both') -> Dict[str, Any]:
        """
        Generate explanation for a single prediction
        
        Args:
            instance: Single data instance to explain
            method: 'shap', 'lime', or 'both'
        
        Returns:
            Dictionary containing explanations
        """
        explanations = {
            'timestamp': datetime.now().isoformat(),
            'prediction_score': float(self.model.decision_function([instance])[0]),
            'is_anomaly': self.model.predict([instance])[0] == -1
        }
        
        if method in ['shap', 'both']:
            explanations['shap'] = self._generate_shap_explanation(instance)
        
        if method in ['lime', 'both'] and LIME_AVAILABLE and self.lime_explainer:
            explanations['lime'] = self._generate_lime_explanation(instance)
        
        # Generate human-readable summary
        explanations['summary'] = self._generate_summary(explanations)
        
        return explanations
    
    def _generate_shap_explanation(self, instance: np.ndarray) -> Dict[str, Any]:
        """
        Generate SHAP-based explanation
        """
        # Calculate SHAP values
        shap_values = self.shap_explainer([instance])
        
        # Get feature contributions
        feature_contributions = []
        for i, (feature, value, shap_val) in enumerate(
            zip(self.feature_names, instance, shap_values.values[0])
        ):
            feature_contributions.append({
                'feature': feature,
                'value': float(value),
                'shap_value': float(shap_val),
                'contribution': 'positive' if shap_val > 0 else 'negative',
                'importance': abs(float(shap_val))
            })
        
        # Sort by importance
        feature_contributions.sort(key=lambda x: x['importance'], reverse=True)
        
        return {
            'method': 'SHAP',
            'base_value': float(shap_values.base_values[0]),
            'prediction': float(shap_values.base_values[0] + sum(shap_values.values[0])),
            'feature_contributions': feature_contributions[:10],  # Top 10 features
            'total_contribution': float(sum(shap_values.values[0]))
        }
    
    def _generate_lime_explanation(self, instance: np.ndarray) -> Dict[str, Any]:
        """
        Generate LIME-based explanation
        """
        # Generate LIME explanation
        lime_exp = self.lime_explainer.explain_instance(
            instance,
            self.model.decision_function,
            num_features=10
        )
        
        # Extract feature contributions
        feature_contributions = []
        for feature_idx, contribution in lime_exp.as_list():
            feature_name = self.feature_names[feature_idx] if isinstance(feature_idx, int) else feature_idx
            feature_contributions.append({
                'feature': feature_name,
                'contribution': float(contribution),
                'direction': 'increases_anomaly' if contribution > 0 else 'decreases_anomaly',
                'importance': abs(float(contribution))
            })
        
        return {
            'method': 'LIME',
            'score': float(lime_exp.score),
            'intercept': float(lime_exp.intercept[0]) if hasattr(lime_exp, 'intercept') else 0.0,
            'feature_contributions': feature_contributions,
            'local_prediction': float(lime_exp.local_pred[0]) if hasattr(lime_exp, 'local_pred') else None
        }
    
    def _generate_summary(self, explanations: Dict[str, Any]) -> Dict[str, Any]:
        """
        Generate human-readable summary of explanations
        """
        summary = {
            'decision': 'ANOMALY DETECTED' if explanations['is_anomaly'] else 'NORMAL ACCESS',
            'confidence': self._calculate_confidence(explanations['prediction_score']),
            'key_factors': [],
            'recommendation': ''
        }
        
        # Extract key factors from SHAP if available
        if 'shap' in explanations:
            top_factors = explanations['shap']['feature_contributions'][:3]
            for factor in top_factors:
                if factor['importance'] > 0.1:  # Threshold for significance
                    summary['key_factors'].append({
                        'factor': factor['feature'],
                        'impact': factor['contribution'],
                        'description': self._get_factor_description(factor['feature'], factor['value'])
                    })
        
        # Generate recommendation
        if explanations['is_anomaly']:
            risk_level = self._assess_risk_level(explanations['prediction_score'])
            summary['recommendation'] = self._generate_recommendation(risk_level, summary['key_factors'])
        else:
            summary['recommendation'] = 'Access pattern appears normal. Continue monitoring.'
        
        return summary
    
    def _calculate_confidence(self, prediction_score: float) -> str:
        """
        Calculate confidence level based on prediction score
        """
        abs_score = abs(prediction_score)
        if abs_score > 0.5:
            return 'HIGH'
        elif abs_score > 0.2:
            return 'MEDIUM'
        else:
            return 'LOW'
    
    def _assess_risk_level(self, prediction_score: float) -> str:
        """
        Assess risk level based on prediction score
        """
        if prediction_score < -0.6:
            return 'CRITICAL'
        elif prediction_score < -0.4:
            return 'HIGH'
        elif prediction_score < -0.2:
            return 'MEDIUM'
        else:
            return 'LOW'
    
    def _get_factor_description(self, feature_name: str, feature_value: float) -> str:
        """
        Generate human-readable description for feature
        """
        descriptions = {
            'hour_of_day': f'Access at hour {int(feature_value)}',
            'day_of_week': f'Access on day {int(feature_value)} of week',
            'is_weekend': 'Weekend access' if feature_value > 0.5 else 'Weekday access',
            'is_night_shift': 'Night shift access' if feature_value > 0.5 else 'Regular hours access',
            'access_frequency': f'User access frequency: {int(feature_value)}',
            'unique_patients': f'Unique patients accessed: {int(feature_value)}',
            'session_duration': f'Session duration: {feature_value:.1f} minutes'
        }
        
        return descriptions.get(feature_name, f'{feature_name}: {feature_value}')
    
    def _generate_recommendation(self, risk_level: str, key_factors: List[Dict]) -> str:
        """
        Generate actionable recommendations based on risk level and factors
        """
        recommendations = {
            'CRITICAL': 'IMMEDIATE ACTION REQUIRED: Investigate this access immediately. Consider temporarily suspending user access pending investigation.',
            'HIGH': 'HIGH PRIORITY: Review this access within 1 hour. Verify user identity and access justification.',
            'MEDIUM': 'MEDIUM PRIORITY: Review this access within 24 hours. Document findings.',
            'LOW': 'LOW PRIORITY: Monitor user for patterns. Review during next audit cycle.'
        }
        
        base_recommendation = recommendations.get(risk_level, 'Review access as needed.')
        
        # Add specific recommendations based on key factors
        specific_recommendations = []
        for factor in key_factors:
            if 'night_shift' in factor['factor'].lower():
                specific_recommendations.append('Verify night shift authorization.')
            elif 'weekend' in factor['factor'].lower():
                specific_recommendations.append('Confirm weekend access necessity.')
            elif 'frequency' in factor['factor'].lower():
                specific_recommendations.append('Review user access patterns for potential abuse.')
        
        if specific_recommendations:
            return f"{base_recommendation} Specific actions: {' '.join(specific_recommendations)}"
        
        return base_recommendation
    
    def generate_global_explanations(self, sample_data: np.ndarray, max_samples: int = 100) -> Dict[str, Any]:
        """
        Generate global explanations for model behavior
        """
        # Limit sample size for performance
        if len(sample_data) > max_samples:
            indices = np.random.choice(len(sample_data), max_samples, replace=False)
            sample_data = sample_data[indices]
        
        # Calculate SHAP values for sample
        shap_values = self.shap_explainer(sample_data)
        
        # Calculate feature importance
        feature_importance = np.abs(shap_values.values).mean(axis=0)
        
        global_explanations = {
            'timestamp': datetime.now().isoformat(),
            'sample_size': len(sample_data),
            'feature_importance': [
                {
                    'feature': feature_name,
                    'importance': float(importance),
                    'rank': rank + 1
                }
                for rank, (feature_name, importance) in enumerate(
                    sorted(zip(self.feature_names, feature_importance), 
                          key=lambda x: x[1], reverse=True)
                )
            ],
            'model_insights': self._generate_model_insights(shap_values)
        }
        
        return global_explanations
    
    def _generate_model_insights(self, shap_values) -> Dict[str, Any]:
        """
        Generate insights about overall model behavior
        """
        insights = {
            'most_important_features': [],
            'feature_interactions': [],
            'model_behavior': ''
        }
        
        # Identify most important features
        mean_abs_shap = np.abs(shap_values.values).mean(axis=0)
        top_features_idx = np.argsort(mean_abs_shap)[-5:][::-1]
        
        for idx in top_features_idx:
            insights['most_important_features'].append({
                'feature': self.feature_names[idx],
                'average_impact': float(mean_abs_shap[idx])
            })
        
        # Generate behavior description
        insights['model_behavior'] = (
            f"The model primarily focuses on {self.feature_names[top_features_idx[0]]} "
            f"and {self.feature_names[top_features_idx[1]]} when detecting anomalies. "
            f"These features show the highest average impact on predictions."
        )
        
        return insights