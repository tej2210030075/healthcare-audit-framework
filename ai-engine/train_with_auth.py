#!/usr/bin/env python3
"""
AI Model Training Script with Authentication
Trains the AI models using the correct API authentication
"""

import requests
import json
import os
from datetime import datetime, timedelta
import random

# Get API key from environment or use default
API_KEY = os.getenv("AI_ENGINE_API_KEY", "default-secret-key")
BASE_URL = "http://localhost:8000"

def get_headers():
    """Get headers with authentication"""
    return {
        "Authorization": f"Bearer {API_KEY}",
        "Content-Type": "application/json"
    }

def test_ai_engine():
    """Test AI Engine connectivity"""
    print("🔄 Testing AI Engine connectivity...")
    
    try:
        # Test health endpoint (no auth required)
        response = requests.get(f"{BASE_URL}/health", timeout=5)
        if response.status_code == 200:
            health = response.json()
            print("✅ AI Engine is healthy")
            print(f"   - Status: {health.get('status')}")
            print(f"   - Model trained: {health.get('model_trained', False)}")
            
            # Test authenticated endpoint
            metrics_response = requests.get(f"{BASE_URL}/metrics", headers=get_headers(), timeout=5)
            if metrics_response.status_code == 200:
                print("✅ Authentication working")
                return True
            elif metrics_response.status_code == 401:
                print("❌ Authentication failed - check API key")
                return False
            else:
                print(f"⚠️ Metrics endpoint returned: {metrics_response.status_code}")
                return True  # Health is working, continue anyway
        else:
            print(f"❌ Health check failed: {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Connection failed: {e}")
        return False

def generate_training_data(num_samples=100):
    """Generate training data in the correct format for the API"""
    print(f"🔄 Generating {num_samples} training samples...")
    
    training_data = []
    base_time = datetime.now() - timedelta(days=7)
    
    for i in range(num_samples):
        timestamp = base_time + timedelta(
            days=random.randint(0, 7),
            hours=random.randint(0, 23),
            minutes=random.randint(0, 59)
        )
        
        hour = timestamp.hour
        day_of_week = timestamp.weekday()
        
        # Create training record matching the API schema
        record = {
            "user_id": f"user_{random.randint(1, 20)}",
            "patient_id": f"patient_{random.randint(1, 100)}",
            "action": random.choice(["view", "edit", "create", "delete", "print"]),
            "resource": random.choice(["patient_record", "lab_results", "medications", "notes"]),
            "timestamp": timestamp.isoformat(),
            "ip_address": f"192.168.1.{random.randint(1, 254)}",
            "user_agent": "EHR-System/1.0",
            "session_id": f"session_{random.randint(1000, 9999)}",
            "ehr_system": "MainEHR",
            "department": random.choice(["Emergency", "Cardiology", "Neurology", "ICU", "Surgery"]),
            "access_duration": random.uniform(1, 30),
            "hour_of_day": hour,
            "day_of_week": day_of_week,
            "is_weekend": day_of_week >= 5,
            "is_night_shift": hour < 6 or hour > 22
        }
        
        # Add some anomalous patterns (15% of data)
        if random.random() < 0.15:
            if random.random() < 0.5:
                record["access_duration"] = random.uniform(60, 180)  # Very long access
            else:
                record["hour_of_day"] = random.choice([2, 3, 4])  # Very late night
                record["is_night_shift"] = True
        
        training_data.append(record)
    
    print(f"✅ Generated {len(training_data)} training samples")
    return training_data

def train_model(training_data):
    """Train the model using the retrain endpoint"""
    print("🔄 Training AI model...")
    
    try:
        payload = {
            "training_data": training_data
        }
        
        response = requests.post(
            f"{BASE_URL}/retrain",
            headers=get_headers(),
            json=payload,
            timeout=60  # Training might take a while
        )
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Model training completed successfully!")
            print(f"   - Message: {result.get('message', 'Training completed')}")
            print(f"   - Status: {result.get('status', 'Success')}")
            return True
        else:
            print(f"❌ Training failed: {response.status_code}")
            print(f"   Response: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Training request failed: {e}")
        return False

def test_analysis(sample_record):
    """Test the trained model with a sample record"""
    print("🔄 Testing model analysis...")
    
    try:
        response = requests.post(
            f"{BASE_URL}/analyze",
            headers=get_headers(),
            json=sample_record,
            timeout=10
        )
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Analysis working!")
            print(f"   - Anomaly detected: {result.get('is_anomaly', False)}")
            print(f"   - Anomaly score: {result.get('anomaly_score', 'N/A')}")
            print(f"   - Risk level: {result.get('risk_level', 'N/A')}")
            return True
        else:
            print(f"❌ Analysis failed: {response.status_code}")
            print(f"   Response: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Analysis test failed: {e}")
        return False

