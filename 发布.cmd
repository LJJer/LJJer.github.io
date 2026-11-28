@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "PROXY=http://127.0.0.1:7897"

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

rem 先按当前配置推；不通就换另一条路再试一次（代理开着/关着都能用）
echo.
echo 正在推送...
git push
if not errorlevel 1 goto success

echo.
echo 第一次失败，改用代理重试...
git -c "http.https://github.com.proxy=%PROXY%" push
if not errorlevel 1 goto success

echo.
echo 代理也不行，改回直连重试...
git -c "http.https://github.com.proxy=" push
if not errorlevel 1 goto success

echo.
echo 三条路都没通。请检查网络或代理软件是否开启。
echo 手动重试：git push
pause
exit /b 1

:success
echo.
echo 已推送。约 1 分钟后生效：https://ljjer.github.io/
echo.
pause