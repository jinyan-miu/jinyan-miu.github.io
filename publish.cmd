@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
if exist "..\.site-tools\node\node.exe" set "PATH=%CD%\..\.site-tools\node;%PATH%"
where.exe git.exe >nul 2>nul
if errorlevel 1 if exist "..\.site-tools\git-dir.txt" (
  for /f "usebackq delims=" %%G in ("..\.site-tools\git-dir.txt") do if exist "%%G\git.exe" set "PATH=%%G;%PATH%"
)
where.exe git.exe >nul 2>nul
if errorlevel 1 (
  echo Git not found. Please install Git for Windows.
  pause
  exit /b 1
)
node scripts\publish.mjs
pause
