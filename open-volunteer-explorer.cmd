@echo off
cd /d "%~dp0"
if not exist dist\volunteer-explorer.html (
  echo First run: building Volunteer Explorer...
  call npm.cmd install
  call npm.cmd run build
)
wscript.exe "%~dp0run-server-hidden.vbs"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:5175/"
