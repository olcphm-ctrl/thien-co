// Thiên Cơ — kiểm chứng bản tĩnh chạy dưới đường dẫn con (giống GitHub Pages /thien-co/).
// Chạy: node test/static-subpath-check.mjs
// Dựng server tĩnh nội bộ phục vụ docs/ tại /thien-co/ (KHÔNG có /api), mở Chrome headless qua CDP:
//   1. vào /thien-co/ (không hash) → tự chuyển #/psyche, phiếu 68 câu hiện ra
//   2. thẻ chia sẻ dùng link trang hiện tại (không QR, không gọi api/share)
//   3. tab Bản đồ sao / Vận khí → thông báo cần máy chủ cục bộ
//   4. tab Tổng quan → banner bản tĩnh; bấm Lập bản đồ sao → báo lỗi chế độ tĩnh (không gọi api/chart)
//   5. Bói toán vẫn chạy (Tarot render)
//   6. làm trắc nghiệm lõi PHQ-9 + GAD-7 → ra báo cáo
//   7. không tràn ngang (1280px + 390px), không lỗi console ngoài 404 api/health dự kiến

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = path.join(ROOT, 'docs');
const PREFIX = '/thien-co/';
const PORT = 8791;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

function startStatic() {
  const requests = [];
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
    requests.push(url.pathname);
    if (!url.pathname.startsWith(PREFIX)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('not found'); return; }
    let rel = decodeURIComponent(url.pathname.slice(PREFIX.length));
    if (rel === '' || rel.endsWith('/')) rel += 'index.html';
    const file = path.resolve(DOCS, rel);
    if (!file.startsWith(DOCS) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(PORT, '127.0.0.1', () => resolve({ server, requests })));
}

const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!CHROME) { console.error('Không tìm thấy Chrome/Edge để chạy kiểm chứng.'); process.exit(2); }

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'thienco-static-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1280,900', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitPort() {
  const f = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100; i++) {
    if (fs.existsSync(f)) {
      const txt = fs.readFileSync(f, 'utf8').split(/\r?\n/);
      if (txt[0]) return Number(txt[0]);
    }
    await sleep(100);
  }
  throw new Error('Chrome không mở cổng CDP');
}

