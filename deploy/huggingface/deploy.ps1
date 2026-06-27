<#
.SYNOPSIS
  Deploy the Credit Risk Engine to a Hugging Face Docker Space.

.EXAMPLE
  huggingface-cli login   # paste a WRITE token first
  ./deploy/huggingface/deploy.ps1 -SpaceUrl https://huggingface.co/spaces/<user>/credit-risk-engine
#>
param([Parameter(Mandatory = $true)][string]$SpaceUrl)

$ErrorActionPreference = "Stop"
$root  = (Resolve-Path "$PSScriptRoot\..\..").Path
$stage = Join-Path $env:TEMP "hf-credit-risk"

if (Test-Path $stage) { Remove-Item -Recurse -Force $stage }
New-Item -ItemType Directory -Path $stage | Out-Null

Write-Host "Staging deployable files in $stage ..."
robocopy $root $stage /E `
  /XD .git node_modules venv __pycache__ dist mlruns .pytest_cache static raw `
  /XF *.csv *.png lgbm_model.pkl xgb_model.pkl corporate_model.pkl corporate_explainer.pkl corporate_features.pkl corporate_meta.pkl corporate_scaler.pkl `
  /NFL /NDL /NJH /NJS | Out-Null
# robocopy exit codes < 8 indicate success
if ($LASTEXITCODE -ge 8) { throw "robocopy failed (exit $LASTEXITCODE)" }

# Use the Space README (carries the required Hugging Face front-matter)
Copy-Item "$root\deploy\huggingface\README.md" "$stage\README.md" -Force

Push-Location $stage
# git writes progress/warnings to stderr; under -ErrorActionPreference Stop that
# would abort the script, so relax it here and check exit codes explicitly.
$ErrorActionPreference = "Continue"
try {
  git init -q
  git config core.autocrlf false   # avoid noisy LF->CRLF conversion warnings
  # Hugging Face requires binary files (model .pkl) to be stored via Git LFS.
  git lfs install --local | Out-Null
  git lfs track "*.pkl" | Out-Null
  git add .gitattributes
  git add -A
  git commit -qm "Deploy Credit Risk Engine to Hugging Face Space"
  git branch -M main
  git remote add space $SpaceUrl
  Write-Host "Pushing to $SpaceUrl (auth: HF username + WRITE token) ..."
  git push -f space main
  if ($LASTEXITCODE -ne 0) { throw "git push failed (exit $LASTEXITCODE)" }
  Write-Host "`nDone. Build progress: $SpaceUrl  ->  Logs tab."
}
finally { Pop-Location }
