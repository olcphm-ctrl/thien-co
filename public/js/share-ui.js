// Thiên Cơ — thẻ "rủ người yêu / bạn bè làm chung": đường dẫn LAN + mã QR + tin nhắn mời.
// Lấy địa chỉ từ GET /api/share (server phải nghe mạng LAN — mặc định 0.0.0.0).

import { h } from './ui.js';
import qrcode from './vendor/qrcode.mjs';

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

function flash(btn, okText) {
  const old = btn.textContent;
  btn.textContent = okText;
  setTimeout(() => { btn.textContent = old; }, 2200);
}

/* Vẽ QR lên canvas: nền kem, module xanh đêm, viền yên 4 module để máy quét nhận. */
function drawQr(canvas, text) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const quiet = 4;
  const scale = 5;
  const cssSize = (n + quiet * 2) * scale;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = Math.round(cssSize * dpr);
  canvas.height = Math.round(cssSize * dpr);
  canvas.style.width = `${cssSize}px`;
  canvas.style.height = `${cssSize}px`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#fdf6e3';
  ctx.fillRect(0, 0, cssSize, cssSize);
  ctx.fillStyle = '#0b1027';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
    }
  }
  canvas.dataset.qrModules = String(n);
}

function inviteMessage(url) {
  return `Mình vừa làm bài sàng lọc tâm lý 68 câu trên Thiên Cơ (có trầm cảm, lo âu, căng thẳng, tính cách, tự trọng). Cậu mở link này làm thử rồi mình so kết quả nha: ${url}`;
}

/* Bản trực tuyến tĩnh: không có /api/share — thẻ mời bằng chính đường dẫn trang hiện tại. */
export function buildPageLinkCard() {
  const url = `${location.origin}${location.pathname}#/psyche`;
  const wrap = h('section', { class: 'card share-card', 'aria-labelledby': 'page-share-title' });
  wrap.appendChild(h('div', { class: 'share-head' },
    h('div', {},
      h('div', { class: 'eyebrow' }, 'GỬI BÀI TRẮC NGHIỆM CHO BẠN GÁI'),
      h('h3', { id: 'page-share-title', class: 'share-title' }, 'Gửi đường dẫn này cho cô ấy'),
      h('p', { class: 'muted small' },
        'Bạn gái mở đường dẫn dưới trên điện thoại hoặc máy tính là làm được ngay — không cần cài gì, không cần máy tính của bạn bật. '
        + 'Kết quả chỉ lưu trên máy cô ấy; muốn so kết quả thì mỗi người bấm "Sao chép kết quả" rồi gửi cho nhau.')
    )));

  const urlCode = h('code', { class: 'share-url' }, url);
  const copyLinkBtn = h('button', { type: 'button', class: 'btn btn-ghost btn-sm' }, 'Sao chép liên kết');
  copyLinkBtn.addEventListener('click', async () => {
    const ok = await copyText(url);
    flash(copyLinkBtn, ok ? 'Đã chép liên kết ✓' : 'Không chép được');
  });
  const inviteBtn = h('button', { type: 'button', class: 'btn btn-primary btn-sm' }, 'Sao chép tin nhắn mời');
  inviteBtn.addEventListener('click', async () => {
    const ok = await copyText(inviteMessage(url));
    flash(inviteBtn, ok ? 'Đã chép tin nhắn ✓' : 'Không chép được');
  });

  wrap.appendChild(h('div', { class: 'share-body' },
    h('div', { class: 'share-info' },
      h('div', { class: 'share-url-row' }, urlCode),
      h('div', { class: 'btn-row share-actions' }, copyLinkBtn, inviteBtn),
      h('p', { class: 'tiny muted share-tips' },
        'Trang này chạy trực tuyến: trắc nghiệm tâm lý, Tarot và Nhân số học hoạt động đầy đủ. Bản đồ sao chiêm tinh (Swiss Ephemeris) và vận khí cần chạy bản cục bộ trên máy tính bằng KHOI-DONG.bat.')
    )
  ));
  return wrap;
}

