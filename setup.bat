@echo off
REM One-time setup: installs everything and creates the database tables.
cd /d "%~dp0"
echo Installing backend packages...
call npm install --prefix backend || goto :error
echo Installing app packages...
call npm install --prefix frontend || goto :error
if not exist backend\.env (
  copy backend\.env.example backend\.env >nul
  echo.
  echo Created backend\.env - open it and fill in DATABASE_URL, then run setup.bat again.
  pause
  exit /b 1
)
if not exist backend\serviceAccountKey.json (
  echo.
  echo Put your Firebase service account file at backend\serviceAccountKey.json, then run setup.bat again.
  pause
  exit /b 1
)
echo Creating database tables...
call npm run migrate --prefix backend || goto :error
echo.
echo Setup finished. Double-click start.bat to run the app.
pause
exit /b 0
:error
echo.
echo Setup failed. Read the message above.
pause
exit /b 1
