from fastapi import FastAPI, HTTPException, Depends, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
import pandas as pd
import numpy as np
from datetime import datetime
import logging
import os
import asyncio
from contextlib import asynccontextmanager

from anomaly_detector import EHRAnomalyDetector
from explainable_ai import ExplainableAI
from shap_explainer import SHAPExplainer

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Global variables for models
anomaly_detector = None
explainable_ai = None
shap_explainer = None
security = HTTPBearer()

# Pydantic models
class AuditData(BaseModel):
    user_id: str
    patient_id: str
    action: str
    resource: str
    timestamp: str
    ip_address: str
    user_agent: str
    session_id: str
    ehr_system: str
    department: str
    access_duration: float = 0
    hour_of_day: int
    day_of_week: int
    is_weekend: bool
    is_night_shift: bool

class BatchAnalysisRequest(BaseModel):
    entries: List[AuditData]

class RetrainRequest(BaseModel):
    training_data: List[AuditData]

class AnalysisResponse(BaseModel):
    is_anomaly: bool
    anomaly_score: float
    risk_level: str
    confidence: str
    explanation: str
    key_factors: List[Dict[str, str]]
    timestamp: str

class BatchAnalysisResponse(BaseModel):
    results: List[AnalysisResponse]
    processing_time: float

class ExplanationResponse(BaseModel):
    shap_explanation: Optional[Dict[str, Any]]
    lime_explanation: Optional[Dict[str, Any]]
    summary: Dict[str, Any]
    timestamp: str

# Authentication
async def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    expected_token = os.getenv("AI_ENGINE_API_KEY", "default-secret-key")
    
    if token != expected_token:
        raise HTTPException(status_code=401, detail="Invalid authentication token")
    
    return token

# Startup and shutdown events
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    global anomaly_detector, explainable_ai
    
    logger.info("Initializing AI models...")
    
    # Initialize anomaly detector
    anomaly_detector = EHRAnomalyDetector(contamination=0.1)
    
    # Load pre-trained model if available
    model_path = "models/anomaly_detector.joblib"
    if os.path.exists(model_path):
        try:
            anomaly_detector.load_model(model_path)
            logger.info("Loaded pre-trained anomaly detection model")
        except Exception as e:
            logger.warning(f"Failed to load pre-trained model: {e}")
            logger.info("Will train new model on first batch of data")
    
    # Initialize explainable AI (will be set up after first training)
    explainable_ai = None
    
    logger.info("AI Engine startup complete")
    
    yield
    
    # Shutdown
    logger.info("AI Engine shutting down...")

# Create FastAPI app
app = FastAPI(
    title="EHR Audit AI Engine with SHAP XAI",
    description="AI-powered anomaly detection with SHAP-based explainable AI for EHR access auditing",
    version="2.0.0",
    lifespan=lifespan
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def prepare_dataframe(audit_data_list: List[AuditData]) -> pd.DataFrame:
    """Convert list of AuditData to pandas DataFrame"""
    data = []
    for audit in audit_data_list:
        data.append({
            'userId': audit.user_id,
            'patientId': audit.patient_id,
            'action': audit.action,
            'resource': audit.resource,
            'timestamp': pd.to_datetime(audit.timestamp),
            'ipAddress': audit.ip_address,
            'userAgent': audit.user_agent,
            'sessionId': audit.session_id,
            'ehrSystem': audit.ehr_system,
            'department': audit.department,
            'accessDuration': audit.access_duration,
            'hourOfDay': audit.hour_of_day,
            'dayOfWeek': audit.day_of_week,
            'isWeekend': audit.is_weekend,
            'isNightShift': audit.is_night_shift
        })
    
    return pd.DataFrame(data)

def format_analysis_response(prediction, score, explanation) -> AnalysisResponse:
    """Format analysis results into response model"""
    is_anomaly = prediction == -1
    
    # Determine risk level based on score
    if score < -0.6:
        risk_level = "CRITICAL"
    elif score < -0.4:
        risk_level = "HIGH"
    elif score < -0.2:
        risk_level = "MEDIUM"
    else:
        risk_level = "LOW"
    
    # Determine confidence
    abs_score = abs(score)
    if abs_score > 0.5:
        confidence = "HIGH"
    elif abs_score > 0.2:
        confidence = "MEDIUM"
    else:
        confidence = "LOW"
    
    return AnalysisResponse(
        is_anomaly=is_anomaly,
        anomaly_score=float(score),
        risk_level=risk_level,
        confidence=confidence,
        explanation=explanation.get('explanation', 'No explanation available'),
        key_factors=explanation.get('factors', []),
        timestamp=datetime.now().isoformat()
    )

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "model_trained": anomaly_detector.is_trained if anomaly_detector else False,
        "explainable_ai_ready": explainable_ai is not None
    }

