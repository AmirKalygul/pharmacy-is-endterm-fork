@echo off
cd /d "%~dp0"
if exist "runtime\win-x64\node.exe" (
  "runtime\win-x64\node.exe" --disable-warning=ExperimentalWarning server.js
) else (
  node --disable-warning=ExperimentalWarning server.js
)
pause
