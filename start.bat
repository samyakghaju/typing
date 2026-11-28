@echo off
setlocal
title samyaktypes
cd /d "%~dp0"

echo.
echo   samyaktypes - typing practice
echo   -----------------------------
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo   Node.js is not installed. Opening the download page...
  echo   Install the LTS version, then run start.bat again.
  start "" https://nodejs.org/
  pause
  exit /b 1
)

rem Install packages on first run, or when package.json changed since the last install
set NEED_INSTALL=0
if not exist "node_modules\.package-lock.json" set NEED_INSTALL=1
if "%NEED_INSTALL%"=="0" (
  powershell -NoProfile -Command "if ((Get-Item package.json).LastWriteTime -gt (Get-Item 'node_modules\.package-lock.json').LastWriteTime) { exit 1 }"
  if errorlevel 1 set NEED_INSTALL=1
)
if "%NEED_INSTALL%"=="1" (
  echo   Installing packages, this takes a minute...
  call npm install
  if errorlevel 1 (
    echo   npm install failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)

if /i "%~1"=="dev" goto dev

rem Build on first run, or when any source file is newer than the last build
set NEED_BUILD=0
if not exist ".next\BUILD_ID" set NEED_BUILD=1
if "%NEED_BUILD%"=="0" (
  powershell -NoProfile -Command "$b=(Get-Item '.next\BUILD_ID').LastWriteTime; $n=(Get-ChildItem src,public -Recurse -File | Measure-Object LastWriteTime -Maximum).Maximum; foreach($f in 'package.json','next.config.ts'){ if((Get-Item $f).LastWriteTime -gt $n){$n=(Get-Item $f).LastWriteTime} }; if ($n -gt $b) { exit 1 }"
  if errorlevel 1 set NEED_BUILD=1
)
if "%NEED_BUILD%"=="1" (
  echo   Building the app...
  call npm run build
  if errorlevel 1 (
    echo   Build failed. See the errors above.
    pause
    exit /b 1
  )
)

echo   Starting at http://localhost:3000  (close this window to stop)
start "" cmd /c "timeout /t 3 /nobreak >nul & start http://localhost:3000"
call npm start
goto end

:dev
echo   Dev mode with live reload at http://localhost:3000
start "" cmd /c "timeout /t 5 /nobreak >nul & start http://localhost:3000"
call npm run dev

:end
pause
