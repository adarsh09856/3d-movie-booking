@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22.13 or newer first.
  pause
  exit /b 1
)
if not exist node_modules\three\build\three.module.min.js (
  call npm ci
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
set "PORT=4176"
set "CINEMA_DB="
node -e "fetch('http://127.0.0.1:4176/').then(r=>r.text()).then(t=>process.exit(t.includes('Nocturne Cinema')?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
  start "" "http://127.0.0.1:4176/"
  exit /b 0
)
echo Opening Nocturne Cinema. Keep this window open while booking.
start "" /b node -e "setTimeout(()=>require('node:child_process').execFile('explorer.exe',['http://127.0.0.1:4176/']),1000)"
node server.mjs
if errorlevel 1 pause
