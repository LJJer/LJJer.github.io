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
node scripts\serve.mjs dev 4321

echo.
pause
