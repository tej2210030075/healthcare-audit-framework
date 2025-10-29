#!/usr/bin/env python3
"""
Test the trained AI model via API
"""

import requests
import json
import os
from datetime import datetime

# Get API key
API_KEY = os.getenv("AI_ENGINE_API_KEY", "default-secret-key")
BASE_URL = "http://localhost:8000"

def get_headers():
    return {
        "Authorization": f"Bearer {API_KEY}",
        "Content-Type": "application/json"
    }

def test_normal_access():
    """Test with normal access pattern"""
    print("🔄 Testing normal access pattern...")
    
    normal_record = {
        "user_id": "doctor_smith",
        "patient_id": "patient_12345",
        "action": "view",
        "resource": "patient_record",
        "timestamp": datetime.now().isoformat(),
        "ip_address": "192.168.1.100",
        "user_agent": "EHR-System/1.0",
        "session_id": "session_normal_001",
        "ehr_system": "MainEHR",
        "department": "Emergency",
        "access_duration": 8.5,  # Normal 8.5 minutes
        "hour_of_day": 14,       # 2 PM - normal hours
        "day_of_week": 2,        # Wednesday
        "is_weekend": False,
        "is_night_shift": False
    }
    
    try:
        response = requests.post(
            f"{BASE_URL}/analyze",
            headers=get_headers(),
            json=normal_record,
            timeout=10
        )
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Normal access analysis:")
            print(f"   - Anomaly detected: {result.get('is_anomaly', False)}")
            print(f"   - Anomaly score: {result.get('anomaly_score', 'N/A')}")
            print(f"   - Risk level: {result.get('risk_level', 'N/A')}")
            return True
        else:
            print(f"❌ Analysis failed: {response.status_code}")
            print(f"   Response: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Test failed: {e}")
        return False

def test_suspicious_access():
    """Test with suspicious access pattern"""
    print("🔄 Testing suspicious access pattern...")
    
    suspicious_record = {
        "user_id": "temp_user_999",
        "patient_id": "patient_vip_001",
        "action": "edit",
        "resource": "patient_record",
        "timestamp": datetime.now().isoformat(),
        "ip_address": "10.0.0.1",  # Different network
        "user_agent": "EHR-System/1.0",
        "session_id": "session_suspicious_001",
        "ehr_system": "MainEHR",
        "department": "Administration",
        "access_duration": 125.0,  # Very long 2+ hours
        "hour_of_day": 3,          # 3 AM - suspicious time
        "day_of_week": 6,          # Sunday
        "is_weekend": True,
        "is_night_shift": True
    }
    
    try:
        response = requests.post(
            f"{BASE_URL}/analyze",
            headers=get_headers(),
            json=suspicious_record,
            timeout=10
        )
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Suspicious access analysis:")
            print(f"   - Anomaly detected: {result.get('is_anomaly', False)}")
            print(f"   - Anomaly score: {result.get('anomaly_score', 'N/A')}")
            print(f"   - Risk level: {result.get('risk_level', 'N/A')}")
            return True
        else:
            print(f"❌ Analysis failed: {response.status_code}")
            print(f"   Response: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Test failed: {e}")
        return False

def test_explanation():
    """Test SHAP explanations"""
    print("🔄 Testing SHAP explanations...")
    
    test_record = {
        "user_id": "test_explain_user",
        "patient_id": "patient_explain_001",
        "action": "delete",  # Potentially suspicious action
        "resource": "patient_record",
        "timestamp": datetime.now().isoformat(),
        "ip_address": "192.168.1.200",
        "user_agent": "EHR-System/1.0",
        "session_id": "session_explain_001",
        "ehr_system": "MainEHR",
        "department": "ICU",
        "access_duration": 45.0,
        "hour_of_day": 23,  # Late night
        "day_of_week": 5,   # Saturday
        "is_weekend": True,
        "is_night_shift": True
    }
    
    try:
        response = requests.post(
            f"{BASE_URL}/explain",
            headers=get_headers(),
            json=test_record,
            timeout=15
        )
        
        if response.status_code == 200:
            result = response.json()
            print("✅ SHAP explanation generated:")
            print(f"   - Method: {result.get('method', 'N/A')}")
            print(f"   - Prediction: {result.get('prediction', 'N/A')}")
            
            # Show feature contributions if available
            contributions = result.get('feature_contributions', [])
            if contributions:
                print("   - Top contributing factors:")
                for i, factor in enumerate(contributions[:3]):
                    print(f"     {i+1}. {factor.get('feature', 'Unknown')}: {factor.get('contribution', 'N/A')}")
            
            return True
        else:
            print(f"❌ Explanation failed: {response.status_code}")
            print(f"   Response: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Explanation test failed: {e}")
        return False

def get_model_metrics():
    """Get current model metrics"""
    print("🔄 Getting model metrics...")
    
    try:
        response = requests.get(f"{BASE_URL}/metrics", headers=get_headers(), timeout=5)
        if response.status_code == 200:
            metrics = response.json()
            print("📊 Model Metrics:")
            print(f"   - Model trained: {metrics.get('model_trained', False)}")
            print(f"   - Feature count: {metrics.get('feature_count', 0)}")
            print(f"   - Training samples: {metrics.get('training_samples', 0)}")
            print(f"   - Last updated: {metrics.get('last_updated', 'Never')}")
            return metrics
        else:
            print(f"❌ Metrics failed: {response.status_code}")
            return None
    except Exception as e:
        print(f"❌ Metrics request failed: {e}")
        return None

def main():
    """Main testing pipeline"""
    print("🧪 Testing Trained AI Model")
    print("=" * 50)
    
    # Check health
    try:
        response = requests.get(f"{BASE_URL}/health", timeout=5)
        if response.status_code == 200:
            health = response.json()
            print(f"✅ AI Engine Status: {health.get('status')}")
            print(f"✅ Model Trained: {health.get('model_trained', False)}")
            
            if not health.get('model_trained', False):
                print("❌ Model is not trained. Please run training first.")
                return False
        else:
            print("❌ AI Engine not responding")
            return False
    except Exception as e:
        print(f"❌ Cannot connect to AI Engine: {e}")
        return False
    
    print("\n📊 Model Information:")
    get_model_metrics()
    
    print("\n🧪 Running Tests:")
    
    # Test 1: Normal access
    test1_result = test_normal_access()
    
    print()
    
    # Test 2: Suspicious access
    test2_result = test_suspicious_access()
    
    print()
    
    # Test 3: Explanations
    test3_result = test_explanation()
    
    print("\n" + "=" * 50)
    print("🎯 Test Results Summary")
    print("=" * 50)
    
    tests_passed = sum([test1_result, test2_result, test3_result])
    total_tests = 3
    
    print(f"✅ Tests Passed: {tests_passed}/{total_tests}")
    print(f"📊 Success Rate: {(tests_passed/total_tests)*100:.1f}%")
    
    if tests_passed == total_tests:
        print("\n🎉 All tests passed! The AI model is working perfectly!")
        print("\n🔗 Available Features:")
        print("   • Real-time anomaly detection")
        print("   • SHAP-based explainable AI")
        print("   • Risk level assessment")
        print("   • Feature importance analysis")
        print("   • Behavioral pattern recognition")
    else:
        print(f"\n⚠️ {total_tests - tests_passed} test(s) failed. Check the logs above.")
    
    return tests_passed == total_tests

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)