@echo off
chcp 65001 >nul
cd /d "%~dp0"
rem 本机 Node 24（Astro 7 要求 >=22.23.4）
set "PATH=F:\nvm\v24.21.0;%PATH%"

netstat -an | findstr ":4321" | findstr /i "LISTENING" >nul
if not errorlevel 1 (
  echo 4321 端口已被占用，可能「看笔记.cmd」还开着。
  echo 请先关掉那个窗口，再运行本脚本。
  pause
  exit /b 1
)

echo 写作模式：改动保存后浏览器会自动刷新。
echo 提示：这个模式没有搜索索引，想看搜索请用「看笔记.cmd」。
start "" /min cmd /c "timeout /t 3 >nul & explorer http://localhost:4321"
call npm run dev