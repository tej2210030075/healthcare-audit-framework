#!/usr/bin/env python3
"""
AI Model Training Script for EHR Audit System
Generates synthetic training data and trains anomaly detection models
"""

import numpy as np
import pandas as pd
from datetime import datetime, timedelta
import random
import json
import requests
import sys
import os

# Add current directory to path for imports
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from anomaly_detector import EHRAnomalyDetector

def generate_training_data(num_samples=1000):
    """
    Generate synthetic EHR access data for training
    """
    print("🔄 Generating synthetic training data...")
    
    # Define realistic parameters
    departments = ['Emergency', 'Cardiology', 'Neurology', 'Pediatrics', 'Surgery', 'ICU', 'Radiology']
    roles = ['Doctor', 'Nurse', 'Technician', 'Administrator', 'Resident']
    access_types = ['View', 'Edit', 'Create', 'Delete', 'Print', 'Export']
    
    data = []
    base_time = datetime.now() - timedelta(days=30)
    
    for i in range(num_samples):
        # Generate timestamp (last 30 days)
        timestamp = base_time + timedelta(
            days=random.randint(0, 30),
            hours=random.randint(0, 23),
            minutes=random.randint(0, 59)
        )
        
        # Extract time features
        hour_of_day = timestamp.hour
        day_of_week = timestamp.weekday()
        is_weekend = 1 if day_of_week >= 5 else 0
        is_night_shift = 1 if hour_of_day < 6 or hour_of_day > 22 else 0
        
        # Generate user behavior patterns
        user_id = f"user_{random.randint(1, 100)}"
        department = random.choice(departments)
        role = random.choice(roles)
        access_type = random.choice(access_types)
        
        # Generate realistic access patterns
        if role == 'Doctor':
            access_frequency = random.randint(10, 50)  # Doctors access more frequently
            session_duration = random.uniform(5, 30)   # 5-30 minutes
            unique_patients = random.randint(5, 20)
        elif role == 'Nurse':
            access_frequency = random.randint(15, 40)
            session_duration = random.uniform(3, 15)
            unique_patients = random.randint(3, 15)
        else:
            access_frequency = random.randint(1, 15)
            session_duration = random.uniform(1, 10)
            unique_patients = random.randint(1, 8)
        
        # Add some anomalous patterns (10% of data)
        is_anomaly = random.random() < 0.1
        if is_anomaly:
            # Create anomalous patterns
            if random.random() < 0.3:  # Unusual time access
                hour_of_day = random.choice([2, 3, 4])  # Very late night
                is_night_shift = 1
            elif random.random() < 0.3:  # Excessive access
                access_frequency = random.randint(100, 200)
                unique_patients = random.randint(50, 100)
            elif random.random() < 0.3:  # Very long sessions
                session_duration = random.uniform(60, 180)  # 1-3 hours
            else:  # Weekend access by non-essential roles
                if role not in ['Doctor', 'Nurse']:
                    is_weekend = 1
                    day_of_week = random.choice([5, 6])
        
        # Additional features
        failed_attempts = random.randint(0, 3) if not is_anomaly else random.randint(5, 15)
        data_volume_mb = random.uniform(0.1, 10) if not is_anomaly else random.uniform(50, 500)
        
        record = {
            'timestamp': timestamp,  # Keep as datetime object
            'userId': user_id,
            'patientId': f"patient_{random.randint(1, 1000)}",
            'action': access_type,
            'resource': f"{department}_records",
            'department': department,
            'role': role,
            'sessionDuration': session_duration,
            'ipAddress': f"192.168.1.{random.randint(1, 254)}",
            'userAgent': 'EHR-System/1.0',
            'is_anomaly': 1 if is_anomaly else 0
        }
        
        data.append(record)
    
    df = pd.DataFrame(data)
    print(f"✅ Generated {len(df)} training samples")
    print(f"   - Normal samples: {len(df[df['is_anomaly'] == 0])}")
    print(f"   - Anomalous samples: {len(df[df['is_anomaly'] == 1])}")
    
    return df

def prepare_features(df):
    """
    Prepare data for training (the detector will extract features)
    """
    print("🔄 Preparing data for training...")
    
    # The EHRAnomalyDetector will extract features from the raw data
    y = df['is_anomaly'].values  # Labels for evaluation
    
    print(f"✅ Prepared training data: {len(df)} samples")
    print(f"   - Columns: {list(df.columns)}")
    
    return df, y

