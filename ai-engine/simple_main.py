#!/usr/bin/env python3
"""
Simple AI Engine for Healthcare Audit Framework (Free Version)
No external APIs, no paid services - runs completely offline
"""

from flask import Flask, request, jsonify
import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
import json
import logging
from datetime import datetime, timedelta
import random

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)

class SimpleAnomalyDetector:
    def __init__(self):
        self.model = IsolationForest(contamination=0.1, random_state=42)
        self.scaler = StandardScaler()
        self.is_trained = False
        self.feature_names = [
            'hour_of_day', 'day_of_week', 'access_frequency', 
            'session_duration', 'records_accessed', 'department_risk'
        ]
        
    def extract_features(self, audit_data):
        """Extract features from audit entry for anomaly detection"""
        try:
            # Parse timestamp
            if isinstance(audit_data.get('timestamp'), str):
                timestamp = datetime.fromisoformat(audit_data['timestamp'].replace('Z', '+00:00'))
            else:
                timestamp = datetime.now()
            
            # Extract basic features
            features = {
                'hour_of_day': timestamp.hour,
                'day_of_week': timestamp.weekday(),
                'access_frequency': random.uniform(0.1, 1.0),  # Simulated
                'session_duration': random.uniform(5, 120),    # Simulated minutes
                'records_accessed': 1,
                'department_risk': self._get_department_risk(audit_data.get('department', 'Unknown'))
            }
            
            return [features[name] for name in self.feature_names]
            
        except Exception as e:
            logger.error(f"Feature extraction error: {e}")
            # Return default features if extraction fails
            return [12, 1, 0.5, 30, 1, 0.3]
    
    def _get_department_risk(self, department):
        """Assign risk scores to different departments"""
        risk_map = {
            'Emergency': 0.8,
            'ICU': 0.7,
            'Surgery': 0.6,
            'Cardiology': 0.4,
            'Pediatrics': 0.3,
            'Administration': 0.9,
            'IT': 0.8,
            'Unknown': 0.5
        }
        return risk_map.get(department, 0.5)
    
    def train(self, training_data):
        """Train the anomaly detection model"""
        try:
            if not training_data:
                # Create synthetic training data if none provided
                training_data = self._generate_synthetic_data()
            
            features = []
            for entry in training_data:
                features.append(self.extract_features(entry))
            
            X = np.array(features)
            X_scaled = self.scaler.fit_transform(X)
            self.model.fit(X_scaled)
            self.is_trained = True
            
            logger.info(f"Model trained with {len(training_data)} samples")
            return True
            
        except Exception as e:
            logger.error(f"Training error: {e}")
            return False
    
    def _generate_synthetic_data(self):
        """Generate synthetic training data for demo purposes"""
        synthetic_data = []
        departments = ['Emergency', 'ICU', 'Cardiology', 'Pediatrics', 'Administration']
        actions = ['VIEW_PATIENT', 'UPDATE_RECORD', 'CREATE_RECORD', 'DELETE_RECORD']
        
        for i in range(100):
            entry = {
                'timestamp': (datetime.now() - timedelta(days=random.randint(1, 30))).isoformat(),
                'department': random.choice(departments),
                'action': random.choice(actions),
                'userId': f'user_{i % 20}',
                'patientId': f'patient_{i % 50}'
            }
            synthetic_data.append(entry)
        
        return synthetic_data
    
    def predict(self, audit_entry):
        """Predict if an audit entry is anomalous"""
        try:
            if not self.is_trained:
                self.train([])  # Train with synthetic data
            
            features = self.extract_features(audit_entry)
            X = np.array([features])
            X_scaled = self.scaler.transform(X)
            
            # Get anomaly score (-1 for anomaly, 1 for normal)
            anomaly_score = self.model.decision_function(X_scaled)[0]
            is_anomaly = self.model.predict(X_scaled)[0] == -1
            
            # Convert to risk level
            risk_level = self._calculate_risk_level(anomaly_score, audit_entry)
            
            # Generate explanation
            explanation = self._generate_explanation(features, is_anomaly, audit_entry)
            
            return {
                'anomaly_score': float(anomaly_score),
                'is_anomaly': bool(is_anomaly),
                'risk_level': risk_level,
                'confidence': min(abs(anomaly_score) * 0.5 + 0.5, 1.0),
                'explanation': explanation,
                'risk_factors': self._identify_risk_factors(features, audit_entry)
            }
            
        except Exception as e:
            logger.error(f"Prediction error: {e}")
            return {
                'anomaly_score': 0.0,
                'is_anomaly': False,
                'risk_level': 'LOW',
                'confidence': 0.5,
                'explanation': 'Analysis unavailable',
                'risk_factors': []
            }
    
    def _calculate_risk_level(self, anomaly_score, audit_entry):
        """Calculate risk level based on anomaly score and context"""
        # Base risk from anomaly score
        if anomaly_score < -0.5:
            base_risk = 'CRITICAL'
        elif anomaly_score < -0.2:
            base_risk = 'HIGH'
        elif anomaly_score < 0.1:
            base_risk = 'MEDIUM'
        else:
            base_risk = 'LOW'
        
        # Adjust based on context
        action = audit_entry.get('action', '')
        department = audit_entry.get('department', '')
        
        if action in ['DELETE_RECORD', 'BULK_EXPORT'] or department == 'Administration':
            if base_risk == 'LOW':
                base_risk = 'MEDIUM'
            elif base_risk == 'MEDIUM':
                base_risk = 'HIGH'
        
        return base_risk
    
    def _generate_explanation(self, features, is_anomaly, audit_entry):
        """Generate human-readable explanation"""
        if not is_anomaly:
            return "Access pattern appears normal for user role and department"
        
        explanations = []
        
        # Check time-based anomalies
        hour = features[0]
        if hour < 6 or hour > 22:
            explanations.append("Access outside normal business hours")
        
        # Check department risk
        dept_risk = features[5]
        if dept_risk > 0.7:
            explanations.append("High-risk department access")
        
        # Check access frequency
        freq = features[2]
        if freq > 0.8:
            explanations.append("Unusually high access frequency")
        
        if not explanations:
            explanations.append("Unusual access pattern detected")
        
        return "; ".join(explanations)
    
    def _identify_risk_factors(self, features, audit_entry):
        """Identify specific risk factors"""
        risk_factors = []
        
        hour = features[0]
        if hour < 6 or hour > 22:
            risk_factors.append('after_hours_access')
        
        if audit_entry.get('action') in ['DELETE_RECORD', 'BULK_EXPORT']:
            risk_factors.append('high_risk_action')
        
        if audit_entry.get('department') in ['Administration', 'IT']:
            risk_factors.append('administrative_access')
        
        if features[2] > 0.8:  # access_frequency
            risk_factors.append('high_frequency_access')
        
        return risk_factors

