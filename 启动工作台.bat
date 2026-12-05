@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ============================================
echo   月相 · 塔罗案例工作台
echo ============================================
echo.

:: 检查 Node.js 是否已安装
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Node.js，请先安装 Node.js 18+
    echo 下载地址：https://nodejs.org/
    pause
    exit /b 1
)

:: 检查依赖是否已安装，未安装则自动执行 npm install
if not exist "node_modules" (
    echo [提示] 首次运行，正在安装依赖...
    call npm install
    if %errorlevel% neq 0 (
        echo [错误] 依赖安装失败，请检查网络或手动执行 npm install
        pause
        exit /b 1
    )
    echo.
    echo [完成] 依赖安装成功
    echo.
)

:: 启动开发服务器
echo [启动] 正在启动开发服务器...
echo [提示] 启动后将自动打开浏览器，地址 http://127.0.0.1:5173/
echo [提示] 按 Ctrl+C 可停止服务器
echo.

:: 延迟几秒后打开浏览器
start "" powershell -command "Start-Sleep -Seconds 4; Start-Process 'http://127.0.0.1:5173/'"

:: 启动 Vite 开发服务器
call npm run dev
