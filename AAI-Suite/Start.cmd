@echo off
cd /d "%~dp0"
where ffmpeg >nul 2>&1 || winget install -e --id Gyan.FFmpeg
where deno >nul 2>&1 || winget install -e --id DenoLand.Deno
set "PATH=%LOCALAPPDATA%\Microsoft\WinGet\Links;%PATH%"
where ffmpeg || goto missing
where deno || goto missing
if not exist .venv\Scripts\python.exe python -m venv .venv
.venv\Scripts\python.exe -m pip install -U "yt-dlp[default]"
.venv\Scripts\python.exe server.py %*
pause
exit /b
:missing
echo Install FFmpeg and Deno, then reopen Start.cmd.
pause
