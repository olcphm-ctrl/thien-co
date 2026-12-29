@echo off
setlocal
cd /d "%~dp0"
title Thien Co - Ban do sao chiem tinh

where node >nul 2>nul
if errorlevel 1 (
  echo [Thien Co] Khong tim thay Node.js. Hay cai Node.js 18+ tu https://nodejs.org roi chay lai file nay.
  pause
  exit /b 1
)

if not exist "node_modules\express" (
  echo [Thien Co] Dang cai dat thu vien (npm install)...
  call npm install
  if errorlevel 1 (
    echo [Thien Co] npm install that bai. Kiem tra ket noi mang roi thu lai.
    pause
    exit /b 1
  )
)

echo [Thien Co] Dang khoi dong may chu tai http://127.0.0.1:8686 ...
start "" /min cmd /c "timeout /t 2 /nobreak >nul & start "" http://127.0.0.1:8686"
node server.js

echo.
echo [Thien Co] May chu da dung.
pause
