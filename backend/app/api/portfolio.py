from fastapi import APIRouter, Request, HTTPException
from app.models.schemas import PortfolioInput, PortfolioResponse
import numpy as np

router = APIRouter()

@router.post("/summary", response_model=PortfolioResponse)
def portfolio_summary(payload: PortfolioInput, request: Request):
    """
    Analyze a portfolio of loans.
    Returns aggregate risk metrics, expected defaults, and per-loan scores.
    """
    if len(payload.loans) == 0:
        raise HTTPException(status_code=400, detail="Portfolio must contain at least 1 loan")
    if len(payload.loans) > 500:
        raise HTTPException(status_code=400, detail="Portfolio limit is 500 loans")
    try:
        feature_dicts = [l.to_feature_dict() for l in payload.loans]
        result = request.app.state.models.portfolio_summary(feature_dicts)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/stress-test")
def stress_test(payload: PortfolioInput, request: Request,
                rate_shock: float = 0.0,
                unemployment_shock: float = 0.0):
    """
    Stress test a portfolio under macro shock scenarios.
    - rate_shock: interest rate increase in percentage points (e.g. 3.0 = +300bps)
    - unemployment_shock: unemployment increase in % points (e.g. 5.0 = +5%)
    """
    try:
        models = request.app.state.models

        # Baseline
        base_dicts    = [l.to_feature_dict() for l in payload.loans]
        base_results  = [models.score_individual(d) for d in base_dicts]
        base_avg_prob = float(np.mean([r['default_probability'] for r in base_results]))

        # Shocked scenario — rate shock increases int_rate and dti
        # unemployment shock decreases annual_inc and raises delinq
        shocked_dicts = []
        for l in payload.loans:
            d = l.to_feature_dict()
            d['int_rate']      = d.get('int_rate', 12) + rate_shock
            d['dti']           = d.get('dti', 18) + (unemployment_shock * 0.8)
            d['annual_inc']    = d.get('annual_inc', 60000) * max(0.5, 1 - unemployment_shock * 0.02)
            d['delinq_2yrs']   = d.get('delinq_2yrs', 0) + (1 if unemployment_shock > 3 else 0)
            d['inq_last_6mths']= d.get('inq_last_6mths', 1) + (1 if rate_shock > 2 else 0)
            # Rebuild derived features
            d['loan_to_income']         = d['loan_amnt'] / max(d['annual_inc'], 1)
            d['installment_to_income']  = d['installment'] / max(d['annual_inc'] / 12, 1)
            d['derog_marks']            = d['delinq_2yrs'] + d['pub_rec']
            shocked_dicts.append(d)

        shocked_results  = [models.score_individual(d) for d in shocked_dicts]
        shocked_avg_prob = float(np.mean([r['default_probability'] for r in shocked_results]))
        shocked_defaults = float(np.sum([r['default_probability'] for r in shocked_results]))

        delta_prob = shocked_avg_prob - base_avg_prob

        return {
            "scenario": {
                "rate_shock_bps":        int(rate_shock * 100),
                "unemployment_shock_pct": unemployment_shock,
            },
            "baseline": {
                "avg_default_prob":   round(base_avg_prob, 4),
                "expected_defaults":  round(float(np.sum([r['default_probability'] for r in base_results])), 1),
                "high_risk_count":    sum(1 for r in base_results if r['default_probability'] >= 0.5),
            },
            "stressed": {
                "avg_default_prob":   round(shocked_avg_prob, 4),
                "expected_defaults":  round(shocked_defaults, 1),
                "high_risk_count":    sum(1 for r in shocked_results if r['default_probability'] >= 0.5),
            },
            "impact": {
                "delta_default_prob":    round(delta_prob, 4),
                "delta_pct":            f"{delta_prob * 100:+.2f}%",
                "risk_assessment":      "High Impact" if delta_prob > 0.10
                                        else "Moderate Impact" if delta_prob > 0.05
                                        else "Low Impact",
            },
            "total_loans": len(payload.loans),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
