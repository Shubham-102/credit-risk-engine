# Deploy to Hugging Face Spaces (no GitHub required)

This deploys the **whole app** (API + dashboard) as one free Docker Space, served
on a single URL. The synthetic corporate model is rebuilt during the image build,
and the consumer LightGBM model ships in the repo — so nothing needs downloading.

## 1. Create the Space (once)

1. Sign up at https://huggingface.co (free).
2. Go to https://huggingface.co/new-space and set:
   - **Owner**: your account
   - **Space name**: `credit-risk-engine`
   - **License**: MIT
   - **SDK**: **Docker** → template **Blank**
   - **Hardware**: **CPU basic** (free)
   - **Visibility**: Public
3. Click **Create Space**. It starts empty.

## 2. Get a write token (once)

https://huggingface.co/settings/tokens → **New token** → role **Write** → copy it.

## 3. Push the code

### Option A — one command (PowerShell, recommended)

```powershell
# install the HF CLI if you don't have it
pip install -U huggingface_hub
huggingface-cli login        # paste your WRITE token

# from the project root:
./deploy/huggingface/deploy.ps1 -SpaceUrl https://huggingface.co/spaces/<your-username>/credit-risk-engine
```

The script stages only the files the Space needs (excludes venv, node_modules,
raw data, and the regenerable corporate binaries), uses the Space README with the
required Hugging Face front-matter, and pushes.

### Option B — manual

```powershell
git clone https://huggingface.co/spaces/<your-username>/credit-risk-engine C:\hf-space
robocopy . C:\hf-space /E /XD .git node_modules venv __pycache__ dist mlruns .pytest_cache static raw `
  /XF *.csv *.png lgbm_model.pkl xgb_model.pkl corporate_model.pkl corporate_explainer.pkl corporate_features.pkl corporate_meta.pkl corporate_scaler.pkl
Copy-Item deploy\huggingface\README.md C:\hf-space\README.md -Force
cd C:\hf-space
git lfs install               # Hugging Face requires binaries in LFS
git lfs track "*.pkl"
git add .gitattributes
git add .
git commit -m "Deploy Credit Risk Engine"
git push     # username + WRITE token as password
```

> **If you see `push rejected ... contains binary files`** — the `.pkl` models
> must be tracked by Git LFS (the `git lfs track "*.pkl"` step above). The
> `deploy.ps1` script does this automatically; if you pushed manually without it,
> run `git lfs migrate import --include="*.pkl"` then push again.

## 4. Wait for the build

Hugging Face builds the Docker image (~5–8 min the first time — watch the **Logs**
tab). When it finishes, the app is live at:

```
https://<your-username>-credit-risk-engine.hf.space
```

- Dashboard → `/`
- API docs → `/docs`

## Notes
- This is independent of GitHub — pushing here does **not** commit to your GitHub repo.
- Free CPU tier has ~16 GB RAM, comfortably enough for the models + SHAP explainers.
- The Space sleeps after inactivity and wakes on the next request (first hit is slow).
