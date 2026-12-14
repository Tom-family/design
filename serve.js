/* 心通通线框图 · 极简静态服务器（给同事用 IP 访问）
   用法：node serve.js  →  http://<本机IP>:8080/web/index.html  */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 8080);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

const server = http.createServer((req, res) => {
  let rel;
  try {
    rel = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
  } catch (e) {
    res.writeHead(400); return res.end('Bad Request');
  }
  if (rel === '/') { rel = '/web/index.html'; }
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT)) {           // 禁止越界
    res.writeHead(403); return res.end('Forbidden');
  }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end('<h3>404 找不到 ' + rel + '</h3><p>入口：<a href="/web/index.html">/web/index.html</a></p>');
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    fs.createReadStream(file).pipe(res);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const ips = [];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const n of nets[name] || []) {
      if (n.family === 'IPv4' && !n.internal) { ips.push(n.address); }
    }
  }
  console.log('后台线框站点已启动，共享给其他电脑用下面任意一条：');
  console.log('  本机          http://127.0.0.1:' + PORT + '/web/index.html');
  ips.forEach(ip => console.log('  同一局域网    http://' + ip + ':' + PORT + '/web/index.html'));
  ips.forEach(ip => console.log('  App 端线框    http://' + ip + ':' + PORT + '/app/index.html'));
  console.log('停止服务：Ctrl + C');
});
