/**
 * 托管 Astro 服务器：启动后自己等端口就绪，再打开浏览器。
 * 一个进程树，一个窗口，不依赖外部小窗或 sleep 猜时间。
 *
 * 用法：node scripts/serve.mjs [dev|preview] [端口]
 */
import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';

const mode = process.argv[2] === 'preview' ? 'preview' : 'dev';
const port = Number(process.argv[3] ?? 4321);
const root = process.cwd();
const cli = path.join(root, 'node_modules', 'astro', 'bin', 'astro.mjs');
const url = `http://localhost:${port}`;

// Astro dev 只监听 IPv6 的 ::1，preview 可能监听 127.0.0.1，两个都试
const HOSTS = ['::1', '127.0.0.1'];

const tryHost = (host) =>
  new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const done = (ok) => {
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(500);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });

const isUp = async () => {
  for (const host of HOSTS) {
    if (await tryHost(host)) return true;
  }
  return false;
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const openBrowser = (target) => {
  spawn('cmd', ['/c', 'start', '', target], { windowsHide: true, detached: true, stdio: 'ignore' }).unref();
};

// 端口已经有人在服务（比如上次忘了关，或另开了一个窗口），就不要再起一个
if (await isUp()) {
  console.log(`已经有一个预览在 ${url} 运行，直接打开浏览器。`);
  if (process.env.SERVE_NO_OPEN === '1') {
    console.log('（测试模式：跳过打开浏览器）');
  } else {
    openBrowser(url);
  }
  process.exit(0);
}

const args = mode === 'preview' ? [cli, 'preview', '--port', String(port)] : [cli, 'dev', '--port', String(port)];

console.log(`启动 ${mode} 服务器（端口 ${port}）...\n`);

const child = spawn(process.execPath, args, { cwd: root, stdio: 'inherit' });

child.on('error', (error) => {
  console.error('启动失败：', error.message);
  process.exit(1);
});

child.on('exit', (code) => {
  console.log(`\n服务器已停止（退出码 ${code ?? 0}）。`);
  process.exit(code ?? 0);
});

// 等端口真的能连上，再打开浏览器
(async () => {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (await isUp()) {
      console.log(`\n服务已就绪：${url}`);
      if (process.env.SERVE_NO_OPEN === '1') {
        console.log('（测试模式：跳过打开浏览器）\n');
        return;
      }
      openBrowser(url);
      console.log('已在浏览器中打开；没反应的话手动复制上面的地址。\n');
      return;
    }
    await sleep(300);
  }
  console.log(`\n等了 60 秒还没起来，请手动打开 ${url}`);
})();

const shutdown = () => {
  child.kill();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);