def train_models(df):
    """
    Train anomaly detection models
    """
    print("🔄 Training anomaly detection models...")
    
    # Initialize detector
    detector = EHRAnomalyDetector()
    
    # Train models with the full dataframe
    training_result = detector.train(df)
    
    print("✅ Models trained successfully!")
    print(f"   - Training result: {training_result}")
    return detector

def evaluate_model(detector, X, y_true):
    """
    Evaluate model performance
    """
    print("🔄 Evaluating model performance...")
    
    # Get predictions
    predictions = detector.predict(X)
    anomaly_scores = detector.get_anomaly_scores(X)
    
    # Calculate metrics
    true_positives = np.sum((predictions == -1) & (y_true == 1))
    false_positives = np.sum((predictions == -1) & (y_true == 0))
    true_negatives = np.sum((predictions == 1) & (y_true == 0))
    false_negatives = np.sum((predictions == 1) & (y_true == 1))
    
    precision = true_positives / (true_positives + false_positives) if (true_positives + false_positives) > 0 else 0
    recall = true_positives / (true_positives + false_negatives) if (true_positives + false_negatives) > 0 else 0
    f1_score = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
    accuracy = (true_positives + true_negatives) / len(y_true)
    
    print("📊 Model Performance Metrics:")
    print(f"   - Accuracy: {accuracy:.3f}")
    print(f"   - Precision: {precision:.3f}")
    print(f"   - Recall: {recall:.3f}")
    print(f"   - F1-Score: {f1_score:.3f}")
    print(f"   - True Positives: {true_positives}")
    print(f"   - False Positives: {false_positives}")
    print(f"   - True Negatives: {true_negatives}")
    print(f"   - False Negatives: {false_negatives}")
    
    return {
        'accuracy': accuracy,
        'precision': precision,
        'recall': recall,
        'f1_score': f1_score,
        'confusion_matrix': {
            'tp': int(true_positives),
            'fp': int(false_positives),
            'tn': int(true_negatives),
            'fn': int(false_negatives)
        }
    }

def test_api_integration():
    """
    Test integration with AI Engine API
    """
    print("🔄 Testing API integration...")
    
    try:
        # Test health endpoint
        response = requests.get('http://localhost:8000/health', timeout=5)
        if response.status_code == 200:
            print("✅ AI Engine API is responding")
            
            # Test metrics endpoint
            metrics_response = requests.get('http://localhost:8000/metrics', timeout=5)
            if metrics_response.status_code == 200:
                metrics = metrics_response.json()
                print(f"✅ Model metrics updated:")
                print(f"   - Model trained: {metrics.get('model_trained', False)}")
                print(f"   - Feature count: {metrics.get('feature_count', 0)}")
                return True
            else:
                print("⚠️ Metrics endpoint not responding")
                return False
        else:
            print("❌ AI Engine API not responding")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ API connection failed: {e}")
        return False

def save_training_data(df, filename='training_data.csv'):
    """
    Save training data for future reference
    """
    filepath = os.path.join(os.path.dirname(__file__), filename)
    df.to_csv(filepath, index=False)
    print(f"💾 Training data saved to: {filepath}")

def main():
    """
    Main training pipeline
    """
    print("🚀 Starting AI Model Training Pipeline")
    print("=" * 60)
    
    try:
        # Step 1: Generate training data
        df = generate_training_data(num_samples=2000)
        
        # Step 2: Prepare features
        training_df, y = prepare_features(df)
        
        # Step 3: Train models
        detector = train_models(training_df)
        
        # Step 4: Evaluate performance (we'll need to extract features for evaluation)
        X = detector.extract_features(training_df)
        metrics = evaluate_model(detector, X.values, y)
        
        # Step 5: Save training data
        save_training_data(df)
        
        # Step 6: Test API integration
        api_working = test_api_integration()
        
        print("\n" + "=" * 60)
        print("🎉 Training Pipeline Complete!")
        print("=" * 60)
        
        print("\n📋 Summary:")
        print(f"   ✅ Training samples: {len(df)}")
        print(f"   ✅ Features: {X.shape[1] if hasattr(X, 'shape') else 'N/A'}")
        print(f"   ✅ Model accuracy: {metrics['accuracy']:.3f}")
        print(f"   ✅ API integration: {'Working' if api_working else 'Needs attention'}")
        
        print("\n🔗 Next Steps:")
        print("   1. AI Engine is now trained and ready")
        print("   2. Test anomaly detection: POST /analyze")
        print("   3. Get explanations: POST /explain")
        print("   4. View API docs: http://localhost:8000/docs")
        
        return True
        
    except Exception as e:
        print(f"\n❌ Training failed: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)