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
echo 正在启动预览，服务就绪后会自动打开浏览器...
echo 用完请按 Ctrl+C 停止。
echo.

start "" /min node scripts\wait-and-open.mjs 4321 http://localhost:4321
node node_modules\astro\bin\astro.mjs dev

echo.
echo 预览服务已停止。
pause
