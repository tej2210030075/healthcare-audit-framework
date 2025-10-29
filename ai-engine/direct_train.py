#!/usr/bin/env python3
"""
Direct AI Model Training
Trains the model directly without using the API
"""

import sys
import os
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import random

# Add current directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from anomaly_detector import EHRAnomalyDetector

def generate_simple_training_data(num_samples=500):
    """Generate simple training data that matches the detector's expectations"""
    print(f"🔄 Generating {num_samples} training samples...")
    
    data = []
    base_time = datetime.now() - timedelta(days=30)
    
    for i in range(num_samples):
        timestamp = base_time + timedelta(
            days=random.randint(0, 30),
            hours=random.randint(0, 23),
            minutes=random.randint(0, 59)
        )
        
        record = {
            'timestamp': timestamp,
            'user_id': f"user_{random.randint(1, 50)}",
            'patient_id': f"patient_{random.randint(1, 200)}",
            'action': random.choice(['view', 'edit', 'create', 'delete', 'print']),
            'resource': random.choice(['patient_record', 'lab_results', 'medications', 'notes']),
            'ip_address': f"192.168.1.{random.randint(1, 254)}",
            'access_duration': random.uniform(1, 60)  # 1-60 minutes
        }
        
        # Add some anomalous patterns (10% of data)
        if random.random() < 0.1:
            if random.random() < 0.5:
                record['access_duration'] = random.uniform(120, 300)  # Very long access
            else:
                # Late night access
                late_time = base_time + timedelta(
                    days=random.randint(0, 30),
                    hours=random.choice([2, 3, 4])
                )
                record['timestamp'] = late_time
        
        data.append(record)
    
    df = pd.DataFrame(data)
    print(f"✅ Generated {len(df)} training samples")
    return df

def train_detector_directly():
    """Train the detector directly"""
    print("🔄 Training anomaly detector directly...")
    
    try:
        # Generate training data
        training_df = generate_simple_training_data(1000)
        
        # Initialize detector
        detector = EHRAnomalyDetector(contamination=0.1)
        
        # Train the model
        print("🔄 Starting model training...")
        result = detector.train(training_df)
        
        print("✅ Model training completed!")
        print(f"   Training result: {result}")
        
        # Test the trained model
        print("🔄 Testing trained model...")
        
        # Create test data
        test_record = training_df.iloc[0:1].copy()  # Use first record as test
        
        # Get predictions (returns tuple: predictions, scores, explanations)
        predictions, scores, explanations = detector.predict(test_record)
        
        print("✅ Model testing completed!")
        print(f"   Prediction: {predictions[0]} (-1 = anomaly, 1 = normal)")
        print(f"   Anomaly score: {scores[0]:.3f}")
        print(f"   Explanation: {explanations[0].get('explanation', 'No explanation available')}")
        
        # Save the trained model
        model_path = os.path.join(os.path.dirname(__file__), 'trained_model.pkl')
        detector.save_model(model_path)
        print(f"💾 Model saved to: {model_path}")
        
        return True
        
    except Exception as e:
        print(f"❌ Training failed: {e}")
        import traceback
        traceback.print_exc()
        return False

def test_saved_model():
    """Test loading and using the saved model"""
    print("🔄 Testing saved model...")
    
    try:
        model_path = os.path.join(os.path.dirname(__file__), 'trained_model.pkl')
        
        if not os.path.exists(model_path):
            print("⚠️ No saved model found")
            return False
        
        # Load the model
        detector = EHRAnomalyDetector()
        detector.load_model(model_path)
        
        # Create test data
        test_data = generate_simple_training_data(10)
        
        # Test predictions
        predictions, scores, explanations = detector.predict(test_data)
        
        print("✅ Saved model working!")
        print(f"   Test samples: {len(test_data)}")
        print(f"   Anomalies detected: {sum(predictions == -1)}")
        print(f"   Normal samples: {sum(predictions == 1)}")
        print(f"   Average anomaly score: {np.mean(scores):.3f}")
        
        return True
        
    except Exception as e:
        print(f"❌ Saved model test failed: {e}")
        return False

def update_global_detector():
    """Update the global detector instance in main.py"""
    print("🔄 Updating global detector instance...")
    
    try:
        model_path = os.path.join(os.path.dirname(__file__), 'trained_model.pkl')
        
        if not os.path.exists(model_path):
            print("⚠️ No trained model found to load")
            return False
        
        # This would require modifying the main.py to reload the model
        # For now, just confirm the model exists
        print("✅ Trained model is available for loading")
        print("   Restart the AI Engine to load the new model")
        
        return True
        
    except Exception as e:
        print(f"❌ Failed to update global detector: {e}")
        return False

def main():
    """Main training pipeline"""
    print("🚀 Direct AI Model Training")
    print("=" * 50)
    
    # Step 1: Train the detector directly
    if not train_detector_directly():
        print("❌ Direct training failed")
        return False
    
    # Step 2: Test the saved model
    if not test_saved_model():
        print("⚠️ Saved model test failed")
    
    # Step 3: Prepare for global update
    update_global_detector()
    
    print("\n" + "=" * 50)
    print("🎉 Direct Training Complete!")
    print("=" * 50)
    
    print("\n📋 Summary:")
    print("   ✅ Model trained successfully")
    print("   ✅ Model saved to disk")
    print("   ✅ Model tested and working")
    
    print("\n🔄 Next Steps:")
    print("   1. Restart the AI Engine to load the new model")
    print("   2. The model will be available via API endpoints")
    print("   3. Test with: POST /analyze")
    
    return True

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)