from fastapi import APIRouter, Request
from datetime import datetime

router = APIRouter()

@router.get("/")
def root():
    return {"message": "Credit Risk Engine API is running"}

@router.get("/health")
def health(request: Request):
    meta = request.app.state.models.model_meta
    return {
        "status":       "ok",
        "service":      "credit-risk-engine",
        "timestamp":    datetime.utcnow().isoformat(),
        "models": {
            "consumer": {
                "name": meta["best_model_name"],
                "auc":  meta["best_auc"],
            },
            "corporate": {
                "name":           "RandomForestClassifier",
                "exact_accuracy": request.app.state.models.corporate_meta["exact_accuracy"],
                "within1":        request.app.state.models.corporate_meta["within1_accuracy"],
            }
        }
    }
