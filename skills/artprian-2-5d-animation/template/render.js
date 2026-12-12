// Render frame JPEG deterministik lewat Chromium GPU (D3D11). Jalankan dari folder proyek.
//   node render.js <outDir> [from] [to]        frame yang sudah ada dilewati (FORCE=1 render ulang)
//   FRAMES=0,48,96 node render.js tmp/stills   hanya frame tertentu
//   Q='&scale=0.5' -> preview setengah resolusi;  MB=0 -> matikan motion blur (preview cepat)
//   ACTS=a3 -> hanya muat babak a3 (render rentang frame babak itu saja)
//   CPU=1 / GPU=0 -> paksa tanpa flag GPU.  Baris [gpu] menyebut renderer; SwiftShader = jatuh ke CPU.
// Diadaptasi dari bulan_terbelah/render.js (sudah terverifikasi GPU RTX 4080 SUPER).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const [, , out = 'out/frames', a, b] = process.argv;
const root = process.cwd();
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': mime[path.extname(p).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d); } });
});
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const cpu = process.env.CPU === '1' || process.env.GPU === '0';
  const args = cpu ? [] : ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'];
  const br = await chromium.launch({ channel: 'chromium', args });
  const SC = +(((process.env.Q || '').match(/scale=([\d.]+)/) || [])[1] || 1);
  const pg = await br.newPage({ viewport: { width: Math.round(1080 * SC), height: Math.round(1920 * SC) }, deviceScaleFactor: 1 });
  pg.on('console', (m) => { const s = m.text(); if (!s.includes('404')) console.log('[page]', s); });
  let dead = null; pg.on('pageerror', (e) => { dead = e.message; console.log('[err]', e.message); process.exitCode = 2; });
  await pg.goto(`http://localhost:${srv.address().port}/?x=1${process.env.Q || ''}${process.env.MB === '0' ? '&mb=0' : ''}${process.env.ACTS ? '&acts=' + process.env.ACTS : ''}`);
  const t00 = Date.now();
  while (!(await pg.evaluate(() => window.__READY === true).catch(() => false))) {
    if (dead) { await br.close(); srv.close(); process.exit(2); }
    if (Date.now() - t00 > 240000) { console.log('[err] timeout READY'); process.exit(2); }
    await new Promise((r) => setTimeout(r, 200));
  }
  const gpu = await pg.evaluate(() => window.__GPU);
  console.log(`[gpu] ${gpu}${/swiftshader|llvmpipe|software/i.test(gpu) ? '  <- PERINGATAN: render CPU' : ''}`);
  const dur = await pg.evaluate(() => window.__DURATION), FPS = 24;
  const from = a !== undefined ? +a : 0, to = b !== undefined ? +b : Math.round(dur * FPS) - 1;
  const list = process.env.FRAMES ? process.env.FRAMES.split(',').map(Number) : Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const dir = path.resolve(root, out); fs.mkdirSync(dir, { recursive: true });
  const t0 = Date.now(); let n = 0, skip = 0;
  for (const f of list) {
    const file = path.join(dir, `f${String(f).padStart(5, '0')}.jpg`);
    if (!process.env.FORCE && !process.env.FRAMES && fs.existsSync(file)) { skip++; continue; }
    await pg.evaluate((f) => window.frame(f), f);
    await pg.screenshot({ path: file, type: 'jpeg', quality: 95 });
    if (++n % 48 === 0) console.log(`frame ${f}/${to}  ${((Date.now() - t0) / n).toFixed(0)} ms/frame`);
  }
  console.log(`selesai: ${n} frame, ${skip} dilewati, ${((Date.now() - t0) / 1000).toFixed(1)} dtk`);
  await br.close(); srv.close();
})();
