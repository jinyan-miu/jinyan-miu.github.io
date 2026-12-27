@echo off
setlocal
cd /d "%~dp0"
if exist "..\.site-tools\node\node.exe" set "PATH=%CD%\..\.site-tools\node;%PATH%"
node scripts\new-note.mjs
if errorlevel 1 pause
