from fastapi import APIRouter, Request, HTTPException
from app.models.schemas import CorporateInput, CorporateScoreResponse

router = APIRouter()

@router.post("/rate", response_model=CorporateScoreResponse)
def rate_company(payload: CorporateInput, request: Request):
    """
    Rate a company using Altman Z-Score + RandomForest classifier.
    Returns S&P-style rating (AAA→D), distress probability, and SHAP explanations.
    """
    try:
        feature_dict = payload.to_feature_dict()
        result = request.app.state.models.score_corporate(feature_dict)
        if payload.company_name:
            result["company_name"] = payload.company_name
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/ratings")
def get_rating_scale():
    """Returns the rating scale and investment grade threshold."""
    return {
        "scale": [
            {"rating": "AAA", "code": 0, "description": "Exceptional — sovereign/blue-chip only",  "investment_grade": True},
            {"rating": "AA",  "code": 1, "description": "Excellent — very low default risk",        "investment_grade": True},
            {"rating": "A",   "code": 2, "description": "Strong — low default risk",                "investment_grade": True},
            {"rating": "BBB", "code": 3, "description": "Adequate — moderate risk, lowest IG",      "investment_grade": True},
            {"rating": "BB",  "code": 4, "description": "Speculative — elevated risk",              "investment_grade": False},
            {"rating": "B",   "code": 5, "description": "High risk — limited safety margin",        "investment_grade": False},
            {"rating": "CCC", "code": 6, "description": "Very high risk — near distress",           "investment_grade": False},
            {"rating": "D",   "code": 7, "description": "Default — payment failure",                "investment_grade": False},
        ],
        "investment_grade_cutoff": "BBB",
        "altman_zones": {
            "Safe":     "Z > 2.99",
            "Grey":     "1.81 < Z ≤ 2.99",
            "Distress": "Z ≤ 1.81",
        }
    }

@router.get("/example")
def example_company():
    """Returns two example company inputs for testing."""
    return {
        "investment_grade_example": CorporateInput(
            company_name="Acme Manufacturing",
            working_capital_ratio=0.32,
            retained_earnings_ratio=0.38,
            ebit_ratio=0.18,
            equity_to_debt=3.20,
            asset_turnover=0.92,
            debt_to_equity=0.55,
            current_ratio=1.90,
            interest_coverage=18.0,
            net_profit_margin=0.15,
            roa=0.12, roe=0.22,
            revenue_growth=0.07,
            cash_ratio=0.30,
            gross_margin=0.42,
            log_total_assets=9.5,
            years_in_business=35,
            sector="Industrials"
        ).model_dump(),
        "distressed_example": CorporateInput(
            company_name="Beta Retail Inc",
            working_capital_ratio=-0.08,
            retained_earnings_ratio=-0.05,
            ebit_ratio=0.03,
            equity_to_debt=0.40,
            asset_turnover=0.65,
            debt_to_equity=3.20,
            current_ratio=0.80,
            interest_coverage=1.40,
            net_profit_margin=-0.03,
            roa=-0.01, roe=-0.05,
            revenue_growth=-0.10,
            cash_ratio=0.05,
            gross_margin=0.20,
            log_total_assets=6.8,
            years_in_business=7,
            sector="ConsumerDiscretionary"
        ).model_dump()
    }
