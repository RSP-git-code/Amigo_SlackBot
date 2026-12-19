@echo off
REM Keeps Amigo running: restarts it 10 seconds after any exit. Close this window to stop it.
cd /d "%~dp0"
title Amigo (leave this window open)
:loop
node src\app.js
echo Amigo stopped. Restarting in 10 seconds (close this window to quit)...
timeout /t 10 /nobreak >nul
goto loop
