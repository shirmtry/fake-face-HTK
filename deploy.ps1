Set-Location D:\hand-face-3d
Write-Host "Building production bundle on D:\hand-face-3d\dist ..." -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) {
  Write-Host "Build failed!" -ForegroundColor Red
  exit 1
}
Write-Host "Starting local production server on http://localhost:4173 ..." -ForegroundColor Green
npm run preview -- --port 4173
