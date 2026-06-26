"""Unit tests for deterministic scoring helpers (no model artifacts required)."""
from app.services.model_service import ModelService

svc = ModelService()


def test_prob_to_score_is_inverse_and_bounded():
    assert svc._prob_to_score(0.0) == 850
    assert svc._prob_to_score(1.0) == 300
    # higher default probability -> lower score
    assert svc._prob_to_score(0.2) > svc._prob_to_score(0.8)


def test_score_to_band_thresholds():
    assert svc._score_to_band(800) == "Excellent"
    assert svc._score_to_band(720) == "Good"
    assert svc._score_to_band(660) == "Fair"
    assert svc._score_to_band(620) == "Poor"
    assert svc._score_to_band(500) == "Very Poor"


def test_altman_zone_thresholds():
    assert svc._altman_zone(3.5) == "Safe"
    assert svc._altman_zone(2.0) == "Grey"
    assert svc._altman_zone(1.0) == "Distress"
