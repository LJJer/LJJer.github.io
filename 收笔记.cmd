@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "PATH=F:\nvm\v24.21.0;%PATH%"

echo ==========================================
echo   收笔记：把 inbox 里的文件转成站内笔记
echo ==========================================
echo.

node scripts\inbox.mjs
if errorlevel 1 (
  echo.
  echo 转换出错了，看上面的提示。
  pause
  exit /b 1
)

echo.
echo 正在准备预览...
netstat -an | findstr ":4321" | findstr /i "LISTENING" >nul
if not errorlevel 1 (
  echo 已经有一个预览在 4321 端口运行，直接打开浏览器。
  echo 如果没看到新笔记，先把那个黑窗口关掉，再运行一次本脚本。
  pause
  start "" http://localhost:4321
  exit /b 0
)

start "" /min cmd /c "timeout /t 4 >nul & explorer http://localhost:4321"
call npm run dev
