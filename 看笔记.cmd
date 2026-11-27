@echo off
chcp 65001 >nul
cd /d "%~dp0"
rem 本机 Node 24（Astro 7 要求 >=22.23.4）
set "PATH=F:\nvm\v24.21.0;%PATH%"

netstat -an | findstr ":4321" | findstr /i "LISTENING" >nul
if not errorlevel 1 (
  echo 已经有一个实例在 4321 端口运行，直接打开浏览器。
  explorer "http://localhost:4321"
  exit /b 0
)

echo 正在构建站点，约 3 秒...
call npm run build
if errorlevel 1 goto fail

start "" /min cmd /c "timeout /t 2 >nul & explorer http://localhost:4321"
call npm run preview -- --port 4321
exit /b 0

:fail
echo.
echo 构建失败。当前 Node 版本：
node -v
echo 需要 Node 24，可用：nvm use 24
pause