# Initialize the detector
detector = SimpleAnomalyDetector()

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'AI Engine (Free Version)',
        'model_trained': detector.is_trained,
        'timestamp': datetime.now().isoformat()
    })

@app.route('/analyze', methods=['POST'])
def analyze_audit_entry():
    """Analyze a single audit entry for anomalies"""
    try:
        audit_entry = request.json
        if not audit_entry:
            return jsonify({'error': 'No audit entry provided'}), 400
        
        result = detector.predict(audit_entry)
        
        return jsonify({
            'success': True,
            'analysis': result,
            'timestamp': datetime.now().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Analysis error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/batch-analyze', methods=['POST'])
def batch_analyze():
    """Analyze multiple audit entries"""
    try:
        data = request.json
        entries = data.get('entries', [])
        
        if not entries:
            return jsonify({'error': 'No entries provided'}), 400
        
        results = []
        for entry in entries:
            analysis = detector.predict(entry)
            results.append({
                'entry_id': entry.get('_id', 'unknown'),
                'analysis': analysis
            })
        
        return jsonify({
            'success': True,
            'results': results,
            'total_analyzed': len(results),
            'timestamp': datetime.now().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Batch analysis error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/train', methods=['POST'])
def train_model():
    """Train the anomaly detection model"""
    try:
        data = request.json
        training_data = data.get('training_data', [])
        
        success = detector.train(training_data)
        
        return jsonify({
            'success': success,
            'message': 'Model trained successfully' if success else 'Training failed',
            'samples_used': len(training_data) if training_data else 100,
            'timestamp': datetime.now().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Training error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/metrics', methods=['GET'])
def get_metrics():
    """Get AI engine metrics"""
    return jsonify({
        'model_status': 'trained' if detector.is_trained else 'not_trained',
        'model_type': 'Isolation Forest',
        'features_used': len(detector.feature_names),
        'feature_names': detector.feature_names,
        'version': '1.0.0-free',
        'capabilities': [
            'anomaly_detection',
            'risk_scoring',
            'pattern_analysis',
            'offline_operation'
        ]
    })

@app.route('/explain/<entry_id>', methods=['GET'])
def explain_prediction(entry_id):
    """Get explanation for a specific prediction"""
    # This is a simplified explanation for demo purposes
    return jsonify({
        'entry_id': entry_id,
        'explanation': {
            'method': 'Isolation Forest',
            'factors': [
                'Access time patterns',
                'Department risk level',
                'User behavior history',
                'Action type risk'
            ],
            'interpretation': 'This prediction is based on statistical analysis of access patterns compared to normal behavior baselines.',
            'confidence_factors': [
                'Historical data availability',
                'Pattern consistency',
                'Feature reliability'
            ]
        }
    })

if __name__ == '__main__':
    print("🤖 Starting AI Engine (Free Version)")
    print("====================================")
    print("✅ No external APIs required")
    print("✅ No paid services needed")
    print("✅ Runs completely offline")
    print("🌐 Server: http://localhost:8000")
    
    # Auto-train with synthetic data on startup
    detector.train([])
    
    app.run(host='0.0.0.0', port=8000, debug=True)