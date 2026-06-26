# ─────────────────────────────────────────────────────────────────────────────
# Hugging Face Spaces (Docker SDK) — single image serving the API + dashboard.
# FastAPI serves the built React app from the same origin on port 7860.
# ─────────────────────────────────────────────────────────────────────────────

# Stage 1 — build the React dashboard (same-origin API calls)
FROM node:20-alpine AS frontend
WORKDIR /fe
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
# Production build defaults to same-origin API calls (see src/pages/*).
RUN npm run build

# Stage 2 — Python backend that also serves the static frontend
FROM python:3.11-slim
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ .
# Regenerate the synthetic corporate model (no external data needed)
RUN python scripts/generate_corporate_model.py
# Built dashboard -> served by FastAPI at "/"
COPY --from=frontend /fe/dist ./static

EXPOSE 7860
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "7860"]
