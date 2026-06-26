"""Integration tests for the Credit Risk Engine API.

These exercise the real FastAPI app and loaded models. The consumer artifacts
ship with the repo; the corporate model must be generated first
(`python scripts/generate_corporate_model.py`) — CI does this before pytest.
"""
import pytest
from fastapi.testclient import TestClient

from app.main import app

VALID_LOAN = {
    "loan_amnt": 15000, "funded_amnt": 15000, "int_rate": 12.5,
    "installment": 340.0, "term": 36, "annual_inc": 65000, "dti": 18.5,
    "fico_mid": 695, "home_ownership": "RENT",
    "verification_status": "Verified", "purpose": "debt_consolidation",
}

VALID_COMPANY = {
    "company_name": "Acme Manufacturing",
    "working_capital_ratio": 0.32, "retained_earnings_ratio": 0.38,
    "ebit_ratio": 0.18, "equity_to_debt": 3.2, "asset_turnover": 0.92,
    "debt_to_equity": 0.55, "current_ratio": 1.9, "interest_coverage": 18.0,
    "net_profit_margin": 0.15, "roa": 0.12, "roe": 0.22, "revenue_growth": 0.07,
    "cash_ratio": 0.30, "gross_margin": 0.42, "log_total_assets": 9.5,
    "years_in_business": 35, "sector": "Industrials",
}


@pytest.fixture(scope="module")
def client():
    # `with` triggers the lifespan handler that loads the models.
    with TestClient(app) as c:
        yield c


def test_health_ok(client):
    r = client.get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert body["models"]["consumer"]["name"] == "LightGBM"
    assert "corporate" in body["models"]


def test_score_individual_valid(client):
    r = client.post("/score/individual", json=VALID_LOAN)
    assert r.status_code == 200
    b = r.json()
    assert 0.0 <= b["default_probability"] <= 1.0
    assert 300 <= b["credit_score"] <= 850
    assert b["prediction"] in (0, 1)
    assert len(b["top_factors"]) > 0
    # response is now strongly typed
    assert {"feature", "shap_value", "direction"} <= set(b["top_factors"][0])


def test_score_individual_missing_required_field(client):
    bad = {k: v for k, v in VALID_LOAN.items() if k != "loan_amnt"}
    r = client.post("/score/individual", json=bad)
    assert r.status_code == 422


def test_batch_limit_enforced(client):
    r = client.post("/score/individual/batch", json=[VALID_LOAN] * 501)
    assert r.status_code == 400


def test_corporate_rate_valid(client):
    r = client.post("/corporate/rate", json=VALID_COMPANY)
    assert r.status_code == 200
    b = r.json()
    assert b["rating"] in ["AAA", "AA", "A", "BBB", "BB", "B", "CCC", "D"]
    assert isinstance(b["investment_grade"], bool)
    assert b["altman_zone"] in ("Safe", "Grey", "Distress")
    assert abs(sum(b["rating_proba"].values()) - 1.0) < 0.05


def test_corporate_invalid_sector_rejected(client):
    bad = {**VALID_COMPANY, "sector": "NotARealSector"}
    r = client.post("/corporate/rate", json=bad)
    assert r.status_code == 422


def test_portfolio_summary(client):
    r = client.post("/portfolio/summary", json={"loans": [VALID_LOAN, VALID_LOAN]})
    assert r.status_code == 200
    b = r.json()
    assert b["total_loans"] == 2
    assert len(b["individual_results"]) == 2


def test_portfolio_empty_rejected(client):
    r = client.post("/portfolio/summary", json={"loans": []})
    assert r.status_code == 400


def test_stress_test_increases_risk(client):
    payload = {"loans": [VALID_LOAN, VALID_LOAN]}
    r = client.post(
        "/portfolio/stress-test?rate_shock=5&unemployment_shock=8", json=payload
    )
    assert r.status_code == 200
    b = r.json()
    assert b["stressed"]["avg_default_prob"] >= b["baseline"]["avg_default_prob"]
