@echo off
cd /d "%~dp0"
if exist "%~dp0.venv\Scripts\python.exe" (
    "%~dp0.venv\Scripts\python.exe" "%~dp0scripts\create_shortcut.py"
) else (
    python "%~dp0scripts\create_shortcut.py"
)
pause