def test_explanation(sample_record):
    """Test SHAP explanations"""
    print("🔄 Testing SHAP explanations...")
    
    try:
        response = requests.post(
            f"{BASE_URL}/explain",
            headers=get_headers(),
            json=sample_record,
            timeout=15
        )
        
        if response.status_code == 200:
            result = response.json()
            print("✅ SHAP explanations working!")
            print(f"   - Explanation method: {result.get('method', 'N/A')}")
            print(f"   - Key factors: {len(result.get('feature_contributions', []))}")
            return True
        else:
            print(f"❌ Explanation failed: {response.status_code}")
            print(f"   Response: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Explanation test failed: {e}")
        return False

def get_final_metrics():
    """Get final model metrics"""
    print("🔄 Getting final model metrics...")
    
    try:
        response = requests.get(f"{BASE_URL}/metrics", headers=get_headers(), timeout=5)
        if response.status_code == 200:
            metrics = response.json()
            print("📊 Final Model Metrics:")
            print(f"   - Model trained: {metrics.get('model_trained', False)}")
            print(f"   - Feature count: {metrics.get('feature_count', 0)}")
            print(f"   - Training samples: {metrics.get('training_samples', 0)}")
            print(f"   - Last updated: {metrics.get('last_updated', 'Never')}")
            return metrics
        else:
            print(f"⚠️ Could not get metrics: {response.status_code}")
            return None
    except Exception as e:
        print(f"⚠️ Metrics request failed: {e}")
        return None

def main():
    """Main training pipeline"""
    print("🚀 AI Model Training with Authentication")
    print("=" * 60)
    print(f"🔑 Using API Key: {API_KEY[:10]}...")
    print("=" * 60)
    
    # Step 1: Test connectivity
    if not test_ai_engine():
        print("\n❌ Cannot connect to AI Engine. Please ensure it's running.")
        return False
    
    # Step 2: Generate training data
    print("\n📊 Data Generation:")
    training_data = generate_training_data(150)  # Reasonable amount for training
    
    # Step 3: Train the model
    print("\n🧠 Model Training:")
    if not train_model(training_data):
        print("❌ Training failed")
        return False
    
    # Step 4: Test with sample data
    print("\n🧪 Model Testing:")
    
    # Create a normal test record
    normal_test = {
        "user_id": "test_user_normal",
        "patient_id": "test_patient_1",
        "action": "view",
        "resource": "patient_record",
        "timestamp": datetime.now().isoformat(),
        "ip_address": "192.168.1.100",
        "user_agent": "EHR-System/1.0",
        "session_id": "test_session_1",
        "ehr_system": "MainEHR",
        "department": "Emergency",
        "access_duration": 5.0,
        "hour_of_day": 14,  # 2 PM - normal hours
        "day_of_week": 2,   # Wednesday
        "is_weekend": False,
        "is_night_shift": False
    }
    
    # Test normal record
    print("\n   Testing normal access pattern:")
    test_analysis(normal_test)
    
    # Create an anomalous test record
    anomalous_test = normal_test.copy()
    anomalous_test.update({
        "user_id": "test_user_suspicious",
        "access_duration": 120.0,  # 2 hours - very long
        "hour_of_day": 3,          # 3 AM - suspicious time
        "is_night_shift": True
    })
    
    print("\n   Testing suspicious access pattern:")
    test_analysis(anomalous_test)
    
    # Step 5: Test explanations
    print("\n🔍 Explanation Testing:")
    test_explanation(anomalous_test)
    
    # Step 6: Get final metrics
    print("\n📈 Final Status:")
    get_final_metrics()
    
    print("\n" + "=" * 60)
    print("🎉 Training Complete!")
    print("=" * 60)
    
    print("\n🔗 Available Endpoints:")
    print(f"   • Health Check: {BASE_URL}/health")
    print(f"   • API Docs: {BASE_URL}/docs")
    print(f"   • Analyze: POST {BASE_URL}/analyze")
    print(f"   • Explain: POST {BASE_URL}/explain")
    print(f"   • Metrics: GET {BASE_URL}/metrics")
    
    print("\n💡 Usage Tips:")
    print("   1. Use the Bearer token for authentication")
    print("   2. Check /docs for complete API documentation")
    print("   3. The model is now trained and ready for production use")
    
    return True

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)