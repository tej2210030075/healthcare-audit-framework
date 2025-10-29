#!/usr/bin/env python3
"""
Simple AI Model Training Script
Uses the AI Engine API to train models with sample data
"""

import requests
import json
import numpy as np
import pandas as pd
from datetime import datetime, timedelta
import random

def generate_sample_audit_data(num_samples=500):
    """Generate sample audit data in the correct format"""
    print(f"🔄 Generating {num_samples} sample audit records...")
    
    data = []
    base_time = datetime.now() - timedelta(days=7)
    
    for i in range(num_samples):
        timestamp = base_time + timedelta(
            days=random.randint(0, 7),
            hours=random.randint(0, 23),
            minutes=random.randint(0, 59)
        )
        
        # Create realistic audit record
        record = {
            "userId": f"user_{random.randint(1, 50)}",
            "patientId": f"patient_{random.randint(1, 200)}",
            "action": random.choice(["view", "edit", "create", "delete", "print"]),
            "resource": random.choice(["patient_record", "lab_results", "medications", "notes"]),
            "timestamp": timestamp.isoformat(),
            "sessionDuration": random.uniform(1, 30),  # minutes
            "ipAddress": f"192.168.1.{random.randint(1, 254)}",
            "userAgent": "EHR-System/1.0",
            "department": random.choice(["Emergency", "Cardiology", "Neurology", "ICU"]),
            "success": True
        }
        
        # Add some anomalous patterns (10% of data)
        if random.random() < 0.1:
            # Make it anomalous
            if random.random() < 0.5:
                record["sessionDuration"] = random.uniform(60, 180)  # Very long session
            else:
                record["timestamp"] = (base_time + timedelta(
                    days=random.randint(0, 7),
                    hours=random.choice([2, 3, 4])  # Very late night
                )).isoformat()
        
        data.append(record)
    
    print(f"✅ Generated {len(data)} audit records")
    return data

def test_ai_engine_health():
    """Test if AI Engine is running"""
    try:
        response = requests.get("http://localhost:8000/health", timeout=5)
        if response.status_code == 200:
            health_data = response.json()
            print("✅ AI Engine is healthy")
            print(f"   - Status: {health_data.get('status')}")
            print(f"   - Model trained: {health_data.get('model_trained', False)}")
            return True
        else:
            print(f"❌ AI Engine health check failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Cannot connect to AI Engine: {e}")
        return False

def send_training_data(audit_data):
    """Send training data to AI Engine"""
    print("🔄 Sending training data to AI Engine...")
    
    try:
        # Send data in batches to avoid overwhelming the API
        batch_size = 50
        total_sent = 0
        
        for i in range(0, len(audit_data), batch_size):
            batch = audit_data[i:i + batch_size]
            
            # Send batch for analysis (this will help train the model)
            for record in batch:
                try:
                    response = requests.post(
                        "http://localhost:8000/analyze",
                        json=record,
                        timeout=10
                    )
                    if response.status_code == 200:
                        total_sent += 1
                    elif response.status_code == 503:
                        print("⚠️ Model not trained yet, this is expected for first records")
                    else:
                        print(f"⚠️ Analysis failed for record: {response.status_code}")
                except Exception as e:
                    print(f"⚠️ Error sending record: {e}")
                    continue
            
            print(f"   Processed {min(i + batch_size, len(audit_data))}/{len(audit_data)} records")
        
        print(f"✅ Sent {total_sent} records to AI Engine")
        return total_sent > 0
        
    except Exception as e:
        print(f"❌ Failed to send training data: {e}")
        return False

def trigger_model_training():
    """Trigger model retraining"""
    print("🔄 Triggering model training...")
    
    try:
        # Try to trigger retraining (may require authentication)
        response = requests.post(
            "http://localhost:8000/retrain",
            json={},
            timeout=30
        )
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Model training completed successfully")
            print(f"   - Result: {result}")
            return True
        elif response.status_code == 401:
            print("⚠️ Training endpoint requires authentication")
            return False
        else:
            print(f"⚠️ Training request failed: {response.status_code}")
            print(f"   Response: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Training request failed: {e}")
        return False

def test_trained_model():
    """Test the trained model with sample data"""
    print("🔄 Testing trained model...")
    
    # Create a test record
    test_record = {
        "userId": "test_user_1",
        "patientId": "test_patient_1",
        "action": "view",
        "resource": "patient_record",
        "timestamp": datetime.now().isoformat(),
        "sessionDuration": 15.5,
        "ipAddress": "192.168.1.100",
        "userAgent": "EHR-System/1.0",
        "department": "Emergency",
        "success": True
    }
    
    try:
        # Test analysis
        response = requests.post(
            "http://localhost:8000/analyze",
            json=test_record,
            timeout=10
        )
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Model analysis working")
            print(f"   - Anomaly detected: {result.get('is_anomaly', False)}")
            print(f"   - Risk score: {result.get('anomaly_score', 'N/A')}")
            return True
        else:
            print(f"❌ Analysis failed: {response.status_code}")
            print(f"   Response: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Model test failed: {e}")
        return False

def check_model_metrics():
    """Check current model metrics"""
    print("🔄 Checking model metrics...")
    
    try:
        response = requests.get("http://localhost:8000/metrics", timeout=5)
        if response.status_code == 200:
            metrics = response.json()
            print("📊 Model Metrics:")
            print(f"   - Model trained: {metrics.get('model_trained', False)}")
            print(f"   - Feature count: {metrics.get('feature_count', 0)}")
            print(f"   - Training samples: {metrics.get('training_samples', 0)}")
            print(f"   - Last updated: {metrics.get('last_updated', 'Never')}")
            return metrics
        else:
            print(f"❌ Metrics request failed: {response.status_code}")
            return None
    except Exception as e:
        print(f"❌ Metrics check failed: {e}")
        return None

def main():
    """Main training pipeline"""
    print("🚀 Simple AI Training Pipeline")
    print("=" * 50)
    
    # Step 1: Check AI Engine health
    if not test_ai_engine_health():
        print("❌ AI Engine is not available. Please start it first.")
        return False
    
    # Step 2: Check initial metrics
    print("\n📊 Initial State:")
    initial_metrics = check_model_metrics()
    
    # Step 3: Generate training data
    print("\n🔄 Training Process:")
    audit_data = generate_sample_audit_data(200)
    
    # Step 4: Send data to AI Engine
    if send_training_data(audit_data):
        print("✅ Training data sent successfully")
    else:
        print("❌ Failed to send training data")
        return False
    
    # Step 5: Check if model is now trained
    print("\n📊 Post-Training State:")
    final_metrics = check_model_metrics()
    
    # Step 6: Test the model
    print("\n🧪 Model Testing:")
    if test_trained_model():
        print("✅ Model is working correctly")
    else:
        print("⚠️ Model may need more training data")
    
    print("\n" + "=" * 50)
    print("🎉 Training Pipeline Complete!")
    print("=" * 50)
    
    print("\n🔗 Next Steps:")
    print("   1. Visit API docs: http://localhost:8000/docs")
    print("   2. Test analysis: POST /analyze")
    print("   3. Get explanations: POST /explain")
    print("   4. View metrics: GET /metrics")
    
    return True

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)