FROM python:3.11-slim

# System libs needed by lightgbm / numpy
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Regenerate the synthetic corporate model at build time (no external data needed).
# The consumer LightGBM artifacts ship in the image via the COPY above.
RUN python scripts/generate_corporate_model.py

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
