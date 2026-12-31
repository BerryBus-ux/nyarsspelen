@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Publicera
where git >nul 2>nul
if errorlevel 1 goto nogit
if not exist ".git" (
  git init -b main
  git remote add origin https://github.com/BerryBus-ux/nyarsspelen.git
)
git config user.name "BerryBus-ux"
git config user.email "323219784+BerryBus-ux@users.noreply.github.com"
git add -A
git diff --cached --quiet
if errorlevel 1 git commit -q -m "Uppdatering %date% %time:~0,5%"
echo.
echo Skickar till GitHub...
git push -u origin main
if errorlevel 1 goto fel
echo.
echo KLART. Vercel lägger ut den nya versionen inom ett par minuter.
goto slut
:nogit
echo Git är inte installerat på datorn.
goto slut
:fel
echo.
echo NÅGOT GICK FEL. Kopiera texten ovan och klistra in den till Claude.
:slut
echo.
pause
