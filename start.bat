@echo off
REM Starts the backend and the Expo app in two windows.
cd /d "%~dp0"
if not exist backend\node_modules ( echo Run setup.bat first. & pause & exit /b 1 )
if not exist frontend\node_modules ( echo Run setup.bat first. & pause & exit /b 1 )
start "Skill Up Chat - Backend" cmd /k "cd /d "%~dp0backend" && npm run dev"
start "Skill Up Chat - App" cmd /k "cd /d "%~dp0frontend" && npx expo start"
echo Backend and app are starting in two new windows.
echo Scan the QR code in the App window with Expo Go on your phone (same Wi-Fi).
