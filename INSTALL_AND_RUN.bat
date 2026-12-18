@echo off
setlocal
cd /d "%~dp0"
title Booknest - First Time Setup
 echo =============================================
 echo       BOOKNEST LIBRARY MANAGEMENT SYSTEM
 echo                 FIRST SETUP
 echo =============================================
echo.
where node >nul 2>nul
if errorlevel 1 (echo Node.js is not installed. Install Node.js LTS first.& pause & exit /b 1)
node -v
where npm >nul 2>nul
if errorlevel 1 (echo npm is not available.& pause & exit /b 1)
node scripts\init-env.js
if errorlevel 1 (echo Could not create .env.& pause & exit /b 1)
echo Configure MONGODB_URI in .env if you use MongoDB Atlas.
echo Optional: set ADMIN_EMAIL and ADMIN_PASSWORD to create your admin login.
echo.
echo Installing dependencies...
call npm.cmd install
if errorlevel 1 (echo Dependency installation failed.& pause & exit /b 1)
echo.
echo Running backend syntax check...
call npm.cmd run check
if errorlevel 1 (pause & exit /b 1)
echo.
echo Setup complete. Configure .env, ensure MongoDB is running, then run START_PROJECT.bat.
pause
