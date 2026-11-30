$ErrorActionPreference = 'Stop'

# Clear expired environment token so native gh CLI auth is used
Remove-Item Env:GH_TOKEN, Env:GITHUB_TOKEN -ErrorAction SilentlyContinue

Write-Host "=== Step 1: Checking GitHub CLI ===" -ForegroundColor Cyan
gh auth status 2>$null
if ($LASTEXITCODE -ne 0) {
  Write-Host "Please sign in to GitHub now..." -ForegroundColor Yellow
  gh auth login
}

$repoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $repoRoot

$hasOrigin = (git remote) -contains 'origin'
if (-not $hasOrigin) {
  Write-Host "Creating public GitHub repository 'sai-chhaya-photography' and pushing..." -ForegroundColor Cyan
  gh repo create sai-chhaya-photography --public --source . --remote origin --push
} else {
  Write-Host "Pushing latest commits to GitHub origin/main..." -ForegroundColor Cyan
  git push -u origin main
}

Write-Host "`n=== Step 2: Checking Vercel CLI ===" -ForegroundColor Cyan
vercel whoami 2>$null
if ($LASTEXITCODE -ne 0) {
  Write-Host "Please sign in to Vercel now..." -ForegroundColor Yellow
  vercel login
}

Write-Host "`nDeploying Website 1 (Cinema Camera Edition) to Vercel..." -ForegroundColor Cyan
Set-Location (Join-Path $repoRoot 'cinema-edition')
vercel --prod --yes

Write-Host "`nDeploying Website 2 (Optical Glass Circle Edition) to Vercel..." -ForegroundColor Cyan
Set-Location (Join-Path $repoRoot 'circle-edition')
vercel --prod --yes

Set-Location $repoRoot
Write-Host "`nDone! For Puter links, drag Desktop\sai-chhaya-cinema-website and Desktop\sai-chhaya-circle-website onto https://puter.com -> Right-click -> Host as Website." -ForegroundColor Green
