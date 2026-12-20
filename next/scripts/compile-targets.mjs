// Compiles every painting into ONE multi-target MindAR file (static/media/ar/gallery.mind)
// so the lens recognises any folio without choosing first.
// Usage: node scripts/compile-targets.mjs   (needs Playwright's Chromium)
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const ORDER = ['hindol-main', 'dipak-main', 'megh-main', 'sri-main', 'malkauns-main', 'bhairav-main', 'todi-ragini'];
const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'mind-'));
for (const p of ORDER) {
	execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.resolve(root, '../static/images', `${p}.jpg`), '-vf', 'scale=-2:1000', '-q:v', '3', path.join(tmp, `${p}.jpg`)]);
}
const dist = path.resolve(root, 'node_modules/mind-ar/dist');
const server = http.createServer((req, res) => {
	const url = decodeURIComponent(req.url.split('?')[0]);
	const file = url.startsWith('/dist/') ? path.join(dist, url.slice(6)) : url === '/' ? null : path.join(tmp, url.slice(1));
	if (!file) {
		res.setHeader('content-type', 'text/html');
		return res.end('<!doctype html><script type="module">import {Compiler} from "/dist/mindar-image.prod.js"; window.Compiler = Compiler; window.ready = true;</script>');
	}
	if (!fs.existsSync(file)) { res.statusCode = 404; return res.end(); }
	res.setHeader('content-type', file.endsWith('.js') ? 'text/javascript' : 'image/jpeg');
	fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
page.on('console', (m) => console.log('[page]', m.text()));
await page.goto(`http://localhost:${port}/`);
await page.waitForFunction(() => window.ready, null, { timeout: 60000 });
const b64 = await page.evaluate(async (order) => {
	const imgs = await Promise.all(order.map((p) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = `/${p}.jpg`; })));
	const c = new window.Compiler();
	let last = -10;
	await c.compileImageTargets(imgs, (pr) => { if (pr - last >= 10) { last = pr; console.log(`progress ${pr.toFixed(0)}%`); } });
	const buf = await c.exportData();
	let s = ''; const u = new Uint8Array(buf);
	for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
	return btoa(s);
}, ORDER);
fs.mkdirSync(path.join(root, 'static/media/ar'), { recursive: true });
const out = path.join(root, 'static/media/ar/gallery.mind');
fs.writeFileSync(out, Buffer.from(b64, 'base64'));
console.log('wrote', out, fs.statSync(out).size, 'bytes;', 'target order:', ORDER.join(', '));
await browser.close();
server.close();
