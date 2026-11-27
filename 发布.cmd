@echo off
chcp 65001 >nul
cd /d "%~dp0"

git add -A
git diff --cached --quiet
if not errorlevel 1 (
  echo 没有需要发布的改动。
  pause
  exit /b 0
)

echo 将要发布这些改动：
echo.
git status --short
echo.
set /p confirm=确认发布？(Y/N):
if /i not "%confirm%"=="Y" (
  echo.
  echo 已取消，改动仍然留在本地。
  pause
  exit /b 0
)

git commit -m "更新笔记"
git push
if errorlevel 1 (
  echo.
  echo 推送失败。如果提示连不上 github.com，请先打开代理软件再重试。
  pause
  exit /b 1
)

echo.
echo 已推送。约 1 分钟后生效：https://ljjer.github.io/
echo.
pause
