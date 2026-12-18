@echo off
cd /d "%~dp0"
node "apps\connector\index.mjs" --open
if errorlevel 1 pause
