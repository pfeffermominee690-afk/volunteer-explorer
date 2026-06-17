@echo off
cd /d "%~dp0"
echo Starting Volunteer Explorer...
echo.
if not exist node_modules (
  echo Installing dependencies, this may take a few minutes...
  call npm.cmd install
  echo.
)
echo Building the latest static page...
call npm.cmd run build
echo.
echo The page will be available at:
echo http://127.0.0.1:5174/
echo.
echo Keep this window open while using the app.
echo.
call npm.cmd run dev
pause
