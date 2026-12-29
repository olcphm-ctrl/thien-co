// Thiên Cơ — kiểm chứng giao diện Tâm lý bằng Chrome headless qua CDP (không cần thư viện ngoài).
// Chạy: node test/browser-psych-check.mjs   (server phải đang chạy ở http://127.0.0.1:8686)
// Bao phủ: nạp tab Tâm lý, phiếu 68 câu, chấm điểm luồng bình thường + luồng khủng hoảng (câu 9),
// lưu lịch sử sau reload, nút làm lại, pill "Luận giải bản đồ sao" khi chưa có lá số, lỗi console, tràn ngang.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const APP = process.env.THIENCO_URL || 'http://127.0.0.1:8686';
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!CHROME) { console.error('Không tìm thấy Chrome/Edge để chạy kiểm chứng.'); process.exit(2); }

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'thienco-cdp-'));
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
  constructor(ws) { this.ws = ws; this.id = 0; this.pending = new Map(); this.events = []; this.errors = []; }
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
        c.events.push(msg);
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

async function main() {
  const port = await waitPort();
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find((t) => t.type === 'page');
  if (!page) throw new Error('Không có page target');
  const cdp = await CDP.connect(page.webSocketDebuggerUrl);
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

  await cdp.send('Page.navigate', { url: `${APP}/#/psyche` });
  // chờ app render form lần đầu
  for (let i = 0; i < 100; i++) {
    const ready = await cdp.eval(`!!document.querySelector('.psy-form')`);
    if (ready) break;
    await sleep(100);
  }

  const formInfo = await cdp.eval(`(() => {
    const items = document.querySelectorAll('.psy-item').length;
    const radios = document.querySelectorAll('.psy-form input[type=radio]').length;
    const pills = [...document.querySelectorAll('.sub-pills .pill')].map(b => b.textContent.trim());
    const scales = [...document.querySelectorAll('.psy-scale .psy-code')].map(e => e.textContent.trim());
    return { items, radios, pills, scales, progress: document.querySelector('.psy-progress-text')?.textContent };
  })()`);
  check('tab Tâm lý mở mặc định vào phiếu trắc nghiệm', formInfo.items === 68, `68 câu · ${formInfo.radios} nút radio · ${formInfo.scales.join('/')}`);
  check('progress hiển thị 0/68', /^0\/68/.test(formInfo.progress || ''), formInfo.progress);
  check('2 pill chuyển phần', formInfo.pills.length === 2 && formInfo.pills[0].includes('Đánh giá tâm lý') && formInfo.pills[1].includes('Luận giải bản đồ sao'), formInfo.pills.join(' | '));

  // ── Thẻ "rủ người yêu làm chung": QR + link LAN + nút chép ──
  for (let i = 0; i < 40; i++) { if (await cdp.eval(`!!document.querySelector('.share-card .share-qr')`)) break; await sleep(100); }
  const shareInfo = await cdp.eval(`(() => {
    const card = document.querySelector('.share-card');
    const cv = card && card.querySelector('.share-qr');
    let darkPixels = 0, total = 0;
    if (cv) {
      const ctx = cv.getContext('2d');
      const img = ctx.getImageData(0, 0, cv.width, cv.height).data;
      for (let i = 0; i < img.length; i += 4) { total++; if (img[i] < 90 && img[i+1] < 90 && img[i+2] < 120) darkPixels++; }
    }
    return {
      card: !!card,
      url: card?.querySelector('.share-url')?.textContent || '',
      qrModules: cv ? Number(cv.dataset.qrModules) : 0,
      darkRatio: total ? Math.round((darkPixels / total) * 1000) / 10 : 0,
      buttons: [...(card?.querySelectorAll('.share-actions button') || [])].map(b => b.textContent.trim()),
      tips: card?.querySelector('.share-tips')?.textContent || '',
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    };
  })()`);
  const lanOk = /^http:\/\/\d+\.\d+\.\d+\.\d+:8686\/#\/psyche$/.test(shareInfo.url);
  check('thẻ chia sẻ có QR (module thật được vẽ) + link LAN + 2 nút chép', shareInfo.card && shareInfo.qrModules >= 21 && shareInfo.darkRatio > 15 && shareInfo.darkRatio < 70 && lanOk && shareInfo.buttons.length === 2, `url=${shareInfo.url} qr=${shareInfo.qrModules} modules · ${shareInfo.darkRatio}% tối · nút: ${shareInfo.buttons.join(' / ')}`);
  check('ghi chú cách xử lý khi điện thoại không mở được', shareInfo.tips.includes('Windows Firewall') && shareInfo.tips.includes('8690') === false && shareInfo.tips.includes('8686'), shareInfo.tips.slice(0, 90).replace(/\s+/g, ' '));
  check('thẻ chia sẻ không gây tràn ngang', shareInfo.overflowX === false);

  // ── Luồng 1: trả lời bình thường toàn bộ 68 câu ──
  await cdp.eval(`(() => {
    const pick = (name, value) => {
      const el = document.querySelector('.psy-form input[name="' + name + '"][value="' + value + '"]');
      if (!el) throw new Error('không thấy radio ' + name + '=' + value);
      el.checked = true;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const scales = {
      phq: [9, 4], gad: [7, 4], pss: [10, 5], o: [4, 5], c: [4, 5], e: [4, 5], a: [4, 5], n: [4, 5], rs: [10, 4], anx: [6, 5], avo: [6, 5],
    };
    for (const id of ['phq1','phq2','phq3','phq4','phq5','phq6','phq7','phq8','phq9']) pick(id, 0);
    for (let i = 1; i <= 7; i++) pick('gad' + i, 0);
    for (let i = 1; i <= 10; i++) pick('pss' + i, 0);
    // Big5: chọn 3 cho tất cả; RSES: chọn phương án tích cực; gắn bó: 1 cho tất cả
    for (const id of ['o1','o2','o3','o4','c1','c2','c3','c4','e1','e2','e3','e4','a1','a2','a3','a4','n1','n2','n3','n4']) pick(id, 3);
    for (let i = 1; i <= 10; i++) pick('rs' + i, [3,5,8,9,10].includes(i) ? 1 : 4);
    for (let i = 1; i <= 6; i++) { pick('anx' + i, 1); pick('avo' + i, 1); }
    return document.querySelector('.psy-progress-text').textContent;
  })()`);
  const prog = await cdp.eval(`document.querySelector('.psy-progress-text').textContent`);
  check('tiến độ cập nhật đủ 68/68', /^68\/68/.test(prog), prog);

  await cdp.eval(`document.getElementById('psy-submit').click()`);
  for (let i = 0; i < 60; i++) { if (await cdp.eval(`!!document.querySelector('.psy-report')`)) break; await sleep(100); }

  const report = await cdp.eval(`(() => {
    const q = (s) => document.querySelector(s);
    return {
      report: !!q('.psy-report'),
      risk: q('.psy-risk-badge')?.textContent,
      cards: document.querySelectorAll('.psy-score-card').length,
      traits: document.querySelectorAll('.psy-trait').length,
      att: q('.psy-att-style')?.textContent,
      recs: document.querySelectorAll('.psy-recs li').length,
      concerns: document.querySelectorAll('.psy-list-card.tension li').length,
      buffers: document.querySelectorAll('.psy-list-card.good li').length,
      history: q('.psy-history')?.textContent ? true : false,
      chartNote: !!q('.psy-chart-note'),
      hotlines: document.querySelectorAll('.psy-hotline').length,
      crisisBanner: !!q('.psy-crisis'),
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    };
  })()`);
  check('kết quả bình thường hiện báo cáo, mức Ổn định', report.report && report.risk === 'Ổn định', `risk=${report.risk}`);
  check('4 thẻ điểm lâm sàng + 5 nét tính cách + kiểu gắn bó', report.cards === 4 && report.traits === 5 && report.att === 'Gắn bó an toàn', `cards=${report.cards} traits=${report.traits} att=${report.att}`);
  check('khuyến nghị + điểm lưu ý/nguồn lực', report.recs >= 2 && report.buffers >= 3, `recs=${report.recs} concerns=${report.concerns} buffers=${report.buffers}`);
  check('không hiện cảnh báo khủng hoảng/hotline khi ổn định', !report.crisisBanner && report.hotlines === 0, `hotlines=${report.hotlines}`);
  check('không tràn ngang ở 1280px', report.overflowX === false);

  // ── Reload: kết quả được lưu, vẫn hiện báo cáo ──
  await cdp.send('Page.reload');
  await sleep(300);
  for (let i = 0; i < 80; i++) { if (await cdp.eval(`!!document.querySelector('.psy-report')`)) break; await sleep(100); }
  const afterReload = await cdp.eval(`({ report: !!document.querySelector('.psy-report'), risk: document.querySelector('.psy-risk-badge')?.textContent })`);
  check('reload vẫn còn kết quả đã lưu (localStorage)', afterReload.report && afterReload.risk === 'Ổn định', JSON.stringify(afterReload));

  // ── Nút làm lại → form mới ──
  await cdp.eval(`[...document.querySelectorAll('.psy-report-actions button')].find(b => b.textContent.includes('Làm lại')).click()`);
  await sleep(200);
  const backToForm = await cdp.eval(`({ form: !!document.querySelector('.psy-form'), progress: document.querySelector('.psy-progress-text')?.textContent })`);
  check('nút "Làm lại từ đầu" mở lại phiếu trống', backToForm.form && /^0\/68/.test(backToForm.progress || ''), backToForm.progress);

  // ── Luồng 2: khủng hoảng — câu 9 PHQ-9 = 1, còn lại bình thường ──
  await cdp.eval(`(() => {
    const pick = (name, value) => {
      const el = document.querySelector('.psy-form input[name="' + name + '"][value="' + value + '"]');
      el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    for (let i = 1; i <= 9; i++) pick('phq' + i, 0);
    pick('phq9', 1);
    for (let i = 1; i <= 7; i++) pick('gad' + i, 0);
    document.getElementById('psy-submit').click();
  })()`);
  for (let i = 0; i < 60; i++) { if (await cdp.eval(`!!document.querySelector('.psy-report')`)) break; await sleep(100); }
  const crisis = await cdp.eval(`(() => ({
    report: !!document.querySelector('.psy-report'),
    crisisBanner: !!document.querySelector('.psy-crisis'),
    hotlines: [...document.querySelectorAll('.psy-hotline .hl-phone')].map(e => e.textContent),
    keyNote: !!document.querySelector('.psy-keyitem-note'),
    cards: document.querySelectorAll('.psy-score-card').length,
    incomplete: document.querySelector('.psy-incomplete')?.textContent || '',
    risk: document.querySelector('.psy-risk-badge')?.textContent,
  }))()`);
  check('câu 9 = 1 → khung khủng hoảng + 4 hotline + ghi chú câu 9', crisis.report && crisis.crisisBanner && crisis.hotlines.length === 4 && crisis.keyNote, `risk=${crisis.risk} hotlines=${crisis.hotlines.join(', ')}`);
  check('làm dở chỉ bộ lõi → 2 thẻ điểm + ghi chú phần chưa hoàn thành', crisis.cards === 2 && crisis.incomplete.includes('PSS-10'), crisis.incomplete.slice(0, 120));

  // ── Pill "Luận giải bản đồ sao" khi chưa có lá số → empty state, và quay lại ──
  await cdp.eval(`[...document.querySelectorAll('.sub-pills .pill')][1].click()`);
  await sleep(200);
  const chartPill = await cdp.eval(`({ empty: document.querySelector('.empty-state')?.textContent || '', hasReport: !!document.querySelector('.psy-report'), active: document.querySelector('.sub-pills .pill.active')?.textContent })`);
  check('pill Luận giải bản đồ sao khi chưa có lá số → màn hình chưa có lá số', chartPill.empty.includes('Chưa có lá số') && !chartPill.hasReport, chartPill.empty.slice(0, 80).replace(/\s+/g, ' '));
  await cdp.eval(`[...document.querySelectorAll('.sub-pills .pill')][0].click()`);
  await sleep(200);
  const back = await cdp.eval(`!!document.querySelector('.psy-report')`);
  check('quay lại pill Đánh giá hiển thị lại kết quả đã lưu', back === true);

  // ── Ảnh chụp màn hình kết quả khủng hoảng để đối chiếu ──
  const shot = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const shotPath = path.join(os.tmpdir(), 'thienco-psyche-report.png');
  fs.writeFileSync(shotPath, Buffer.from(shot.data, 'base64'));
  check('ảnh chụp màn hình kết quả đã lưu', fs.existsSync(shotPath) && fs.statSync(shotPath).size > 10000, shotPath);

  // ── Lỗi console/exception ──
  const realErrors = cdp.errors.filter((e) => !/favicon|fonts\.googleapis|fonts\.gstatic|ERR_INTERNET|net::ERR/i.test(e));
  check('không có lỗi console/exception trong suốt luồng', realErrors.length === 0, realErrors.slice(0, 3).join(' || ') || 'sạch');

  cdp.ws.close();
}

try {
  await main();
} catch (err) {
  check('script chạy trọn vẹn', false, err.message);
} finally {
  try { chrome.kill(); } catch {}
  await sleep(200);
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
}

const passed = results.filter((r) => r.ok).length;
const failed = results.length - passed;
console.log(`\nThiên Cơ browser-psych: ${passed}/${results.length} passed · ${failed} failed`);
process.exit(failed ? 1 : 0);
