/**
 * 等端口真正能连上了，再打开浏览器。
 * 解决「脚本比服务器快，浏览器抢跑报 ERR_CONNECTION_REFUSED」的问题。
 *
 * 用法：node scripts/wait-and-open.mjs [端口] [网址] [--timeout=毫秒] [--dry]
 */
import net from 'node:net';
import { exec } from 'node:child_process';

const argv = process.argv.slice(2);
const flags = argv.filter((a) => a.startsWith('--'));
const plain = argv.filter((a) => !a.startsWith('--'));

const port = Number(plain[0] ?? 4321);
const url = plain[1] ?? `http://localhost:${port}`;
const dryRun = flags.includes('--dry');
const timeoutFlag = flags.find((f) => f.startsWith('--timeout='));
const timeout = timeoutFlag ? Number(timeoutFlag.split('=')[1]) : 60_000;

// Astro dev 只监听 IPv6 的 ::1，preview 可能监听 127.0.0.1，两个都要试
const HOSTS = ['::1', '127.0.0.1', 'localhost'];

const tryHost = (host) =>
  new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const done = (ok) => {
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(600);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });

const canConnect = async () => {
  for (const host of HOSTS) {
    if (await tryHost(host)) return true;
  }
  return false;
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const deadline = Date.now() + timeout;
let opened = false;

while (Date.now() < deadline) {
  if (await canConnect()) {
    opened = true;
    break;
  }
  await sleep(400);
}

if (!opened) {
  console.error(`等待 ${port} 端口超时（${timeout}ms），没有打开浏览器。`);
  process.exit(1);
}

if (dryRun) {
  console.log(`ready: ${url}`);
  process.exit(0);
}

exec(`explorer "${url}"`, { windowsHide: true }, () => {
  /* 打不开浏览器不影响服务器本身 */
});
console.log(`ready: ${url}`);
process.exit(0);