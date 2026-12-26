param(
  [ValidateSet("dev", "prod")]
  [string]$Mode = "dev"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$beDir = Join-Path $root "product-shopthethao\ShopeTheThao_backend_stringboot"
$feDir = Join-Path $root "product-shopthethao\ShopeTheThao_frontend_react"

if (-not $env:JAVA_HOME -and (Test-Path "C:\Program Files\Java\jdk-17")) {
  $env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
}

Write-Host "=== StyleStore Fast Launcher (Mode: $Mode) ===" -ForegroundColor Cyan

# Fallback to backend Maven Wrapper when global mvn is not in PATH (PowerShell 5.1 compatible)
$mvnCmd = if (Get-Command mvn -ErrorAction SilentlyContinue) {
  "mvn"
} elseif (Test-Path (Join-Path $beDir "mvnw.cmd")) {
  ".\mvnw.cmd"
} else {
  throw "Neither global 'mvn' nor '$beDir\mvnw.cmd' was found."
}
Write-Host "Using Maven command: $mvnCmd" -ForegroundColor DarkGray

if ($Mode -eq "prod") {
  $war = Join-Path $beDir "target\ShopeTheThao-0.0.1-SNAPSHOT.war"
  if (-not (Test-Path $war)) {
    Write-Host "Building Backend WAR..." -ForegroundColor Yellow
    Push-Location $beDir
    try {
      & $mvnCmd package -DskipTests
      if ($LASTEXITCODE -ne 0) { throw "Backend Maven build failed (exit $LASTEXITCODE)." }
    } finally {
      Pop-Location
    }
  }
  $buildIdx = Join-Path $feDir "build\index.html"
  if (-not (Test-Path $buildIdx)) {
    Write-Host "Building Frontend Vite bundle..." -ForegroundColor Yellow
    Push-Location $feDir
    try {
      npm run build
      if ($LASTEXITCODE -ne 0) { throw "Frontend Vite build failed (exit $LASTEXITCODE)." }
    } finally {
      Pop-Location
    }
  }

  Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$beDir'; `$env:JAVA_HOME='$env:JAVA_HOME'; java -XX:TieredStopAtLevel=1 -Dspring.main.lazy-initialization=true -Dspring.jmx.enabled=false -Dspring.datasource.hikari.minimum-idle=2 -jar '$war'"
  Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$feDir'; npm run preview"
  Write-Host "Started Fast Production Mode: FE http://localhost:3000 | BE http://localhost:8081" -ForegroundColor Green
} else {
  Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$beDir'; `$env:JAVA_HOME='$env:JAVA_HOME'; $mvnCmd spring-boot:run"
  Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$feDir'; npm run dev"
  Write-Host "Started Fast Dev Mode: FE http://localhost:3000 (Vite) | BE http://localhost:8081 (dev profile + TieredStopAtLevel=1)" -ForegroundColor Green
}
