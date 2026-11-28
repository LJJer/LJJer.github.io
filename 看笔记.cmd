@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "PATH=F:\nvm\v24.21.0;%PATH%"

echo ==========================================
echo   看笔记：构建整站并启动预览（含搜索）
echo ==========================================
echo.

echo 正在构建（约 3 秒）...
call npm run build
if errorlevel 1 (
  echo.
  echo 构建失败，看上面的提示。
  pause
  exit /b 1
)

echo.
node scripts\serve.mjs preview 4321

echo.
pause
