@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "PATH=F:\nvm\v24.21.0;%PATH%"

echo ==========================================
echo   看笔记：构建整站并启动预览（含搜索）
echo ==========================================
echo.

echo 正在构建，约 3 秒...
call npm run build
if errorlevel 1 (
  echo.
  echo 构建失败，看上面的提示。
  pause
  exit /b 1
)

echo.
echo 正在启动预览，服务就绪后会自动打开浏览器...
echo 用完请按 Ctrl+C 停止。
echo.

start "" /min node scripts\wait-and-open.mjs 4321 http://localhost:4321
node node_modules\astro\bin\astro.mjs preview --port 4321

echo.
echo 预览服务已停止。
pause
