@echo off
chcp 65001 >nul
cd /d "%~dp0"
if exist "%~dp0.venv\Scripts\python.exe" (
    "%~dp0.venv\Scripts\python.exe" "%~dp0desktop_pet.py"
) else (
    python "%~dp0desktop_pet.py"
)
if errorlevel 1 (
    echo.
    echo [错误] 启动失败，请确认已安装 Python 3.10+ 并执行：pip install -r requirements.txt
    pause
)
