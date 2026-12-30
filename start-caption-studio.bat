@echo off
setlocal
cd /d "%~dp0"
title ZYVONE Caption Studio
if exist ".venv\Scripts\python.exe" goto check
where py >nul 2>&1
if not errorlevel 1 (
  py -3 -c "import sys; assert (3,10) <= sys.version_info < (3,14)" >nul 2>&1
  if not errorlevel 1 (
    py -3 -m venv .venv
    goto check
  )
)
where python >nul 2>&1
if errorlevel 1 goto python_missing
python -c "import sys; assert (3,10) <= sys.version_info < (3,14)" >nul 2>&1
if errorlevel 1 goto python_missing
python -m venv .venv
:check
if not exist ".venv\Scripts\python.exe" goto failure
".venv\Scripts\python.exe" -c "import faster_whisper, imageio_ffmpeg" >nul 2>&1
if errorlevel 1 (
  echo First-time setup: installing free transcription and rendering packages...
  ".venv\Scripts\python.exe" -m pip install -r requirements.txt
  if errorlevel 1 goto failure
)
echo Opening Studio in your browser. Keep this window open while editing.
".venv\Scripts\python.exe" server.py --open
if errorlevel 1 goto failure
exit /b 0
:python_missing
echo Install Python 3.10 - 3.13 from python.org, tick Add Python to PATH, then run this file again.
pause
exit /b 1
:failure
echo Setup or server could not start. Review the error above. Internet is required for first-time setup.
pause
exit /b 1
