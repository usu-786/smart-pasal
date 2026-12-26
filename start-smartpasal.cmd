@echo off
title SmartPasal - local server
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. Install it from https://nodejs.org and run this file again.
  pause
  exit /b 1
)
start "" /b cmd /c "ping -n 3 127.0.0.1 >nul & start "" http://127.0.0.1:8091/"
if exist ".env" (
  echo Online mode: starting server.mjs (login works from any device on your network).
  node server.mjs
) else (
  echo Offline demo mode: no .env found, so serving static files only.
  echo For online login, copy .env.example to .env and fill in your Supabase values.
  node serve.mjs
)
echo.
echo Server stopped.
pause
