@echo off
setlocal
cd /d "%~dp0"
if exist "..\.site-tools\node\node.exe" set "PATH=%CD%\..\.site-tools\node;%PATH%"
if not exist node_modules\.bin\vitepress.cmd (
  call npm.cmd ci
  if errorlevel 1 goto fail
)
call npm.cmd run dev -- --host 127.0.0.1 --open
if not errorlevel 1 exit /b 0
:fail
echo Could not start the site. See README.md for instructions.
pause