@app.post("/analyze", response_model=AnalysisResponse)
async def analyze_single(
    audit_data: AuditData,
    token: str = Depends(verify_token)
):
    """Analyze single audit entry for anomalies"""
    global anomaly_detector
    
    if not anomaly_detector or not anomaly_detector.is_trained:
        raise HTTPException(
            status_code=503, 
            detail="AI model not trained. Please train the model first."
        )
    
    try:
        # Convert to DataFrame
        df = prepare_dataframe([audit_data])
        
        # Make prediction
        predictions, scores, explanations = anomaly_detector.predict(df)
        
        # Format response
        response = format_analysis_response(
            predictions[0], 
            scores[0], 
            explanations[0]
        )
        
        logger.info(f"Analysis completed for user {audit_data.user_id}: {response.is_anomaly}")
        return response
        
    except Exception as e:
        logger.error(f"Analysis failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

@app.post("/batch-analyze", response_model=BatchAnalysisResponse)
async def batch_analyze(
    request: BatchAnalysisRequest,
    token: str = Depends(verify_token)
):
    """Analyze multiple audit entries for anomalies"""
    global anomaly_detector
    
    if not anomaly_detector or not anomaly_detector.is_trained:
        raise HTTPException(
            status_code=503, 
            detail="AI model not trained. Please train the model first."
        )
    
    start_time = datetime.now()
    
    try:
        # Convert to DataFrame
        df = prepare_dataframe(request.entries)
        
        # Make predictions
        predictions, scores, explanations = anomaly_detector.predict(df)
        
        # Format responses
        results = []
        for i in range(len(predictions)):
            response = format_analysis_response(
                predictions[i], 
                scores[i], 
                explanations[i]
            )
            results.append(response)
        
        processing_time = (datetime.now() - start_time).total_seconds()
        
        logger.info(f"Batch analysis completed: {len(results)} entries, {processing_time:.2f}s")
        
        return BatchAnalysisResponse(
            results=results,
            processing_time=processing_time
        )
        
    except Exception as e:
        logger.error(f"Batch analysis failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Batch analysis failed: {str(e)}")

@app.post("/retrain")
async def retrain_model(
    request: RetrainRequest,
    background_tasks: BackgroundTasks,
    token: str = Depends(verify_token)
):
    """Retrain the anomaly detection model with SHAP explainability"""
    global anomaly_detector, explainable_ai, shap_explainer
    
    if len(request.training_data) < 100:
        raise HTTPException(
            status_code=400, 
            detail="Insufficient training data. Minimum 100 samples required."
        )
    
    try:
        # Convert to DataFrame
        df = prepare_dataframe(request.training_data)
        
        # Train traditional anomaly detector
        training_results = anomaly_detector.train(df)
        
        # Save model
        os.makedirs("models", exist_ok=True)
        anomaly_detector.save_model("models/anomaly_detector.joblib")
        
        # Initialize SHAP explainer
        shap_explainer = SHAPExplainer()
        
        # Prepare data for SHAP training
        shap_training_data = []
        for audit in request.training_data:
            shap_training_data.append({
                'user_id': audit.user_id,
                'patient_id': audit.patient_id,
                'action': audit.action,
                'resource': audit.resource,
                'timestamp': audit.timestamp,
                'ip_address': audit.ip_address,
                'user_agent': audit.user_agent,
                'session_id': audit.session_id,
                'ehr_system': audit.ehr_system,
                'department': audit.department,
                'access_duration': audit.access_duration
            })
        
        # Convert to DataFrame for SHAP
        shap_df = pd.DataFrame(shap_training_data)
        
        # Train SHAP explainer with different model types
        model_types = ['isolation_forest', 'xgboost']
        shap_results = {}
        
        for model_type in model_types:
            try:
                result = shap_explainer.train_model(shap_df, model_type=model_type)
                shap_results[model_type] = result
                logger.info(f"SHAP model trained successfully with {model_type}")
                break  # Use first successful model
            except Exception as e:
                logger.warning(f"SHAP training failed for {model_type}: {str(e)}")
                continue
        
        # Initialize traditional explainable AI as fallback
        features = anomaly_detector.extract_features(df)
        features_scaled = anomaly_detector.scaler.transform(features)
        
        explainable_ai = ExplainableAI(
            model=anomaly_detector.model,
            feature_names=anomaly_detector.feature_names,
            training_data=features_scaled
        )
        
        logger.info("Model retrained successfully with SHAP explainability")
        
        return {
            "status": "success",
            "message": "Model retrained successfully with SHAP explainability",
            "training_results": training_results,
            "shap_results": shap_results,
            "explainable_ai": "SHAP and traditional explainers available",
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Model retraining failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Model retraining failed: {str(e)}")

@app.post("/explain", response_model=ExplanationResponse)
async def explain_prediction(
    audit_data: AuditData,
    token: str = Depends(verify_token)
):
    """Get SHAP-based explainable AI insights for a prediction"""
    global anomaly_detector, explainable_ai, shap_explainer
    
    if not anomaly_detector or not anomaly_detector.is_trained:
        raise HTTPException(
            status_code=503, 
            detail="AI model not trained. Please train the model first."
        )
    
    try:
        # Use SHAP explainer if available, fallback to traditional explainable AI
        if shap_explainer and shap_explainer.is_trained:
            # Convert audit data to dictionary format for SHAP
            audit_dict = {
                'user_id': audit_data.user_id,
                'patient_id': audit_data.patient_id,
                'action': audit_data.action,
                'resource': audit_data.resource,
                'timestamp': audit_data.timestamp,
                'ip_address': audit_data.ip_address,
                'user_agent': audit_data.user_agent,
                'session_id': audit_data.session_id,
                'ehr_system': audit_data.ehr_system,
                'department': audit_data.department,
                'access_duration': audit_data.access_duration
            }
            
            # Generate SHAP explanation
            shap_explanation = shap_explainer.explain_prediction(audit_dict)
            
            return ExplanationResponse(
                shap_explanation=shap_explanation,
                lime_explanation=None,  # SHAP is primary explainer
                summary={
                    'explainer_type': 'SHAP',
                    'model_type': 'Enhanced with SHAP XAI',
                    'confidence': shap_explanation.get('confidence', 0),
                    'risk_level': shap_explanation.get('risk_level', 'UNKNOWN')
                },
                timestamp=datetime.now().isoformat()
            )
        
        elif explainable_ai:
            # Fallback to traditional explainable AI
            df = prepare_dataframe([audit_data])
            features = anomaly_detector.extract_features(df)
            features_scaled = anomaly_detector.scaler.transform(features)
            
            explanations = explainable_ai.explain_prediction(features_scaled[0])
            
            return ExplanationResponse(
                shap_explanation=None,
                lime_explanation=explanations.get('lime'),
                summary=explanations.get('summary', {}),
                timestamp=datetime.now().isoformat()
            )
        
        else:
            raise HTTPException(
                status_code=503, 
                detail="No explainable AI system available. Please retrain the model."
            )
        
    except Exception as e:
        logger.error(f"Explanation generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Explanation failed: {str(e)}")

@app.get("/metrics")
async def get_model_metrics(token: str = Depends(verify_token)):
    """Get AI model performance metrics"""
    global anomaly_detector, explainable_ai
    
    if not anomaly_detector:
        raise HTTPException(status_code=503, detail="AI model not initialized")
    
    try:
        metrics = {
            "model_trained": anomaly_detector.is_trained,
            "contamination_rate": anomaly_detector.contamination,
            "feature_count": len(anomaly_detector.feature_names) if anomaly_detector.feature_names else 0,
            "explainable_ai_ready": explainable_ai is not None,
            "timestamp": datetime.now().isoformat()
        }
        
        return metrics
        
    except Exception as e:
        logger.error(f"Failed to get metrics: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get metrics: {str(e)}")

@app.get("/global-explanations")
async def get_global_explanations(
    sample_size: int = 100,
    token: str = Depends(verify_token)
):
    """Get global model explanations using SHAP"""
    global explainable_ai, shap_explainer
    
    try:
        # Prefer SHAP explainer for global explanations
        if shap_explainer and shap_explainer.is_trained:
            global_explanations = shap_explainer.generate_global_explanations()
            global_explanations['explainer_type'] = 'SHAP'
            return global_explanations
        
        elif explainable_ai:
            # Fallback to traditional explainer
            sample_data = explainable_ai.training_data[:sample_size]
            global_explanations = explainable_ai.generate_global_explanations(sample_data)
            global_explanations['explainer_type'] = 'Traditional'
            return global_explanations
        
        else:
            raise HTTPException(
                status_code=503, 
                detail="No explainable AI system available. Please retrain the model."
            )
        
    except Exception as e:
        logger.error(f"Global explanations failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Global explanations failed: {str(e)}")

@app.post("/shap-plots")
async def generate_shap_plots(
    audit_data: AuditData,
    token: str = Depends(verify_token)
):
    """Generate SHAP visualization plots for a prediction"""
    global shap_explainer
    
    if not shap_explainer or not shap_explainer.is_trained:
        raise HTTPException(
            status_code=503, 
            detail="SHAP explainer not available. Please retrain the model."
        )
    
    try:
        # Convert audit data to dictionary format
        audit_dict = {
            'user_id': audit_data.user_id,
            'patient_id': audit_data.patient_id,
            'action': audit_data.action,
            'resource': audit_data.resource,
            'timestamp': audit_data.timestamp,
            'ip_address': audit_data.ip_address,
            'user_agent': audit_data.user_agent,
            'session_id': audit_data.session_id,
            'ehr_system': audit_data.ehr_system,
            'department': audit_data.department,
            'access_duration': audit_data.access_duration
        }
        
        # Generate SHAP plots
        plots = shap_explainer.create_shap_plots(audit_dict)
        
        return {
            "status": "success",
            "plots": plots,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"SHAP plot generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"SHAP plot generation failed: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app", 
        host="0.0.0.0", 
        port=8000, 
        reload=True,
        log_level="info"
    )