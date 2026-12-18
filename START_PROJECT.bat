@echo off
setlocal
cd /d "%~dp0"
title Booknest Library Management System
if not exist .env (echo .env not found. Run INSTALL_AND_RUN.bat first.& pause & exit /b 1)
if not exist node_modules (echo Dependencies missing. Run INSTALL_AND_RUN.bat first.& pause & exit /b 1)
echo Checking MongoDB Windows service...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=Get-Service -Name MongoDB -ErrorAction SilentlyContinue; if($s -and $s.Status -ne 'Running'){Start-Service MongoDB; Start-Sleep -Seconds 2}; if($s){(Get-Service MongoDB).Status}else{'MongoDB Windows service not found; the configured MongoDB URI will be tested by Node.js.'}"
echo.
call npm.cmd start
pause
