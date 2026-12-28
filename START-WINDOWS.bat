@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Cai Node.js 24 tai https://nodejs.org/ roi chay lai.
  pause
  exit /b 1
)
node scripts/start-team.mjs
pause