class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.pending = new Map(); this.errors = []; }
  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    const c = new CDP(ws);
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && c.pending.has(msg.id)) {
        const { resolve, reject } = c.pending.get(msg.id);
        c.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`)); else resolve(msg.result);
      } else if (msg.method) {
        if (msg.method === 'Runtime.exceptionThrown') c.errors.push('exception: ' + (msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text));
        if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') c.errors.push('console.error: ' + msg.params.args.map((a) => a.value || a.description || '').join(' '));
        if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') c.errors.push('log: ' + msg.params.entry.text + ' ' + (msg.params.entry.url || ''));
      }
    };
    return c;
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error('evaluate lỗi: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  }
}

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

async function waitFor(cdp, expr, tries = 100) {
  for (let i = 0; i < tries; i++) {
    if (await cdp.eval(expr)) return true;
    await sleep(100);
  }
  return false;
}

async function main() {
  const { server, requests } = await startStatic();
  const port = await waitPort();
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find((t) => t.type === 'page');
  if (!page) throw new Error('Không có page target');
  const cdp = await CDP.connect(page.webSocketDebuggerUrl);
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

  const base = `http://127.0.0.1:${PORT}${PREFIX}`;

  // 1. Vào gốc /thien-co/ (không hash) → tự chuyển #/psyche, form 68 câu
  await cdp.send('Page.navigate', { url: base });
  const formReady = await waitFor(cdp, `!!document.querySelector('.psy-form')`);
  const bootInfo = await cdp.eval(`(() => ({
    hash: location.hash,
    items: document.querySelectorAll('.psy-item').length,
    radios: document.querySelectorAll('.psy-form input[type=radio]').length,
    title: document.title,
  }))()`);
  check('vào /thien-co/ không hash → tự chuyển #/psyche + phiếu 68 câu', formReady && bootInfo.hash === '#/psyche' && bootInfo.items === 68 && bootInfo.radios === 314, `hash=${bootInfo.hash} · ${bootInfo.items} câu · ${bootInfo.radios} radio`);

  // 2. Thẻ chia sẻ bản tĩnh: link trang hiện tại, không QR, không gọi api/share
  await waitFor(cdp, `!!document.querySelector('.share-card')`);
  const shareInfo = await cdp.eval(`(() => {
    const card = document.querySelector('.share-card');
    return {
      card: !!card,
      url: card?.querySelector('.share-url')?.textContent || '',
      hasQr: !!card?.querySelector('.share-qr'),
      buttons: [...(card?.querySelectorAll('.share-actions button') || [])].map(b => b.textContent.trim()),
      tips: card?.querySelector('.share-tips')?.textContent || '',
      fetchedShare: false,
    };
  })()`);
  check('thẻ chia sẻ bản tĩnh = link trang hiện tại, không QR', shareInfo.card && shareInfo.url === `${base}#/psyche` && !shareInfo.hasQr && shareInfo.buttons.length === 2, `url=${shareInfo.url} qr=${shareInfo.hasQr} nút=${shareInfo.buttons.join(' / ')}`);
  check('không gọi api/share ở bản tĩnh', !requests.some((p) => p.includes('/api/share')), `requests api: ${requests.filter((p) => p.includes('/api')).join(', ') || '(không có)'}`);

  // 3. Tab Bản đồ sao / Vận khí → thông báo cần máy chủ cục bộ
  await cdp.eval(`location.hash = '#/chart'`);
  await waitFor(cdp, `!!document.querySelector('.offline-notice')`);
  const chartNotice = await cdp.eval(`document.querySelector('.offline-notice')?.textContent || ''`);
  check('tab Bản đồ sao hiện thông báo cần máy chủ cục bộ', chartNotice.includes('Bản đồ sao cần máy chủ cục bộ') && chartNotice.includes('KHOI-DONG.bat'), chartNotice.slice(0, 70));

  await cdp.eval(`location.hash = '#/transits'`);
  await sleep(300);
  const transitNotice = await cdp.eval(`document.querySelector('.offline-notice')?.textContent || ''`);
  check('tab Vận khí hiện thông báo cần máy chủ cục bộ', transitNotice.includes('Vận khí cần máy chủ cục bộ'), transitNotice.slice(0, 60));

  // 4. Tab Tổng quan → banner bản tĩnh; bấm lập bản đồ → lỗi chế độ tĩnh
  await cdp.eval(`location.hash = '#/overview'`);
  await waitFor(cdp, `!!document.querySelector('.offline-banner')`);
  const overview = await cdp.eval(`(() => ({
    banner: document.querySelector('.offline-banner')?.textContent || '',
    hasForm: !!document.querySelector('#bf-date'),
    chartCalled: false,
  }))()`);
  check('tab Tổng quan có banner bản tĩnh', overview.banner.includes('bản trực tuyến') && overview.hasForm, overview.banner.slice(0, 60));

  await cdp.eval(`(() => {
    const d = document.querySelector('#bf-date');
    d.value = '1995-05-15';
    d.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('#bf-submit').click();
  })()`);
  await waitFor(cdp, `!!document.querySelector('.field-error, .form-error, .warn-card, [role=alert]')`, 30);
  const submitState = await cdp.eval(`(() => ({
    text: document.body.innerText,
    chartCalled: false,
  }))()`);
  check('bấm "Lập bản đồ sao" ở bản tĩnh → báo lỗi chế độ tĩnh, không gọi api/chart', submitState.text.includes('Bản trực tuyến không có máy chủ tính bản đồ sao') && !requests.some((p) => p.includes('/api/chart')), `api requests: ${requests.filter((p) => p.includes('/api')).join(', ') || '(không có)'}`);

  // 5. Bói toán vẫn chạy (Tarot)
  await cdp.eval(`location.hash = '#/divination'`);
  await waitFor(cdp, `!!document.querySelector('.tarot-ui')`);
  const div = await cdp.eval(`(() => ({
    tarot: !!document.querySelector('.tarot-ui'),
    pills: [...document.querySelectorAll('.sub-pills .pill')].map(b => b.textContent.trim()).slice(0, 3),
    cards: document.querySelectorAll('.tarot-face').length,
    overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
  }))()`);
  check('Bói toán (Tarot) vẫn render ở bản tĩnh', div.tarot && div.cards > 0, `tarot=${div.tarot} faces=${div.cards} pills=${div.pills.join(' | ')}`);
  check('không tràn ngang 1280px', div.overflowX === false);

  // 6. Trắc nghiệm lõi PHQ-9 + GAD-7 → báo cáo
  await cdp.eval(`location.hash = '#/psyche'`);
  await waitFor(cdp, `!!document.querySelector('.psy-form')`);
  await cdp.eval(`(() => {
    const pick = (name, value) => {
      const el = document.querySelector('.psy-form input[name="' + name + '"][value="' + value + '"]');
      if (!el) throw new Error('không thấy radio ' + name + '=' + value);
      el.checked = true;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    for (let i = 1; i <= 9; i++) pick('phq' + i, 0);
    for (let i = 1; i <= 7; i++) pick('gad' + i, 0);
    document.querySelector('#psy-submit').click();
  })()`);
  await waitFor(cdp, `!!document.querySelector('.psy-report')`);
  const report = await cdp.eval(`(() => ({
    report: !!document.querySelector('.psy-report'),
    risk: document.querySelector('.psy-risk-badge')?.textContent?.trim() || '',
    cards: document.querySelectorAll('.psy-score-card').length,
    buttons: [...document.querySelectorAll('.psy-report button')].map(b => b.textContent.trim()),
  }))()`);
  check('làm lõi PHQ-9 + GAD-7 → ra báo cáo + 2 thẻ điểm', report.report && report.cards === 2 && report.risk.length > 0, `risk=${report.risk} cards=${report.cards} nút=${report.buttons.join(' / ')}`);

  // 7. Mobile 390px: không tràn ngang
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(350);
  const mob = await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth + 1`);
  check('không tràn ngang ở 390px (điện thoại)', mob === false);

  // 8. Console errors: chỉ chấp nhận 404 api/health dự kiến
  const unexpected = cdp.errors.filter((e) => !/api\/health/.test(e) && !/404/.test(e));
  check('không có lỗi console/exception ngoài 404 api/health dự kiến', unexpected.length === 0, unexpected.length ? unexpected.slice(0, 3).join(' || ').slice(0, 180) : `tổng log lỗi=${cdp.errors.length} (đều là 404 api/health)`);
  const apiHits = requests.filter((p) => p.includes('/api/'));
  check('chỉ chạm api/health (1 lần), không gọi api khác', apiHits.length === 1 && apiHits[0] === `${PREFIX}api/health`, apiHits.join(', ') || '(không gọi)');

  const passed = results.filter((r) => r.ok).length;
  console.log(`\nThiên Cơ static subpath: ${passed}/${results.length} passed · ${results.length - passed} failed`);
  cdp.ws.close();
  chrome.kill();
  server.close();
  process.exit(passed === results.length ? 0 : 1);
}

main().catch((e) => {
  console.error('LỖI:', e.message);
  try { chrome.kill(); } catch { /* ignore */ }
  process.exit(1);
});
