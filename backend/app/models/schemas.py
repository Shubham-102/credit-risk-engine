from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Literal

# Sectors the corporate model was trained on. ConsumerDiscretionary is the
# reference category (all sector dummies = 0) dropped during one-hot encoding.
Sector = Literal[
    "Technology", "Healthcare", "Financials", "Industrials",
    "Energy", "ConsumerDiscretionary", "Utilities",
]

# ── Individual loan input ──────────────────────────────────────────────────────
class IndividualLoanInput(BaseModel):
    loan_amnt:          float = Field(...,  example=15000,  description="Loan amount in USD")
    funded_amnt:        float = Field(...,  example=15000)
    int_rate:           float = Field(...,  example=12.5,   description="Interest rate %")
    installment:        float = Field(...,  example=340.0)
    term:               float = Field(...,  example=36,     description="36 or 60 months")
    annual_inc:         float = Field(...,  example=65000)
    dti:                float = Field(...,  example=18.5,   description="Debt-to-income ratio")
    emp_length:         float = Field(5.0,  example=5)
    fico_mid:           float = Field(...,  example=695,    description="FICO score midpoint")
    open_acc:           float = Field(10.0, example=10)
    revol_bal:          float = Field(8000, example=8000)
    revol_util:         float = Field(45.0, example=45.0)
    total_acc:          float = Field(20.0, example=20)
    delinq_2yrs:        float = Field(0.0,  example=0)
    inq_last_6mths:     float = Field(1.0,  example=1)
    pub_rec:            float = Field(0.0,  example=0)
    mort_acc:           float = Field(1.0,  example=1)
    loan_to_income:     Optional[float] = None
    installment_to_income: Optional[float] = None
    derog_marks:        Optional[float] = None
    credit_age_years:   Optional[float] = Field(10.0, example=10)
    grade_ordinal:      Optional[float] = Field(3.0,  example=3, description="A=1 to G=7")
    home_ownership:     Optional[str]   = Field("RENT", example="RENT")
    verification_status:Optional[str]   = Field("Verified", example="Verified")
    purpose:            Optional[str]   = Field("debt_consolidation", example="debt_consolidation")

    def to_feature_dict(self) -> dict:
        d = self.model_dump()
        # Engineer derived features if not provided
        if d['loan_to_income'] is None:
            d['loan_to_income'] = d['loan_amnt'] / max(d['annual_inc'], 1)
        if d['installment_to_income'] is None:
            monthly_inc = d['annual_inc'] / 12
            d['installment_to_income'] = d['installment'] / max(monthly_inc, 1)
        if d['derog_marks'] is None:
            d['derog_marks'] = d['delinq_2yrs'] + d['pub_rec']

        # One-hot encode home_ownership
        for val in ['MORTGAGE','OWN','RENT']:
            d[f'home_ownership_{val}'] = 1 if d.get('home_ownership') == val else 0

        # One-hot encode verification_status
        for val in ['Source Verified','Verified']:
            d[f'verification_status_{val}'] = 1 if d.get('verification_status') == val else 0

        # One-hot encode purpose
        purposes = ['credit_card','debt_consolidation','home_improvement','house',
                    'major_purchase','medical','moving','other','renewable_energy',
                    'small_business','vacation','wedding']
        for p in purposes:
            d[f'purpose_{p}'] = 1 if d.get('purpose') == p else 0

        return d

# ── Corporate company input ────────────────────────────────────────────────────
class CorporateInput(BaseModel):
    company_name:             Optional[str]   = Field(None,  example="Acme Corp")
    working_capital_ratio:    float = Field(...,  example=0.25)
    retained_earnings_ratio:  float = Field(...,  example=0.30)
    ebit_ratio:               float = Field(...,  example=0.12)
    equity_to_debt:           float = Field(...,  example=2.50)
    asset_turnover:           float = Field(...,  example=0.90)
    debt_to_equity:           float = Field(1.0,  example=1.0)
    current_ratio:            float = Field(1.5,  example=1.5)
    interest_coverage:        float = Field(5.0,  example=5.0)
    net_profit_margin:        float = Field(0.10, example=0.10)
    roa:                      float = Field(0.08, example=0.08)
    roe:                      float = Field(0.15, example=0.15)
    revenue_growth:           float = Field(0.05, example=0.05)
    cash_ratio:               float = Field(0.20, example=0.20)
    gross_margin:             float = Field(0.40, example=0.40)
    log_total_assets:         float = Field(8.0,  example=8.0)
    years_in_business:        float = Field(20.0, example=20)
    sector:                   Sector = Field("Technology", example="Technology")

    def to_feature_dict(self) -> dict:
        d = self.model_dump()
        # One-hot encode sector
        sectors = ['Energy','Financials','Healthcare',
                   'Industrials','Technology','Utilities']
        for s in sectors:
            d[f'sector_{s}'] = 1 if d.get('sector') == s else 0
        return d

# ── Portfolio input ────────────────────────────────────────────────────────────
class PortfolioInput(BaseModel):
    loans: List[IndividualLoanInput]

# ── Response schemas ───────────────────────────────────────────────────────────
class SHAPFactor(BaseModel):
    feature:    str
    shap_value: float
    direction:  str

class IndividualScoreResponse(BaseModel):
    default_probability: float
    prediction:          int
    prediction_label:    str
    credit_score:        int
    risk_band:           str
    top_factors:         List[SHAPFactor]
    model:               str
    model_auc:           float

class CorporateScoreResponse(BaseModel):
    rating:           str
    rating_code:      int
    altman_z:         float
    altman_zone:      str
    distress_prob:    float
    investment_grade: bool
    confidence:       float
    rating_proba:     Dict[str, float]
    top_factors:      List[SHAPFactor]

class PortfolioResponse(BaseModel):
    total_loans:         int
    avg_default_prob:    float
    avg_credit_score:    float
    high_risk_count:     int
    expected_defaults:   float
    risk_band_breakdown: Dict[str, int]
    individual_results:  List[Dict]
