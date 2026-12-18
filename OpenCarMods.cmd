@echo off
cd /d "%~dp0"
if not exist "apps\desktop\dist\OpenCarMods\OpenCarMods.exe" (
  call npm run desktop:build
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
start "" "%~dp0apps\desktop\dist\OpenCarMods\OpenCarMods.exe"