export async function buildShareCard() {
  let share = null;
  let error = '';
  try {
    const r = await fetch('api/share', { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    share = await r.json();
  } catch (e) {
    error = String(e.message || e);
  }

  const wrap = h('section', { class: 'card share-card', 'aria-labelledby': 'share-title' });

  if (error || !share) {
    wrap.appendChild(h('div', { class: 'share-head' },
      h('div', {},
        h('div', { class: 'eyebrow' }, 'RỦ NGƯỜI YÊU / BẠN BÈ LÀM CHUNG'),
        h('h3', { id: 'share-title', class: 'share-title' }, 'Gửi bài trắc nghiệm cho bạn gái'),
        h('p', { class: 'muted small' }, `Không hỏi được máy chủ để lấy địa chỉ mạng (${error || 'không phản hồi'}).`)
      )));
    return wrap;
  }

  const primary = share.urls && share.urls.length ? share.urls[0] : null;

  wrap.appendChild(h('div', { class: 'share-head' },
    h('div', {},
      h('div', { class: 'eyebrow' }, 'RỦ NGƯỜI YÊU / BẠN BÈ LÀM CHUNG'),
      h('h3', { id: 'share-title', class: 'share-title' }, 'Gửi bài trắc nghiệm cho bạn gái'),
      h('p', { class: 'muted small' },
        'Bạn gái mở đường dẫn dưới (hoặc quét mã QR) trên điện thoại cùng Wi-Fi với máy này là làm được ngay — không cần cài gì. '
        + 'Mỗi người làm trên máy của mình; kết quả chỉ lưu trên máy đó, muốn so kết quả thì bấm "Sao chép kết quả" gửi cho nhau.')
    )));

  if (!share.lanEnabled) {
    wrap.appendChild(h('p', { class: 'share-note' },
      'Máy chủ đang chạy ở chế độ chỉ-máy-này (HOST=127.0.0.1) nên điện thoại không mở được. '
      + 'Khởi động lại bằng HOST=0.0.0.0 (hoặc chạy KHOI-DONG.bat) rồi tải lại trang này.'));
    return wrap;
  }

  if (!primary) {
    wrap.appendChild(h('p', { class: 'share-note' },
      'Không tìm thấy địa chỉ mạng LAN nào — kiểm tra máy đã nối Wi-Fi/LAN chưa rồi tải lại trang. '
      + `Đường dẫn trên chính máy này: ${share.local}`));
    return wrap;
  }

  const canvas = h('canvas', { class: 'share-qr', role: 'img', 'aria-label': 'Mã QR mở bài trắc nghiệm tâm lý Thiên Cơ' });
  drawQr(canvas, primary.url);

  const urlCode = h('code', { class: 'share-url' }, primary.url);
  const copyLinkBtn = h('button', { type: 'button', class: 'btn btn-ghost btn-sm' }, 'Sao chép liên kết');
  copyLinkBtn.addEventListener('click', async () => {
    const ok = await copyText(primary.url);
    flash(copyLinkBtn, ok ? 'Đã chép liên kết ✓' : 'Không chép được');
  });
  const inviteBtn = h('button', { type: 'button', class: 'btn btn-primary btn-sm' }, 'Sao chép tin nhắn mời');
  inviteBtn.addEventListener('click', async () => {
    const ok = await copyText(inviteMessage(primary.url));
    flash(inviteBtn, ok ? 'Đã chép tin nhắn ✓' : 'Không chép được');
  });

  wrap.appendChild(h('div', { class: 'share-body' },
    h('div', { class: 'share-qr-wrap' }, canvas,
      h('p', { class: 'tiny muted share-qr-cap' }, 'Quét bằng camera điện thoại')),
    h('div', { class: 'share-info' },
      h('div', { class: 'share-url-row' }, urlCode),
      h('div', { class: 'btn-row share-actions' }, copyLinkBtn, inviteBtn),
      share.urls.length > 1
        ? h('details', { class: 'share-more' },
            h('summary', {}, `Địa chỉ khác (${share.urls.length - 1})`),
            h('ul', {}, share.urls.slice(1).map((u) => h('li', {}, h('code', {}, u.url), h('span', { class: 'muted tiny' }, ` · ${u.iface}`))))
          )
        : null,
      h('p', { class: 'tiny muted share-tips' },
        'Không mở được trên điện thoại? Kiểm tra hai máy cùng một Wi-Fi (hoặc bật điểm phát sóng từ điện thoại cho máy tính nối vào); '
        + 'nếu vẫn không được, mở cổng ' + share.port + ' trong Windows Firewall bằng PowerShell quyền Administrator: ',
        h('code', { class: 'share-fw' }, share.firewallHint))
    )
  ));

  return wrap;
}
