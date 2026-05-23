from fastapi import APIRouter, Request, HTTPException
from app.models.schemas import IndividualLoanInput, IndividualScoreResponse

router = APIRouter()

@router.post("/individual", response_model=IndividualScoreResponse)
def score_individual(payload: IndividualLoanInput, request: Request):
    """
    Score a single loan application.
    Returns default probability, credit score (300-850), risk band, and SHAP explanations.
    """
    try:
        feature_dict = payload.to_feature_dict()
        result = request.app.state.models.score_individual(feature_dict)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/individual/batch")
def score_individual_batch(payloads: list[IndividualLoanInput], request: Request):
    """Score multiple loan applications in one call (max 500)."""
    if len(payloads) > 500:
        raise HTTPException(status_code=400, detail="Batch limit is 500 loans per request")
    try:
        results = [
            request.app.state.models.score_individual(p.to_feature_dict())
            for p in payloads
        ]
        return {"count": len(results), "results": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/individual/example")
def example_input():
    """Returns an example request body for the scoring endpoint."""
    return IndividualLoanInput(
        loan_amnt=15000,
        funded_amnt=15000,
        int_rate=12.5,
        installment=340.0,
        term=36,
        annual_inc=65000,
        dti=18.5,
        fico_mid=695,
        home_ownership="RENT",
        verification_status="Verified",
        purpose="debt_consolidation",
    ).model_dump()
