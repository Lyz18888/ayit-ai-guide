@echo off
chcp 65001 >nul
title 安阳工学院AI新生指南 - 一键启动

echo ==========================================
echo   安阳工学院AI新生指南 - 一键启动
echo ==========================================
echo.

:: 检查 Node.js 是否安装
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo  [X] 未检测到 Node.js，请先安装 Node.js
    echo.
    echo  下载地址：https://nodejs.org/
    echo.
    pause
    exit /b
)

echo  [OK] Node.js 已安装
echo.

:: 检查依赖是否已安装
if not exist "node_modules" (
    echo  [-] 正在安装依赖（首次启动需要，请稍候...）
    echo.
    call npm install localtunnel
    if %errorlevel% neq 0 (
        echo.
        echo  [X] 依赖安装失败，请检查网络连接后重试
        pause
        exit /b
    )
    echo.
    echo  [OK] 依赖安装完成
    echo.
)

echo  [-] 正在启动服务器...
echo  [-] 启动后会自动生成公网链接，请稍候...
echo  [-] 固定链接：https://ayit-ai-guide.loca.lt（如需修改请编辑 server.js）
echo.
echo  +---------------------------------------------+
echo  ^|  请在服务器启动后查看控制台中的公网链接    ^|
echo  ^|  复制链接发给任何人即可访问                ^|
echo  +---------------------------------------------+
echo.

node server.js

pause