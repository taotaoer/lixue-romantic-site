@echo off
echo ========================================
echo       给李雪的浪漫表白程序
echo ========================================

REM 检查Python
python --version >nul 2>&1
if errorlevel 1 (
    echo 错误: 未找到Python，请先安装Python 3.8+
    pause
    exit /b 1
)

REM 创建虚拟环境
if not exist "venv" (
    echo 创建虚拟环境...
    python -m venv venv
)

REM 激活虚拟环境
call venv\Scripts\activate.bat

REM 安装依赖
echo 安装依赖...
pip install -r requirements.txt

REM 启动应用
echo.
echo 正在启动浪漫表白程序...
echo 请打开浏览器访问：http://localhost:5000
echo.
echo 按 Ctrl+C 停止程序
echo.

python app.py

pause