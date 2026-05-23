from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.services.model_service import ModelService
from app.api import individual, corporate, portfolio, health

model_service = ModelService()

@asynccontextmanager
async def lifespan(app: FastAPI):
    model_service.load_all()
    app.state.models = model_service
    yield

app = FastAPI(
    title="Credit Risk Scoring Engine",
    description="ML-powered credit risk platform — individual loan default prediction & corporate credit rating",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router,      tags=["Health"])
app.include_router(individual.router,  prefix="/score",     tags=["Individual Scoring"])
app.include_router(corporate.router,   prefix="/corporate", tags=["Corporate Rating"])
app.include_router(portfolio.router,   prefix="/portfolio", tags=["Portfolio Analytics"])
