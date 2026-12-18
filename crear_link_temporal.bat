@echo off
setlocal
title Portal Goberna - Enlace temporal
chcp 65001 >nul
color 0A
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo   [ FAIL ] Node.js no esta instalado o no esta en el PATH.
  pause
  goto :EOF
)

call node scripts\instalar.js
node bin\tunnel.js
pause
