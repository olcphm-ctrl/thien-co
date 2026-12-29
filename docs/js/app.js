// Thiên Cơ — ứng dụng web cục bộ: bản đồ sao chiêm tinh (Swiss Ephemeris) + diễn giải tâm lý + Tarot + Nhân số học + Vận khí.
// Không framework, không build step: ES modules chạy trực tiếp trong trình duyệt.

import { h, clear, glyphSpan, pct, icon, debounce } from './ui.js';
import { renderChartWheel, aspectLegend } from './chart-wheel.js';
import { buildInterpretation } from './interpret.js';
import { PLANETS, POINT_ORDER, pointInfo } from './data/planets.js';
import { SIGN_BY_KEY, ELEMENTS, MODES } from './data/signs.js';
import { HOUSE_BY_NUMBER, HOUSE_SYSTEM_LABELS } from './data/houses.js';
import { ASPECT_TYPES, POLARITY_LABEL, POLARITY_COLOR } from './data/aspects.js';
import { createTarotUI } from './tarot-ui.js';
import { createNumerologyUI } from './numerology-ui.js';
import { renderPsychAssessment } from './psych-ui.js';
import { buildShareCard, buildPageLinkCard } from './share-ui.js';

const LS_PROFILES = 'thienco.profiles.v1';
const LS_LAST = 'thienco.last.v1';

const TABS = [
  { id: 'overview', label: 'Tổng quan', icon: 'overview' },
  { id: 'chart', label: 'Bản đồ sao', icon: 'chart' },
  { id: 'psyche', label: 'Tâm lý', icon: 'psyche' },
  { id: 'divination', label: 'Bói toán', icon: 'divination' },
  { id: 'transits', label: 'Vận khí', icon: 'transits' },
];

const DEFAULT_FORM = {
  name: '', date: '', time: '12:00', timeUnknown: false,
  place: 'Hà Nội, Việt Nam', lat: 21.0278, lon: 105.8342, tz: 'Asia/Ho_Chi_Minh',
  offset: '', houseSystem: 'P', placeSelected: true,
};

const state = {
  tab: 'overview',
  chart: null,
  chartInput: null,
  chartSource: null,
  transit: null,
  transitSig: null,
  transitDate: todayISO(),
  transitLoading: false,
  transitError: '',
  wheelMinor: false,
  loadingChart: false,
  formError: '',
  profiles: loadProfiles(),
  divTab: 'tarot',
  psyTab: 'assessment',
  apiOffline: false,
  form: { ...DEFAULT_FORM },
};

let ui = null;
let viewEl = null;

/* ── Tiện ích ───────────────────────────────────────────────────────── */

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// chart.input.place is an object ({name, displayName, lat, lon}); profiles store a plain string.
function placeText(p) {
  if (!p) return '';
  if (typeof p === 'string') return p;
  return p.displayName || p.name || '';
}

function readLS(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

function writeLS(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* trình duyệt chặn lưu trữ — bỏ qua */ }
}

function loadProfiles() {
  const arr = readLS(LS_PROFILES, []);
  return Array.isArray(arr) ? arr.filter((p) => p && p.date && typeof p.lat === 'number') : [];
}

function loadLast() {
  const p = readLS(LS_LAST, null);
  return p && p.date ? p : null;
}

function profileKey(p) {
  return JSON.stringify([p.name, p.date, p.time, p.tz, p.lat, p.lon, p.place, p.houseSystem, !!p.timeUnknown, p.utcOffsetMinutes]);
}

function addProfile(payload) {
  const key = profileKey(payload);
  state.profiles = state.profiles.filter((p) => profileKey(p) !== key);
  state.profiles.unshift({
    ...payload,
    id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    savedAt: new Date().toISOString(),
  });
  state.profiles = state.profiles.slice(0, 12);
  writeLS(LS_PROFILES, state.profiles);
}

function applyPayloadToForm(p) {
  state.form.name = p.name || '';
  state.form.date = p.date || '';
  state.form.time = p.time || '12:00';
  state.form.timeUnknown = !!p.timeUnknown;
  state.form.place = p.place || '';
  state.form.lat = p.lat;
  state.form.lon = p.lon;
  state.form.tz = p.tz || 'Asia/Ho_Chi_Minh';
  state.form.offset = p.utcOffsetMinutes !== undefined && p.utcOffsetMinutes !== null ? String(p.utcOffsetMinutes) : '';
  state.form.houseSystem = p.houseSystem || 'P';
  state.form.placeSelected = true;
}

function buildPayload() {
  const f = state.form;
  const errs = [];
  if (!f.date || !/^\d{4}-\d{2}-\d{2}$/.test(f.date)) errs.push('Chọn ngày sinh.');
  else {
    const y = Number(f.date.slice(0, 4));
    if (y < 1700 || y > 2200) errs.push('Ngày sinh cần trong khoảng năm 1700–2200.');
  }
  if (f.place && f.place.trim() && !f.placeSelected) {
    errs.push(`Chưa chọn địa điểm từ danh sách gợi ý: ô Nơi sinh ghi "${f.place.trim()}" nhưng toạ độ bên dưới vẫn là ${Number(f.lat).toFixed(4)}°, ${Number(f.lon).toFixed(4)}°. Bấm vào một dòng gợi ý ngay dưới ô Nơi sinh, hoặc mở "Toạ độ, múi giờ & hệ nhà" để nhập toạ độ đúng.`);
  }
  const lat = Number(f.lat), lon = Number(f.lon);
  if (String(f.lat).trim() === '' || !Number.isFinite(lat) || lat < -90 || lat > 90) errs.push('Vĩ độ phải trong khoảng −90 đến 90.');
  if (String(f.lon).trim() === '' || !Number.isFinite(lon) || lon < -180 || lon > 180) errs.push('Kinh độ phải trong khoảng −180 đến 180.');
  if (!f.tz || !String(f.tz).trim()) errs.push('Nhập múi giờ IANA, ví dụ Asia/Ho_Chi_Minh.');
  let offset;
  if (String(f.offset).trim() !== '') {
    offset = Number(f.offset);
    if (!Number.isFinite(offset) || offset < -840 || offset > 840) errs.push('Múi giờ ghi đè phải trong khoảng −840 đến 840 phút.');
  }
  const time = f.timeUnknown ? '12:00' : (f.time || '12:00');
  if (!f.timeUnknown && !/^\d{2}:\d{2}$/.test(time)) errs.push('Giờ sinh không hợp lệ (HH:MM).');
  if (errs.length) return { error: errs.join(' ') };
  const payload = {
    name: (f.name || '').trim() || 'Bạn',
    date: f.date,
    time,
    tz: String(f.tz).trim(),
    lat, lon,
    place: (f.place || '').trim() || 'Không rõ địa điểm',
    houseSystem: f.houseSystem || 'P',
    timeUnknown: !!f.timeUnknown,
  };
  if (offset !== undefined) payload.utcOffsetMinutes = offset;
  return { payload };
}

let toastTimer = null;
function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3400);
}

function slug(str) {
  return String(str || 'thien-co').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'thien-co';
}

/* ── Khung ứng dụng ─────────────────────────────────────────────────── */

function tabFromHash() {
  const id = (location.hash || '').replace(/^#\/?/, '');
  return TABS.some((t) => t.id === id) ? id : 'overview';
}

function buildShell() {
  const app = document.getElementById('app');
  app.innerHTML = '';

  const brand = h('a', { class: 'brand', href: '#/overview', onClick: (e) => { e.preventDefault(); setTab('overview'); } },
    h('span', { class: 'brand-mark', 'aria-hidden': 'true' }, '✦'),
    h('span', { class: 'brand-text' },
      h('strong', {}, 'Thiên Cơ'),
      h('small', {}, 'Chiêm tinh · Tâm lý · Bói toán')
    )
  );

  const sidebar = h('aside', { class: 'sidebar' },
    brand,
    h('nav', { id: 'nav-main', class: 'nav', 'aria-label': 'Điều hướng chính' }),
    h('div', { id: 'sidebar-profiles', class: 'sidebar-profiles' }),
    h('div', { class: 'sidebar-foot' },
      h('div', { class: 'engine-badge' },
        h('span', { class: 'dot' }), h('span', {}, 'Swiss Ephemeris 2.10.04')
      ),
      h('p', { class: 'tiny muted' }, 'Đã đối chiếu NASA/JPL Horizons (DE441): lệch tối đa 0,124 giây cung.'),
      h('p', { class: 'tiny muted' }, 'Diễn giải chỉ mang tính biểu tượng tham khảo.')
    )
  );

  const topbar = h('header', { class: 'topbar', id: 'topbar' });
  viewEl = h('main', { class: 'view', id: 'view', tabindex: '-1' });
  const footer = h('footer', { class: 'site-footer' },
    h('p', {}, 'Vị trí thiên thể: Swiss Ephemeris 2.10.04 (tệp DE431 1800–2399), đã kiểm định với NASA/JPL Horizons DE441 — sai lệch lớn nhất 0,124″.'),
    h('p', {}, 'Thiên Cơ là công cụ tự khám phá: trắc nghiệm tâm lý dùng các thang sàng lọc tự đánh giá (PHQ-9, GAD-7, PSS-10, Mini-IPIP, RSES) — kết quả chỉ có giá trị sàng lọc, không thay thế bác sĩ hay chuyên gia tâm lý; phần chiêm tinh tâm lý, Tarot và nhân số học là hệ biểu tượng tham khảo.')
  );

  app.append(
    sidebar,
    h('div', { class: 'main-wrap' }, topbar, viewEl, footer),
    h('nav', { id: 'bottom-nav', class: 'bottom-nav', 'aria-label': 'Điều hướng di động' })
  );
}

function renderNav() {
  const navMain = document.getElementById('nav-main');
  const bottomNav = document.getElementById('bottom-nav');
  if (navMain) {
    clear(navMain);
    for (const t of TABS) {
      navMain.appendChild(h('button', {
        type: 'button',
        class: `nav-item${state.tab === t.id ? ' active' : ''}`,
        'aria-current': state.tab === t.id ? 'page' : null,
        onClick: () => setTab(t.id),
      }, h('span', { class: 'nav-ic' }, icon(t.icon)), h('span', { class: 'nav-label' }, t.label),
        t.id !== 'overview' && !state.chart ? h('span', { class: 'nav-dot', title: 'Cần lập bản đồ sao trước' }) : null));
    }
  }
  if (bottomNav) {
    clear(bottomNav);
    for (const t of TABS) {
      bottomNav.appendChild(h('button', {
        type: 'button',
        class: `bn-item${state.tab === t.id ? ' active' : ''}`,
        'aria-current': state.tab === t.id ? 'page' : null,
        onClick: () => setTab(t.id),
      }, icon(t.icon), h('span', {}, t.label)));
    }
  }
}

function renderTopbar() {
  const topbar = document.getElementById('topbar');
  if (!topbar) return;
  clear(topbar);
  const left = h('div', { class: 'topbar-left' },
    h('span', { class: 'topbar-brand' }, h('span', { class: 'brand-mark sm', 'aria-hidden': 'true' }, '✦'), ' Thiên Cơ'),
    state.chart ? h('span', { class: 'chart-chip', title: 'Bản đồ đang mở' },
      glyphSpan(state.chart.points.sun.glyph, '#ffd27a'),
      `${state.chart.input.name} · Mặt Trời ${state.chart.points.sun.signName}`
    ) : null
  );
  const right = h('div', { class: 'topbar-right' },
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => window.print(), title: 'In trang hiện tại' }, 'In')
  );
  topbar.append(left, right);
}

function renderSidebarProfiles() {
  const slot = document.getElementById('sidebar-profiles');
  if (!slot) return;
  clear(slot);
  if (!state.profiles.length) return;
  slot.appendChild(h('div', { class: 'side-title' }, 'Hồ sơ đã lưu'));
  for (const p of state.profiles.slice(0, 5)) {
    slot.appendChild(h('button', {
      type: 'button', class: 'side-profile',
      onClick: () => loadProfile(p),
      title: `${p.name || 'Bạn'} · ${p.date} · ${p.place || ''}`,
    }, h('span', { class: 'sp-name' }, p.name || 'Bạn'), h('span', { class: 'sp-date' }, p.date.split('-').reverse().slice(0, 2).join('/'))));
  }
}

function renderChrome() {
  renderNav();
  renderTopbar();
  renderSidebarProfiles();
}

function setTab(id) {
  if (!TABS.some((t) => t.id === id)) id = 'overview';
  if (state.tab === id) { renderChrome(); renderView(); return; }
  state.tab = id;
  if (location.hash !== `#/${id}`) location.hash = `#/${id}`;
  renderChrome();
  renderView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function renderView() {
  if (!viewEl) return;
  clear(viewEl);
  if (state.apiOffline && (state.tab === 'chart' || state.tab === 'transits')) {
    viewEl.appendChild(offlineNotice(state.tab));
  } else if (state.tab !== 'overview' && state.tab !== 'divination' && state.tab !== 'psyche' && !state.chart) {
    viewEl.appendChild(emptyState());
  } else {
    switch (state.tab) {
      case 'overview': renderOverview(); break;
      case 'chart': renderChartTab(); break;
      case 'psyche': renderPsycheTab(); break;
      case 'divination': renderDivinationTab(); break;
      case 'transits': renderTransitsTab(); break;
      default: renderOverview();
    }
  }
  document.title = `${TABS.find((t) => t.id === state.tab)?.label || 'Tổng quan'} · Thiên Cơ`;
}

/* ── Chế độ trực tuyến tĩnh (GitHub Pages): không có máy chủ /api ──── */

function offlineNotice(tabId) {
  const isChart = tabId === 'chart';
  return h('div', { class: 'card empty-state offline-notice' },
    h('div', { class: 'empty-glyph', 'aria-hidden': 'true' }, '✦'),
    h('h2', {}, isChart ? 'Bản đồ sao cần máy chủ cục bộ' : 'Vận khí cần máy chủ cục bộ'),
    h('p', { class: 'muted' },
      isChart
        ? 'Bản trực tuyến này là bản tĩnh: phần Tính toán bản đồ sao bằng Swiss Ephemeris chỉ chạy trên máy tính của bạn (Node.js, không cần mạng). Trên máy tính, mở thư mục dự án và chạy KHOI-DONG.bat (hoặc npm start) rồi vào http://127.0.0.1:8686.'
        : 'Vận khí (transits) đối chiếu bầu trời hôm nay với lá số gốc nên cần bản đồ sao — chỉ tính được trên bản cục bộ (KHOI-DONG.bat → http://127.0.0.1:8686).'
    ),
    h('p', { class: 'muted small' },
      'Bản trực tuyến vẫn dùng đủ: Trắc nghiệm tâm lý 68 câu (có lưu kết quả trên máy bạn), Tarot 78 lá và Nhân số học.'
    ),
    h('div', { class: 'btn-row' },
      h('button', { type: 'button', class: 'btn btn-primary', onClick: () => setTab('psyche') }, 'Làm trắc nghiệm tâm lý'),
      h('button', { type: 'button', class: 'btn btn-ghost', onClick: () => setTab('divination') }, 'Bói toán — Tarot, Nhân số học')
    )
  );
}

function offlineBanner() {
  return h('div', { class: 'card offline-banner', role: 'note' },
    h('strong', {}, 'Bạn đang mở bản trực tuyến (tĩnh). '),
    h('span', { class: 'muted' },
      'Bản đồ sao và vận khí cần máy chủ cục bộ trên máy tính (KHOI-DONG.bat → http://127.0.0.1:8686); ở đây vẫn làm được trắc nghiệm tâm lý, Tarot và Nhân số học.'),
    h('div', { class: 'btn-row' },
      h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => setTab('psyche') }, 'Làm trắc nghiệm tâm lý')
    )
  );
}

function emptyState() {
  return h('div', { class: 'card empty-state' },
    h('div', { class: 'empty-glyph', 'aria-hidden': 'true' }, '✦'),
    h('h2', {}, 'Cần lá số trước đã'),
    h('p', { class: 'muted' }, 'Nhập ngày giờ sinh và nơi sinh ở tab Tổng quan để tính bản đồ sao. Mọi diễn giải tâm lý và vận khí đều bắt đầu từ lá số của bạn.'),
    h('button', { type: 'button', class: 'btn btn-primary', onClick: () => setTab('overview') }, 'Điền thông tin sinh')
  );
}

/* ── Nạp / tính bản đồ ──────────────────────────────────────────────── */

async function submitChart(payload, opts = {}) {
  if (state.loadingChart) return;
  if (state.apiOffline) {
    state.formError = 'Bản trực tuyến không có máy chủ tính bản đồ sao. Trên máy tính chạy KHOI-DONG.bat rồi vào http://127.0.0.1:8686 để lập lá số; ở bản này bạn vẫn làm được trắc nghiệm tâm lý, Tarot và Nhân số học.';
    if (state.tab !== 'overview') setTab('overview'); else renderView();
    return;
  }
  state.loadingChart = true;
  state.formError = '';
  const btn = document.getElementById('bf-submit');
  if (btn) { btn.disabled = true; btn.textContent = 'Đang tính…'; }
  try {
    const res = await fetch('api/chart', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    });
    let data = null;
    try { data = await res.json(); } catch { data = null; }
    if (!res.ok) throw new Error(data && data.error ? data.error : `Máy chủ trả mã lỗi ${res.status}.`);
    state.chart = data;
    state.chartInput = payload;
    state.chartSource = opts.source || 'form';
    state.transit = null;
    state.transitSig = null;
    state.transitError = '';
    writeLS(LS_LAST, payload);
    addProfile(payload);
    ui.numerology.setDefaults({ name: payload.name, date: payload.date });
    if (!opts.silent) toast(`Đã lập bản đồ sao cho ${payload.name}.`);
    renderChrome();
    renderView();
    if (!opts.silent) window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    state.formError = err && err.message ? err.message : 'Không lập được bản đồ sao.';
    if (!opts.silent) {
      if (state.tab !== 'overview') setTab('overview');
      else renderView();
    }
  } finally {
    state.loadingChart = false;
    const b = document.getElementById('bf-submit');
    if (b) { b.disabled = false; b.textContent = 'Lập bản đồ sao ✦'; }
  }
}

function loadProfile(p) {
  applyPayloadToForm(p);
  const { payload, error } = buildPayload();
  if (error) { state.formError = error; setTab('overview'); return; }
  submitChart(payload, { source: 'profile' });
}

function deleteProfile(id) {
  const p = state.profiles.find((x) => x.id === id);
  if (!p) return;
  if (!window.confirm(`Xoá hồ sơ "${p.name || 'Bạn'}"?`)) return;
  state.profiles = state.profiles.filter((x) => x.id !== id);
  writeLS(LS_PROFILES, state.profiles);
  renderChrome();
  renderView();
  toast('Đã xoá hồ sơ.');
}

function onSubmitForm() {
  const { payload, error } = buildPayload();
  if (error) {
    state.formError = error;
    renderView();
    return;
  }
  submitChart(payload, { source: 'form' });
}

/* ── TAB: TỔNG QUAN ─────────────────────────────────────────────────── */

function renderOverview() {
  const has = !!state.chart;
  if (state.apiOffline) viewEl.appendChild(offlineBanner());
  if (!has) viewEl.appendChild(heroBlock());

  const grid = h('div', { class: `overview-grid${has ? ' has-chart' : ''}` });
  grid.appendChild(buildBirthForm());
  grid.appendChild(has ? currentChartCard() : featureCard());
  viewEl.appendChild(grid);

  const profilesSection = profilesBlock();
  if (profilesSection) viewEl.appendChild(profilesSection);

  viewEl.appendChild(h('div', { class: 'card note-card' },
    h('div', { class: 'note-head' }, h('span', { class: 'glyph gold' }, '✧'), ' Ranh giới nội dung'),
    h('p', {}, 'Vị trí hành tinh trong bản đồ được tính bằng Swiss Ephemeris và đã đối chiếu JPL Horizons. Trắc nghiệm tâm lý dùng các thang sàng lọc tự đánh giá đã công bố (PHQ-9, GAD-7, PSS-10, Mini-IPIP, RSES) — kết quả là sàng lọc, không phải chẩn đoán y khoa. Phần diễn giải chiêm tinh, Tarot và nhân số học là ngôn ngữ biểu tượng để bạn tự soi chiếu. Bạn là người quyết định ý nghĩa cuối cùng.')
  ));
}

function heroBlock() {
  return h('section', { class: 'hero' },
    h('div', { class: 'hero-glow', 'aria-hidden': 'true' }),
    h('div', { class: 'hero-eyebrow' }, 'THIÊN CƠ · THIÊN VĂN HỌC BIỂU TƯỢNG'),
    h('h1', { class: 'hero-title' }, 'Bản đồ sao chiêm tinh ', h('em', {}, 'chính xác'), ', và tấm gương tâm lý phía sau nó.'),
    h('p', { class: 'hero-sub' }, 'Vị trí hành tinh, Cung Mọc, Thiên Đỉnh, 12 nhà và khía cạnh được tính bằng Swiss Ephemeris 2.10.04 — cùng dòng thiên văn học dùng cho du hành vũ trụ. Bên cạnh đó là diễn giải tâm lý, Tarot 78 lá và nhân số học để bạn có thêm góc nhìn về chính mình.'),
    h('ul', { class: 'hero-pills' },
      h('li', {}, 'Swiss Ephemeris 2.10.04'),
      h('li', {}, 'Đối chiếu JPL Horizons: 0,124″'),
      h('li', {}, 'Tarot 78 lá'),
      h('li', {}, 'Nhân số học Pythagoras')
    )
  );
}

function featureCard() {
  return h('aside', { class: 'card feature-card' },
    h('h3', { class: 'panel-title' }, 'Vì sao vị trí ở đây đáng tin'),
    h('ul', { class: 'feature-list' },
      h('li', {}, h('strong', {}, 'Động cơ thật: '), 'Swiss Ephemeris 2.10.04 với tệp DE431 (1800–2399), tính hoàng đạo nhiệt đới theo ngày, đơn vị giây cung.'),
      h('li', {}, h('strong', {}, 'Đã kiểm định: '), '10 thiên thể (Mặt Trời → Diêm Vương) × 4 thời điểm, đối chiếu NASA/JPL Horizons DE441 — lệch lớn nhất 0,124″.'),
      h('li', {}, h('strong', {}, 'Múi giờ lịch sử: '), 'IANA tz database (Luxon). Ví dụ Việt Nam 1968–1975 tự động là UTC+8; có ô ghi đè offset nếu bạn có nguồn khác.'),
      h('li', {}, h('strong', {}, 'Minh bạch: '), 'Có 7 hệ nhà (Placidus mặc định); vĩ độ cực tự động chuyển hệ khi Placidus không xác định.'),
      h('li', {}, h('strong', {}, 'Phần biểu tượng: '), 'Diễn giải tâm lý, Tarot, nhân số học là tham khảo tự soi chiếu — không phải chẩn đoán hay tiên tri.'),
    ),
    h('div', { class: 'feature-cta' }, h('span', { class: 'muted small' }, 'Nhập thông tin sinh bên cạnh để bắt đầu →'))
  );
}

function currentChartCard() {
  const c = state.chart;
  const points = [c.points.sun, c.points.moon];
  const asc = c.angles.asc;
  const briefs = [
    { label: 'Mặt Trời', glyph: '☉', color: '#ffd27a', text: `${c.points.sun.signName} · Nhà ${c.points.sun.house}`, sub: c.points.sun.dms },
    { label: 'Mặt Trăng', glyph: '☽', color: '#cfd8ff', text: `${c.points.moon.signName} · Nhà ${c.points.moon.house}`, sub: c.points.moon.dms },
    { label: 'Cung Mọc', glyph: 'AC', color: '#e8c37a', text: `${asc.signName}`, sub: asc.dms },
  ];
  let summary = '';
  try { summary = buildInterpretation(c).summary; } catch { summary = ''; }

  return h('aside', { class: 'card current-card' },
    h('div', { class: 'current-head' },
      h('div', {},
        h('div', { class: 'eyebrow' }, 'BẢN ĐỒ ĐANG MỞ'),
        h('h3', { class: 'current-name' }, c.input.name),
        h('p', { class: 'muted small' }, `${c.input.date.split('-').reverse().join('/')} · ${c.input.timeUnknown ? '12:00 (giờ không rõ)' : c.input.time} · ${placeText(c.input.place)}`)
      ),
      h('span', { class: 'badge badge-gold' }, c.meta.dayChart ? 'Lá số ban ngày' : 'Lá số ban đêm')
    ),
    h('div', { class: 'mini-big3' },
      briefs.map((b) => h('div', { class: 'mini-b3' },
        h('span', { class: 'glyph big', style: { color: b.color } }, b.glyph),
        h('div', {},
          h('div', { class: 'b3-label' }, b.label),
          h('div', { class: 'b3-sign' }, b.text),
          h('div', { class: 'b3-deg tiny muted' }, b.sub)
        )
      ))
    ),
    summary ? h('p', { class: 'current-summary' }, summary) : null,
    h('div', { class: 'current-meta' },
      h('span', {}, `Cung Mọc ${asc.signName}`),
      h('span', {}, `Hệ nhà ${c.meta.houseSystemName}`),
      h('span', {}, `${c.meta.moonPhase.name} · ${c.meta.moonPhase.illumination}% sáng`)
    ),
    h('div', { class: 'btn-row' },
      h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => setTab('chart') }, 'Mở bản đồ sao →'),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => setTab('psyche') }, 'Đọc tâm lý'),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => setTab('transits') }, 'Vận khí hôm nay')
    )
  );
}

function buildBirthForm() {
  const f = state.form;
  let latInput, lonInput, tzInput, placeNote;
  let searchSeq = 0;
  let placeTimer = null;

  const dropdown = h('ul', { id: 'bf-place-list', class: 'combo-list', role: 'listbox', hidden: true });
  const placeInput = h('input', {
    id: 'bf-place', class: 'input', type: 'text', value: f.place || '', placeholder: 'Tìm thành phố, tỉnh (VD: Hà Nội, Huế, Paris…)',
    autocomplete: 'off', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'bf-place-list', 'aria-autocomplete': 'list',
  });

  function hideDropdown() {
    dropdown.hidden = true;
    placeInput.setAttribute('aria-expanded', 'false');
  }

  function showDropdown() {
    dropdown.hidden = false;
    placeInput.setAttribute('aria-expanded', 'true');
  }

  function selectPlace(item) {
    const label = item.displayName || [item.name, item.region, item.country].filter(Boolean).join(', ');
    state.form.place = label;
    state.form.lat = item.lat;
    state.form.lon = item.lon;
    state.form.tz = item.tz;
    state.form.placeSelected = true;
    placeInput.value = label;
    if (latInput) latInput.value = String(item.lat);
    if (lonInput) lonInput.value = String(item.lon);
    if (tzInput) tzInput.value = item.tz;
    if (placeNote) placeNote.textContent = `Đã chọn: ${label} · ${Number(item.lat).toFixed(4)}°, ${Number(item.lon).toFixed(4)}° · ${item.tz}`;
    hideDropdown();
  }

  function renderOptions(results, remoteError) {
    clear(dropdown);
    if (!results.length) {
      dropdown.appendChild(h('li', { class: 'combo-empty' },
        remoteError ? 'Không tìm thấy địa điểm (OpenStreetMap không phản hồi). Bạn có thể nhập toạ độ thủ công ở phần nâng cao.' : 'Không tìm thấy. Thử tên khác, hoặc nhập toạ độ thủ công ở phần nâng cao.'));
      return;
    }
    for (const item of results) {
      const label = item.displayName || [item.name, item.region, item.country].filter(Boolean).join(', ');
      dropdown.appendChild(h('li', { class: 'combo-li', role: 'option' },
        h('button', { type: 'button', class: 'combo-opt', tabindex: '-1', onClick: () => selectPlace(item) },
          h('span', { class: 'co-name' }, item.name || label),
          h('span', { class: 'co-meta' }, `${item.source === 'local' ? '' : 'OSM · '}${item.tz}`),
          h('span', { class: 'co-full' }, label)
        )
      ));
    }
  }

  async function fetchPlaces(q) {
    const seq = ++searchSeq;
    if (state.apiOffline) {
      clear(dropdown);
      dropdown.appendChild(h('li', { class: 'combo-empty' }, 'Bản trực tuyến không tra được địa điểm. Trên bản cục bộ (KHOI-DONG.bat) ô này tìm thành phố tự động; ở đây hãy dùng mục "Toạ độ, múi giờ & hệ nhà" nếu cần.'));
      return;
    }
    try {
      const res = await fetch(`api/locations?q=${encodeURIComponent(q.trim())}`);
      const data = await res.json();
      if (seq !== searchSeq) return;
      renderOptions(data.results || [], data.remoteError);
    } catch {
      if (seq !== searchSeq) return;
      renderOptions([], 'Lỗi mạng');
    }
  }

  placeInput.addEventListener('input', () => {
    state.form.place = placeInput.value;
    state.form.placeSelected = placeInput.value.trim() === '';
    if (placeNote) placeNote.textContent = placeInput.value.trim() ? 'Đang tìm địa điểm…' : '';
    if (placeInput.value.trim().length === 0) { hideDropdown(); clear(dropdown); return; }
    showDropdown();
    clearTimeout(placeTimer);
    placeTimer = setTimeout(() => fetchPlaces(placeInput.value), 260);
  });
  placeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { hideDropdown(); }
    if (e.key === 'ArrowDown' && !dropdown.hidden) {
      const first = dropdown.querySelector('button');
      if (first) { e.preventDefault(); first.focus(); }
    }
  });
  placeInput.addEventListener('blur', () => { setTimeout(hideDropdown, 180); });

  const timeInput = h('input', {
    id: 'bf-time', class: 'input', type: 'time', value: f.time || '12:00', disabled: f.timeUnknown,
    onInput: (e) => { state.form.time = e.target.value; },
  });
  const unknownCheck = h('input', {
    id: 'bf-unknown', type: 'checkbox', checked: f.timeUnknown,
    onChange: (e) => {
      state.form.timeUnknown = e.target.checked;
      timeInput.disabled = e.target.checked;
      if (!e.target.checked && !timeInput.value) timeInput.value = '12:00';
    },
  });

  latInput = h('input', {
    id: 'bf-lat', class: 'input', type: 'number', step: 'any', min: '-90', max: '90', value: f.lat,
    onInput: (e) => { state.form.lat = e.target.value; state.form.placeSelected = true; if (placeNote) placeNote.textContent = ''; },
  });
  lonInput = h('input', {
    id: 'bf-lon', class: 'input', type: 'number', step: 'any', min: '-180', max: '180', value: f.lon,
    onInput: (e) => { state.form.lon = e.target.value; state.form.placeSelected = true; if (placeNote) placeNote.textContent = ''; },
  });
  tzInput = h('input', {
    id: 'bf-tz', class: 'input', type: 'text', value: f.tz, placeholder: 'Asia/Ho_Chi_Minh',
    onInput: (e) => { state.form.tz = e.target.value; },
  });
  placeNote = h('div', { class: 'tiny muted place-note' },
    !f.place ? ''
      : f.placeSelected
        ? `Đã chọn: ${f.place} · ${Number(f.lat).toFixed(4)}°, ${Number(f.lon).toFixed(4)}° · ${f.tz}`
        : `Chưa chọn từ danh sách: "${f.place}" — toạ độ hiện tại vẫn là ${Number(f.lat).toFixed(4)}°, ${Number(f.lon).toFixed(4)}° (${f.tz}). Bấm vào dòng gợi ý bên dưới hoặc sửa toạ độ ở mục nâng cao.`);

  const houseSelect = h('select', {
    id: 'bf-house', class: 'input select',
    onChange: (e) => { state.form.houseSystem = e.target.value; },
  }, Object.entries(HOUSE_SYSTEM_LABELS).map(([key, label]) => h('option', { value: key, selected: (f.houseSystem || 'P') === key }, label)));

  const form = h('form', { class: 'card birth-form', novalidate: true, onSubmit: (e) => { e.preventDefault(); onSubmitForm(); } },
    h('div', { class: 'panel-head' },
      h('h3', { class: 'panel-title' }, state.chart ? 'Lập bản đồ mới' : 'Thông tin sinh của bạn'),
      h('p', { class: 'panel-sub' }, 'Càng chính xác ngày – giờ – nơi sinh, bản đồ càng đúng với bạn. Mọi thứ được tính ngay trên máy của bạn.')
    ),
    h('div', { class: 'form-grid' },
      h('label', { class: 'field full' }, h('span', { class: 'field-label' }, 'Họ tên (không bắt buộc)'),
        h('input', {
          id: 'bf-name', class: 'input', type: 'text', value: f.name || '', placeholder: 'VD: Minh Anh', autocomplete: 'name',
          onInput: (e) => { state.form.name = e.target.value; },
        })
      ),
      h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Ngày sinh (dương lịch)'),
        h('input', {
          id: 'bf-date', class: 'input', type: 'date', value: f.date || '', min: '1700-01-01', max: '2200-12-31', required: true,
          onInput: (e) => { state.form.date = e.target.value; },
        })
      ),
      h('div', { class: 'field' },
        h('span', { class: 'field-label' }, 'Giờ sinh (24h)'),
        h('div', { class: 'time-line' }, timeInput),
        h('label', { class: 'checkline', for: 'bf-unknown' }, unknownCheck, h('span', {}, 'Không rõ giờ sinh (dùng 12:00)'))
      ),
      h('div', { class: 'field full' },
        h('label', { class: 'field-label', for: 'bf-place' }, 'Nơi sinh — gõ tên rồi bấm dòng gợi ý (toạ độ & múi giờ tự điền)'),
        h('div', { class: 'combo' }, placeInput, dropdown),
        placeNote
      )
    ),
    h('details', { class: 'advanced' },
      h('summary', {}, 'Toạ độ, múi giờ & hệ nhà (nâng cao — thường để mặc định)'),
      h('div', { class: 'form-grid adv-grid' },
        h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Vĩ độ (°)'), latInput),
        h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Kinh độ (°)'), lonInput),
        h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Múi giờ IANA'), tzInput),
        h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Ghi đè UTC (phút)'),
          h('input', {
            id: 'bf-offset', class: 'input', type: 'number', step: '1', min: '-840', max: '840', value: f.offset || '', placeholder: 'Tự động',
            onInput: (e) => { state.form.offset = e.target.value; },
          })
        ),
        h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Hệ nhà'), houseSelect),
        h('div', { class: 'field adv-help' },
          h('span', { class: 'tiny muted' }, 'Bạn không cần tự điền mục này: chọn địa điểm ở ô Nơi sinh là vĩ độ, kinh độ và múi giờ tự điền theo danh sách. Múi giờ lấy theo lịch sử (VD: Việt Nam 1968–1975 là UTC+8); chỉ nhập ghi đè khi bạn có nguồn khác. Hệ nhà: để Placidus mặc định nếu không có lý do đổi; hệ này tự chuyển sang Porphyry ở vĩ độ rất cao (trên ~66°).')
        )
      )
    ),
    h('div', { class: 'form-actions' },
      h('button', { id: 'bf-submit', type: 'submit', class: 'btn btn-primary btn-lg' }, 'Lập bản đồ sao ✦'),
      h('span', { class: 'form-error', role: 'alert' }, state.formError || '')
    ),
    h('p', { class: 'tiny muted form-privacy' }, 'Dữ liệu chỉ gửi tới máy chủ nội bộ 127.0.0.1 của bạn. Hồ sơ được lưu trong trình duyệt này.')
  );
  return form;
}

function profilesBlock() {
  if (!state.profiles.length) return null;
  const grid = h('div', { class: 'profiles-grid' });
  for (const p of state.profiles.slice(0, 8)) {
    grid.appendChild(h('div', { class: 'profile-card' },
      h('div', { class: 'profile-info' },
        h('div', { class: 'profile-name' }, p.name || 'Bạn', p.timeUnknown ? h('span', { class: 'badge' }, 'giờ không rõ') : null),
        h('div', { class: 'tiny muted' }, `${p.date.split('-').reverse().join('/')} · ${p.time} · ${p.place || 'Không rõ nơi'}`)
      ),
      h('div', { class: 'btn-row' },
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => loadProfile(p) }, 'Mở'),
        h('button', { type: 'button', class: 'btn btn-icon btn-sm', title: 'Xoá hồ sơ', 'aria-label': `Xoá hồ sơ ${p.name || ''}`, onClick: () => deleteProfile(p.id) }, '×')
      )
    ));
  }
  return h('section', { class: 'profiles-section' },
    h('div', { class: 'section-head sm' }, h('h3', {}, 'Hồ sơ đã lưu'), h('span', { class: 'muted small' }, `${state.profiles.length} hồ sơ trong trình duyệt`)),
    grid
  );
}

/* ── TAB: BẢN ĐỒ SAO ────────────────────────────────────────────────── */

function pageHead(title, sub) {
  return h('div', { class: 'page-head' },
    h('div', {},
      h('div', { class: 'eyebrow' }, 'THIÊN CƠ'),
      h('h2', {}, title),
      sub ? h('p', { class: 'muted' }, sub) : null
    )
  );
}

function metaChips(chart) {
  const m = chart.meta;
  const lst = m.siderealTimeHours;
  const lstStr = `${String(Math.floor(lst)).padStart(2, '0')}h${String(Math.floor((lst % 1) * 60)).padStart(2, '0')}m`;
  const date = chart.input.date.split('-').reverse().join('/');
  const chips = [
    `${date} · ${chart.input.timeUnknown ? '12:00 (giờ không rõ)' : chart.input.time}`,
    placeText(chart.input.place) || 'Không rõ nơi',
    `Múi giờ ${m.tzLabel}`,
    `Hệ nhà ${m.houseSystemName}`,
    m.dayChart ? 'Lá số ban ngày' : 'Lá số ban đêm',
    `${m.moonPhase.name} · ${m.moonPhase.illumination}% sáng`,
    `GST ${lstStr}`,
    `ARMC ${m.armc.toFixed(4)}°`,
    `JD UT ${m.jdUt.toFixed(5)}`,
    `Swiss Ephemeris ${m.engineVersion}${m.ephemerisFallback ? ' (Moshier fallback)' : ' · DE431'}`,
  ];
  return h('div', { class: 'chip-row meta-chips' }, chips.map((c) => h('span', { class: 'chip' }, c)));
}

function renderChartTab() {
  const chart = state.chart;
  viewEl.appendChild(pageHead(`Bản đồ sao — ${chart.input.name}`, 'Bánh xe hoàng đạo nhiệt đới: Cung Mọc bên trái, các cung tăng ngược chiều kim đồng hồ.'));
  viewEl.appendChild(metaChips(chart));

  if (chart.meta.houseSystemNote) {
    viewEl.appendChild(h('div', { class: 'card warn-card' }, h('strong', {}, 'Lưu ý hệ nhà: '), chart.meta.houseSystemNote));
  }
  if (chart.input.timeUnknown) {
    viewEl.appendChild(h('div', { class: 'card warn-card' }, h('strong', {}, 'Giờ sinh không rõ: '),
      'vị trí hành tinh, khía cạnh giữa hành tinh được tính cho 12:00 trưa ngày sinh. Cung Mọc, Thiên Đỉnh, 12 nhà và khía cạnh với góc có thể lệch nếu bạn sinh xa buổi trưa.'));
  }

  // Bánh xe
  const wheelHolder = h('div', { class: 'wheel-holder' });
  function drawWheel() {
    clear(wheelHolder);
    renderChartWheel(wheelHolder, chart, { minor: state.wheelMinor });
  }
  const minorToggle = h('input', {
    type: 'checkbox', id: 'wheel-minor', checked: state.wheelMinor,
    onChange: (e) => { state.wheelMinor = e.target.checked; drawWheel(); },
  });
  const downloadBtn = h('button', {
    type: 'button', class: 'btn btn-ghost btn-sm',
    onClick: () => {
      const svg = wheelHolder.querySelector('svg');
      if (!svg) return;
      const clone = svg.cloneNode(true);
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      bg.setAttribute('width', '760'); bg.setAttribute('height', '760'); bg.setAttribute('fill', '#070a1a');
      clone.insertBefore(bg, clone.firstChild);
      const blob = new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${clone.outerHTML}`], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `ban-do-sao-${slug(chart.input.name)}.svg`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    },
  }, 'Tải SVG');

  const legend = h('div', { class: 'legend' },
    aspectLegend().map((t) => h('span', { class: `legend-item${['quincunx', 'semisextile', 'semisquare', 'sesquisquare'].includes(t.key) ? ' minor' : ''}` },
      h('span', { class: 'legend-swatch', style: { background: t.color } }), `${t.glyph} ${t.name}`))
  );

  const wheelCard = h('div', { class: 'card wheel-card' },
    h('div', { class: 'wheel-toolbar' },
      h('div', {},
        h('h3', { class: 'panel-title' }, 'Vòng bản đồ sao'),
        h('p', { class: 'panel-sub' }, 'Rê chuột lên glyph để xem vị trí chính xác. Vạch màu chỉ đúng độ hoàng đạo; glyph có thể giãn nhẹ khi trùng hướng.')
      ),
      h('div', { class: 'wheel-actions' },
        h('label', { class: 'checkline', for: 'wheel-minor' }, minorToggle, h('span', {}, 'Khía cạnh phụ')),
        downloadBtn
      )
    ),
    wheelHolder,
    legend
  );
  viewEl.appendChild(wheelCard);
  drawWheel();

  // Bảng vị trí + nhà
  const two = h('div', { class: 'grid-2 align-start' });
  two.appendChild(positionsCard(chart));
  two.appendChild(housesCard(chart));
  viewEl.appendChild(two);

  viewEl.appendChild(aspectsCard(chart));
  viewEl.appendChild(patternsCard(chart, false));
  viewEl.appendChild(metaCard(chart));
}

function positionsCard(chart) {
  const rows = [];
  const addRow = (glyph, color, name, formatted, house, flags) => {
    rows.push(h('tr', {},
      h('td', {}, h('span', { class: 'pos-name' }, glyphSpan(glyph, color, 'p-glyph'), name)),
      h('td', { class: 'num' }, formatted),
      h('td', { class: 'num' }, house ? `Nhà ${house}` : '—'),
      h('td', {}, flags && flags.length ? flags.map((f) => h('span', { class: `badge${f.gold ? ' badge-gold' : ''}` }, f.text)) : h('span', { class: 'muted' }, '—'))
    ));
  };
  for (const key of POINT_ORDER) {
    const p = chart.points[key];
    if (!p) continue;
    const info = PLANETS[key] || pointInfo(key);
    const flags = [];
    if (p.retrograde) flags.push({ text: '℞ nghịch hành' });
    if (p.dignity && p.dignityKey && p.dignityKey !== 'peregrine') flags.push({ text: p.dignity, gold: p.dignityKey === 'domicile' || p.dignityKey === 'exaltation' });
    addRow(info.glyph || p.glyph, info.color, info.name || p.name, p.formatted, p.house, flags);
  }
  const angles = [
    ['asc', chart.angles.asc], ['mc', chart.angles.mc], ['dsc', chart.angles.dsc], ['ic', chart.angles.ic], ['vertex', chart.angles.vertex],
  ];
  for (const [key, a] of angles) {
    if (!a) continue;
    const label = key === 'asc' ? 'Cung Mọc (AC)' : key === 'mc' ? 'Thiên Đỉnh (MC)' : key === 'dsc' ? 'Cung Lặn (DC)' : key === 'ic' ? 'Đáy Trời (IC)' : 'Vertex';
    addRow(a.glyph || a.short || key.toUpperCase(), '#e8c37a', label, a.formatted, a.house || null, key === 'vertex' ? [{ text: 'điểm ảo' }] : []);
  }
  return h('div', { class: 'card table-card' },
    h('h3', { class: 'panel-title' }, 'Vị trí thiên thể & góc'),
    h('p', { class: 'panel-sub' }, 'Hoàng đạo nhiệt đới, độ chính xác tới giây cung. AC/MC/DC/IC là các góc của lá số.'),
    h('div', { class: 'table-scroll' },
      h('table', { class: 'data-table' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Thiên thể'), h('th', {}, 'Vị trí'), h('th', {}, 'Nhà'), h('th', {}, 'Trạng thái'))),
        h('tbody', {}, rows)
      )
    )
  );
}

function housesCard(chart) {
  const counts = chart.stats.houseCounts || [];
  const rows = chart.houses.map((hs) => {
    const hb = HOUSE_BY_NUMBER[hs.house];
    const sign = SIGN_BY_KEY[hs.signKey];
    const inHouse = counts.find((x) => x.house === hs.house);
    const pts = inHouse && inHouse.points.length ? inHouse.points.map((k) => {
      const info = PLANETS[k] || pointInfo(k);
      return h('span', { class: 'glyph-chip', title: info.name }, glyphSpan(info.glyph, info.color));
    }) : h('span', { class: 'muted' }, '—');
    return h('tr', {},
      h('td', {}, h('span', { class: 'house-cell' }, h('strong', {}, String(hs.house)), h('span', { class: 'muted small' }, hb ? hb.title : ''))),
      h('td', { class: 'num' }, hs.formatted),
      h('td', {}, sign ? sign.rulerName : '—'),
      h('td', {}, pts)
    );
  });
  return h('div', { class: 'card table-card' },
    h('h3', { class: 'panel-title' }, '12 nhà'),
    h('p', { class: 'panel-sub' }, `Hệ ${chart.meta.houseSystemName}. Nhà 1 bắt đầu từ Cung Mọc; mỗi nhà là một lĩnh vực trải nghiệm.`),
    h('div', { class: 'table-scroll' },
      h('table', { class: 'data-table compact' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Nhà'), h('th', {}, 'Đỉnh nhà'), h('th', {}, 'Chủ tinh'), h('th', {}, 'Thiên thể'))),
        h('tbody', {}, rows)
      )
    )
  );
}

function aspectsCard(chart) {
  const major = chart.aspects.filter((a) => a.major).sort((a, b) => a.orb - b.orb);
  const minor = chart.aspects.filter((a) => !a.major).sort((a, b) => a.orb - b.orb);
  const rowFor = (asp) => {
    const ta = ASPECT_TYPES[asp.type];
    const pa = PLANETS[asp.a] || pointInfo(asp.a);
    const pb = PLANETS[asp.b] || pointInfo(asp.b);
    return h('tr', {},
      h('td', {}, h('span', { class: 'asp-pair' }, glyphSpan(pa.glyph || asp.a, pa.color), pa.name || asp.a, h('span', { class: 'muted' }, ' — '), glyphSpan(pb.glyph || asp.b, pb.color), pb.name || asp.b)),
      h('td', {}, h('span', { class: 'asp-type', style: { '--asp': ta ? ta.color : '#aaa' } }, h('span', { class: 'glyph', style: { color: ta ? ta.color : '#aaa' } }, ta ? ta.glyph : '•'), ' ', ta ? ta.name : asp.type)),
      h('td', { class: 'num' }, `${asp.orb.toFixed(2)}°`),
      h('td', { class: 'num muted tiny' }, `±${asp.orbAllowed}°`),
      h('td', {}, h('span', { class: `badge${asp.applying ? ' badge-gold' : ''}` }, asp.applying ? 'đang tụ' : 'đang tán'))
    );
  };
  const head = h('tr', {}, h('th', {}, 'Cặp'), h('th', {}, 'Khía cạnh'), h('th', {}, 'Orb'), h('th', {}, 'Cho phép'), h('th', {}, 'Trạng thái'));
  return h('div', { class: 'card table-card' },
    h('h3', { class: 'panel-title' }, 'Khía cạnh (aspects)'),
    h('p', { class: 'panel-sub' }, `${major.length} khía cạnh chính, ${minor.length} khía cạnh phụ. Orb càng nhỏ, ảnh hưởng càng mạnh; “đang tụ” nghĩa là năng lượng còn đang tăng theo thời gian sau khi sinh.`),
    h('div', { class: 'table-scroll' },
      h('table', { class: 'data-table' }, h('thead', {}, head), h('tbody', {}, major.map(rowFor)))
    ),
    minor.length ? h('details', { class: 'advanced inline' },
      h('summary', {}, `Khía cạnh phụ (${minor.length})`),
      h('div', { class: 'table-scroll' },
        h('table', { class: 'data-table compact' }, h('thead', {}, head), h('tbody', {}, minor.map(rowFor)))
      )
    ) : null
  );
}

function patternsCard(chart, withIntro) {
  const pats = chart.patterns || [];
  const wrap = h('div', { class: 'card patterns-card' },
    h('h3', { class: 'panel-title' }, 'Hình mẫu nổi bật'),
    pats.length
      ? h('div', { class: 'pattern-grid' }, pats.map((p) => {
        const pts = (p.points || []).map((k) => {
          const info = PLANETS[k] || pointInfo(k);
          return h('span', { class: 'glyph-chip', title: info.name }, glyphSpan(info.glyph || '•', info.color));
        });
        return h('div', { class: 'pattern-item' },
          h('div', { class: 'pattern-head' }, h('strong', {}, p.label), h('span', { class: 'badge' }, p.type)),
          h('div', { class: 'pattern-detail muted small' }, p.detail),
          h('div', { class: 'pattern-pts' }, pts)
        );
      }))
      : h('p', { class: 'muted' }, 'Không có hình mẫu lớn nào (stellium, T-square, đại tam giác, đại thập tự, yod) trong cấu hình khía cạnh chính.'),
  );
  return wrap;
}

function metaCard(chart) {
  const m = chart.meta;
  const items = [
    ['Động cơ', `Swiss Ephemeris ${m.engineVersion} (${m.engine})`],
    ['Tệp lịch thiên văn', m.epheFiles ? 'DE431 (.se1) trong thư mục ephe/' : 'Không tìm thấy tệp .se1 — dùng Moshier'],
    ['Julian Day (UT)', m.jdUt.toFixed(6)],
    ['UTC', m.utcISO],
    ['Giờ địa phương', m.localISO],
    ['Múi giờ', m.tzLabel],
    ['Giờ sao Greenwich (GST)', `${m.siderealTimeHours.toFixed(4)} h`],
    ['ARMC (xích kinh của Thiên Đỉnh)', `${m.armc.toFixed(4)}°`],
    ['Hệ nhà yêu cầu', `${m.houseSystemRequested} — ${HOUSE_SYSTEM_LABELS[m.houseSystemRequested] || m.houseSystemRequested}`],
    ['Hệ nhà áp dụng', `${m.houseSystem} — ${m.houseSystemName}${m.houseSystemNote ? ' (đã chuyển)' : ''}`],
    ['Độ cao Mặt Trời', `${m.sunAltitude.toFixed(2)}° — ${m.sunAltitude > 0 ? 'ban ngày' : 'ban đêm'}`],
    ['Pha Mặt Trăng', `${m.moonPhase.name} · góc kéo dài ${m.moonPhase.elongation.toFixed(1)}° · ${m.moonPhase.illumination}% sáng`],
  ];
  return h('div', { class: 'card meta-card' },
    h('details', { class: 'advanced inline' },
      h('summary', {}, 'Thông số kỹ thuật & nguồn tính toán'),
      h('dl', { class: 'meta-dl' }, items.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))))
    )
  );
}

/* ── TAB: TÂM LÝ ────────────────────────────────────────────────────── */

function sectionHeading(title, sub) {
  return h('div', { class: 'section-head' },
    h('h3', {}, title),
    sub ? h('p', { class: 'muted small' }, sub) : null
  );
}

function blockParagraphs(block) {
  return h('div', { class: 'block-body' },
    block.paragraphs.filter(Boolean).map((p) => h('p', {}, p)),
    block.extra && block.extra.length ? h('ul', { class: 'extra-list' }, block.extra.map((e) => h('li', {}, e))) : null
  );
}

function planetCard(block) {
  return h('article', { class: `card planet-card${block.retrograde ? ' is-retro' : ''}` },
    h('div', { class: 'planet-head' },
      h('span', { class: 'glyph planet-glyph', style: { color: block.color } }, block.glyph),
      h('div', { class: 'planet-titles' },
        h('div', { class: 'planet-name-row' }, h('h4', {}, block.name), h('span', { class: 'planet-title-sub' }, block.title)),
        h('div', { class: 'planet-place' }, block.placement, block.retrograde ? h('span', { class: 'badge badge-gold' }, '℞ nghịch hành') : null)
      )
    ),
    block.keywords && block.keywords.length ? h('div', { class: 'chip-row' }, block.keywords.map((k) => h('span', { class: 'chip' }, k))) : null,
    blockParagraphs(block)
  );
}

function bigThreeCard(b) {
  return h('article', { class: 'card big3-card', style: { '--accent': b.color } },
    h('div', { class: 'big3-head' },
      h('span', { class: 'glyph big3-glyph', style: { color: b.color } }, b.glyph),
      h('div', {},
        h('div', { class: 'b3-label' }, `${b.label} · ${b.title}`),
        h('h4', { class: 'big3-headline' }, b.headline),
        h('div', { class: 'tiny muted' }, b.placement)
      )
    ),
    h('div', { class: 'chip-row' }, (b.signKeywords || []).map((k) => h('span', { class: 'chip' }, k))),
    h('p', { class: 'big3-lead' }, b.lead),
    h('p', { class: 'big3-house' }, b.house),
    b.essence ? h('p', { class: 'big3-essence muted small' }, h('strong', {}, 'Bản chất cung: '), b.essence) : null
  );
}

function bars(rows, kind) {
  return h('div', { class: 'bars' }, rows.map((r) => h('div', { class: 'bar-row' },
    h('div', { class: 'bar-label' },
      h('span', {}, h('span', { class: 'glyph', style: { color: r.color } }, r.glyph), ' ', r.name),
      h('span', { class: 'muted small' }, `${r.count} · ${pct(r.pct)}`)
    ),
    h('div', { class: 'bar-track' }, h('div', { class: 'bar-fill', style: { width: `${Math.max(r.pct, r.count ? 3 : 0)}%`, background: r.color } }))
  )));
}

function renderPsycheTab() {
  viewEl.appendChild(pageHead('Tâm lý', 'Trắc nghiệm sàng lọc tâm lý theo thang đo chuẩn, kèm phần luận giải biểu tượng từ lá số.'));
  const psyPills = h('div', { class: 'pill-row sub-pills', role: 'tablist', 'aria-label': 'Chọn phần tâm lý' },
    h('button', { type: 'button', role: 'tab', class: `pill${state.psyTab === 'assessment' ? ' active' : ''}`, 'aria-selected': String(state.psyTab === 'assessment'), onClick: () => { state.psyTab = 'assessment'; renderView(); } }, 'Đánh giá tâm lý — trắc nghiệm'),
    h('button', { type: 'button', role: 'tab', class: `pill${state.psyTab === 'chart' ? ' active' : ''}`, 'aria-selected': String(state.psyTab === 'chart'), onClick: () => { state.psyTab = 'chart'; renderView(); } }, 'Luận giải bản đồ sao'),
  );
  viewEl.appendChild(psyPills);
  if (state.psyTab === 'assessment') {
    const shareHolder = h('div', { class: 'share-holder' });
    const holder = h('div', { class: 'psy-holder' });
    viewEl.appendChild(holder);
    viewEl.appendChild(shareHolder);
    renderPsychAssessment(holder, state.chart);
    if (state.apiOffline) {
      shareHolder.appendChild(buildPageLinkCard());
    } else {
      buildShareCard().then((card) => { shareHolder.replaceChildren(card); }).catch(() => { shareHolder.classList.add('is-hidden'); });
    }
    return;
  }
  if (!state.chart) {
    viewEl.appendChild(h('div', { class: 'card empty-state' },
      h('h2', {}, 'Chưa có lá số'),
      h('p', { class: 'muted' }, 'Phần luận giải bản đồ sao cần lá số. Bạn vẫn có thể làm trắc nghiệm tâm lý mà không cần ngày giờ sinh.'),
      h('button', { type: 'button', class: 'btn btn-primary', onClick: () => { state.psyTab = 'assessment'; renderView(); } }, 'Làm trắc nghiệm tâm lý')
    ));
    return;
  }
  const chart = state.chart;
  const it = buildInterpretation(chart);
  viewEl.appendChild(h('div', { class: 'section-head' },
    h('h3', {}, `Luận giải bản đồ sao — ${chart.input.name}`),
    h('p', { class: 'muted small' }, 'Đọc bản đồ sao như một tấm gương về tính cách, động lực và các mối quan hệ. Phần này là ngôn ngữ biểu tượng, không phải kết quả trắc nghiệm.')
  ));

  // Tổng quan
  viewEl.appendChild(h('section', { class: 'card psych-summary' },
    h('div', { class: 'note-head' }, h('span', { class: 'glyph gold' }, '✦'), ' Đọc lá số trong một hơi thở'),
    h('p', { class: 'lead' }, it.summary),
    h('div', { class: 'chip-row' },
      h('span', { class: 'chip' }, `Mặt Trời ${chart.points.sun.signName}`),
      h('span', { class: 'chip' }, `Mặt Trăng ${chart.points.moon.signName}`),
      h('span', { class: 'chip' }, `Cung Mọc ${chart.angles.asc.signName}`),
      h('span', { class: 'chip' }, `Chủ tinh ${chart.chartRuler ? chart.chartRuler.name : '—'}`)
    )
  ));

  // Ba trụ cột
  viewEl.appendChild(sectionHeading('Ba trụ cột bản ngã', 'Mặt Trời là ý thức bạn nhận biết · Mặt Trăng là cảm xúc bạn sống mỗi ngày · Cung Mọc là cách bạn bước vào thế giới.'));
  viewEl.appendChild(h('div', { class: 'grid-3' }, it.bigThree.map(bigThreeCard)));

  // Cân bằng
  const el = it.elements;
  viewEl.appendChild(sectionHeading('Cán cân nguyên tố & chế độ', 'Tỉ lệ được tính trên 10 hành tinh (Mặt Trời → Diêm Vương).'));
  viewEl.appendChild(h('section', { class: 'card balance-card' },
    h('div', { class: 'balance-grid' },
      h('div', {}, h('h4', { class: 'sub-title' }, 'Bốn nguyên tố'),
        bars(el.rows, 'elements'),
        h('p', { class: 'narrative' }, el.narrative),
        el.missing.length && el.weakest.count > 0 ? h('p', { class: 'tiny muted' }, `Vắng mặt: ${el.missing.join(', ')}.`) : null
      ),
      h('div', {}, h('h4', { class: 'sub-title' }, 'Ba chế độ'),
        bars(it.modes.rows, 'modes'),
        h('p', { class: 'narrative' }, it.modes.narrative)
      )
    ),
    h('div', { class: 'polarity-block' },
      h('h4', { class: 'sub-title' }, 'Cực tính Âm – Dương'),
      h('div', { class: 'polarity-bar', role: 'img', 'aria-label': `Dương ${pct(it.polarities.yang.pct)}, Âm ${pct(it.polarities.yin.pct)}` },
        h('div', { class: 'pol-seg yang', style: { width: `${it.polarities.yang.pct}%` } }, it.polarities.yang.pct > 15 ? `Dương ${pct(it.polarities.yang.pct)}` : ''),
        h('div', { class: 'pol-seg yin', style: { width: `${it.polarities.yin.pct}%` } }, it.polarities.yin.pct > 15 ? `Âm ${pct(it.polarities.yin.pct)}` : ''),
      ),
      h('p', { class: 'narrative' }, it.polarities.text),
      h('div', { class: 'hemi-list' }, it.hemispheres.lines.map((l) => h('p', {}, l)))
    )
  ));

  // Hành tinh theo nhóm
  for (const group of it.planets) {
    viewEl.appendChild(sectionHeading(group.title, group.subtitle));
    viewEl.appendChild(h('div', { class: 'planet-list' }, group.blocks.map(planetCard)));
  }

  // Chiron, giao điểm, Lilith, điểm Phúc
  viewEl.appendChild(sectionHeading('Vết thương, giao điểm & phần bản năng', 'Chiron, Bắc – Nam Giao Điểm, Lilith và Điểm Phúc.'));
  viewEl.appendChild(h('div', { class: 'planet-list' }, it.deep.map(planetCard)));

  // Chủ đạo + chủ tinh
  viewEl.appendChild(sectionHeading('Hành tinh chủ đạo & chủ tinh bản đồ', 'Hành tinh có điểm tổng hợp cao nhất — những dây đàn được gảy nhiều nhất trong lá số.'));
  const domGrid = h('div', { class: 'dom-grid' }, it.dominants.map((d, i) => h('div', { class: 'card dom-card' },
    h('div', { class: 'dom-head' },
      h('span', { class: 'glyph big', style: { color: d.color } }, d.glyph),
      h('div', {},
        h('div', { class: 'dom-rank' }, `#${i + 1}`),
        h('strong', {}, d.name),
        h('div', { class: 'tiny muted' }, `${d.signName} · Nhà ${d.house}`)
      ),
      h('span', { class: 'dom-score', title: 'Điểm tổng hợp' }, d.score.toFixed(1))
    ),
    h('div', { class: 'chip-row' }, (d.reasons || []).map((r) => h('span', { class: 'chip' }, r)))
  )));
  viewEl.appendChild(domGrid);
  if (it.ruler) viewEl.appendChild(h('div', { class: 'planet-list single' }, planetCard(it.ruler)));

  // Điểm mạnh & thách thức
  viewEl.appendChild(sectionHeading('Điểm mạnh & thách thức', 'Tổng hợp từ các khía cạnh chính và hành tinh chủ đạo.'));
  viewEl.appendChild(h('div', { class: 'grid-2 align-start' },
    h('div', { class: 'card list-card good' },
      h('h4', {}, h('span', { class: 'glyph gold' }, '△'), ' Điểm mạnh (' + it.strengths.length + ')'),
      it.strengths.length ? h('ul', { class: 'item-list' }, it.strengths.map((s) => h('li', {}, h('strong', {}, s.title), h('p', {}, s.text))))
        : h('p', { class: 'muted' }, 'Không có khía cạnh hài hòa nổi bật — năng lượng của bạn thiên về cọ xát và tự tạo động lực, điều đó cũng là một loại sức mạnh.')
    ),
    h('div', { class: 'card list-card tension' },
      h('h4', {}, h('span', { class: 'glyph rose' }, '□'), ' Thách thức & động lực (' + it.challenges.length + ')'),
      it.challenges.length ? h('ul', { class: 'item-list' }, it.challenges.map((s) => h('li', {}, h('strong', {}, s.title), h('p', {}, s.text))))
        : h('p', { class: 'muted' }, 'Lá số ít căng thẳng chính — thử thách của bạn nhiều khả năng nằm ở việc dám dùng hết tiềm năng sẵn có.')
    )
  ));

  // Lời khuyên trưởng thành
  viewEl.appendChild(sectionHeading('Lời khuyên trưởng thành', 'Những hướng thực hành cụ thể từ phần còn thiếu và các điểm chốt của lá số.'));
  viewEl.appendChild(h('div', { class: 'card advice-card' },
    h('ol', { class: 'advice-list' }, it.advice.map((a) => h('li', {}, h('strong', {}, a.title), h('p', {}, a.text))))
  ));

  // Hình mẫu
  viewEl.appendChild(sectionHeading('Hình mẫu nổi bật', 'Cấu hình hình học giữa các hành tinh.'));
  viewEl.appendChild(patternsCard(chart, true));

  // Luận giải khía cạnh
  viewEl.appendChild(sectionHeading('Luận giải khía cạnh chính', `${it.aspect.majorCount} khía cạnh chính · ${it.aspect.minorCount} khía cạnh phụ. Nhấn từng dòng để mở phần diễn giải.`));
  const groups = [
    ['flows', 'Dòng chảy & tài năng', 'Tam hợp, lục hợp — năng lượng hài hòa, dễ tiếp cận.'],
    ['fusions', 'Hòa quyện', 'Hợp (conjunction) — hai hành tinh nhập làm một.'],
    ['tensions', 'Căng thẳng & động lực', 'Vuông góc, xung đối — ma sát tạo chuyển động.'],
    ['adjusts', 'Điều chỉnh', 'Bất hài hòa (quincunx) — cần tinh chỉnh có ý thức.'],
  ];
  const accWrap = h('div', { class: 'acc-list' });
  for (const [key, label, desc] of groups) {
    const items = it.aspect[key] || [];
    if (!items.length) continue;
    accWrap.appendChild(h('div', { class: 'asp-group-title' }, `${label} (${items.length})`, h('span', { class: 'muted small' }, ' · ' + desc)));
    items.forEach((f, idx) => {
      const ta = ASPECT_TYPES[f.type];
      accWrap.appendChild(h('details', { class: 'acc aspect-acc', open: key === 'tensions' && idx === 0 },
        h('summary', {},
          h('span', { class: 'glyph', style: { color: ta.color } }, ta.glyph),
          h('span', { class: 'acc-title' }, `${f.aName} ${ta.name.toLowerCase()} ${f.bName}`),
          h('span', { class: 'acc-tag' }, `${f.orbLabel} · ${f.applyingLabel}`)
        ),
        h('div', { class: 'acc-body' },
          h('p', {}, f.dynamic),
          h('p', { class: 'asp-synth' }, f.synthesis)
        )
      ));
    });
  }
  viewEl.appendChild(accWrap);
}

/* ── TAB: BÓI TOÁN ──────────────────────────────────────────────────── */

function renderDivinationTab() {
  viewEl.appendChild(pageHead('Bói toán & biểu tượng', 'Tarot và nhân số học — công cụ soi chiếu nội tâm, không phải lời tiên tri bắt buộc.'));
  const pills = h('div', { class: 'pill-row sub-pills', role: 'tablist', 'aria-label': 'Chọn hình thức bói toán' },
    h('button', { type: 'button', role: 'tab', class: `pill${state.divTab === 'tarot' ? ' active' : ''}`, 'aria-selected': String(state.divTab === 'tarot'), onClick: () => { state.divTab = 'tarot'; renderView(); } }, 'Tarot — 78 lá'),
    h('button', { type: 'button', role: 'tab', class: `pill${state.divTab === 'numerology' ? ' active' : ''}`, 'aria-selected': String(state.divTab === 'numerology'), onClick: () => { state.divTab = 'numerology'; renderView(); } }, 'Nhân số học'),
  );
  viewEl.appendChild(pills);
  const holder = h('div', { class: 'div-holder' });
  if (state.divTab === 'tarot') holder.appendChild(ui.tarot.el);
  else holder.appendChild(ui.numerology.el);
  viewEl.appendChild(holder);
  viewEl.appendChild(h('div', { class: 'card note-card' },
    h('p', {}, 'Các lá bài và con số được tạo ngẫu nhiên mới mỗi lần rút/tính. Ý nghĩa là hệ biểu tượng tham khảo — điều bạn tự rút ra từ đó mới là phần quan trọng nhất.')
  ));
}

/* ── TAB: VẬN KHÍ ───────────────────────────────────────────────────── */

function transitSig() {
  if (!state.chartInput) return '';
  return JSON.stringify([state.chartInput, state.transitDate]);
}

function renderTransitsTab() {
  const chart = state.chart;
  viewEl.appendChild(pageHead('Vận khí — bầu trời hôm nay đối chiếu lá số', 'Chuyển vận (transits): vị trí các hành tinh hiện tại tạo góc thế nào với các điểm bẩm sinh của bạn.'));
  viewEl.appendChild(metaChips(chart).dataset ? h('div', { class: 'chip-row meta-chips' },
    h('span', { class: 'chip' }, `Lá số: ${chart.input.name}`),
    h('span', { class: 'chip' }, `Mặt Trời ${chart.points.sun.signName}`),
    h('span', { class: 'chip' }, `Mặt Trăng ${chart.points.moon.signName}`),
    h('span', { class: 'chip' }, `Cung Mọc ${chart.angles.asc.signName}`)
  ) : null);

  const dateInput = h('input', {
    type: 'date', class: 'input', id: 'tr-date', value: state.transitDate, min: '1700-01-01', max: '2200-12-31',
    onInput: (e) => { state.transitDate = e.target.value; },
  });
  const loadBtn = h('button', {
    type: 'button', class: 'btn btn-primary', disabled: state.transitLoading,
    onClick: () => loadTransits(),
  }, state.transitLoading ? 'Đang tính bầu trời…' : 'Xem vận khí ngày này');
  const todayBtn = h('button', {
    type: 'button', class: 'btn btn-ghost',
    onClick: () => { state.transitDate = todayISO(); dateInput.value = state.transitDate; loadTransits(); },
  }, 'Hôm nay');

  viewEl.appendChild(h('div', { class: 'card transit-controls' },
    h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Chọn ngày (giờ địa phương của nơi sinh, 12:00 trưa)'), dateInput),
    h('div', { class: 'btn-row' }, loadBtn, todayBtn),
    h('p', { class: 'tiny muted' }, 'Bầu trời được tính cho 12:00 trưa ngày đã chọn theo múi giờ nơi sinh của bạn — đủ chính xác cho chuyển vận trong ngày (Mặt Trăng dịch chuyển ~0,5°/giờ).')
  ));

  const resultSlot = h('div', { class: 'transit-result' });
  viewEl.appendChild(resultSlot);

  const sig = transitSig();
  if (state.transitLoading) {
    resultSlot.appendChild(h('div', { class: 'card loading-card' }, h('div', { class: 'spinner' }), ' Đang tính bầu trời…'));
  } else if (state.transitError) {
    resultSlot.appendChild(h('div', { class: 'card warn-card' }, h('strong', {}, 'Không tính được chuyển vận: '), state.transitError,
      h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => loadTransits() }, 'Thử lại'))));
  } else if (state.transit && state.transitSig === sig) {
    resultSlot.appendChild(transitResult(state.transit));
  } else {
    // tự động nạp cho ngày đang chọn
    if (!state.transitLoading) loadTransits();
  }
}

async function loadTransits() {
  if (state.transitLoading || !state.chartInput || state.apiOffline) return;
  state.transitLoading = true;
  state.transitError = '';
  const sigFor = transitSig();
  renderView();
  try {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(state.transitDate)) throw new Error('Ngày không hợp lệ.');
    const res = await fetch('api/transits', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ birth: state.chartInput, whenDate: state.transitDate }),
    });
    let data = null;
    try { data = await res.json(); } catch { data = null; }
    if (!res.ok) throw new Error(data && data.error ? data.error : `Máy chủ trả mã lỗi ${res.status}.`);
    state.transit = data;
    state.transitSig = sigFor;
  } catch (err) {
    state.transitError = err && err.message ? err.message : 'Lỗi không xác định.';
    state.transit = null;
    state.transitSig = null;
  } finally {
    state.transitLoading = false;
    if (state.tab === 'transits') renderView();
  }
}

function transitHouseOf(tr) {
  const natalPoint = state.chart.points[tr.natalKey];
  if (natalPoint && natalPoint.house) return HOUSE_BY_NUMBER[natalPoint.house];
  if (tr.natalKey === 'asc') return HOUSE_BY_NUMBER[1];
  if (tr.natalKey === 'mc') return HOUSE_BY_NUMBER[10];
  return null;
}

function transitExplanation(tr) {
  const ta = ASPECT_TYPES[tr.type];
  const ti = PLANETS[tr.transitKey] || pointInfo(tr.transitKey);
  const ni = PLANETS[tr.natalKey] || pointInfo(tr.natalKey);
  const house = transitHouseOf(tr);
  const slow = ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'].includes(tr.transitKey);
  const parts = [];
  parts.push(`${ti.name} (${tr.transitSign}) đang ${ta.lead.toLowerCase()} ${ni.name} bẩm sinh của bạn trong ${tr.natalSign}. ${ta.dynamic}`);
  parts.push(`Trong giai đoạn này, nhu cầu “${ti.need || 'biểu đạt bản thân'}” của bạn được kích hoạt${house ? ` qua lĩnh vực ${house.title.toLowerCase()} — ${house.name}` : ''}. Đây cũng là lúc ${ni.need || 'phần tương ứng của bạn'} được đưa ra ánh sáng để trưởng thành.`);
  if (tr.applying) parts.push('Khía cạnh đang tụ (applying): ảnh hưởng còn tăng dần trong thời gian tới.');
  else parts.push('Khía cạnh đang tán (separating): ảnh hưởng đã qua đỉnh và đang dịu dần.');
  if (slow) parts.push(`${ti.name} là hành tinh chuyển động chậm — xu hướng này kéo dài hàng tuần đến hàng năm, nên hãy xem nó như một chương để học chứ không phải một ngày để phản ứng.`);
  else parts.push(`${ti.name} di chuyển nhanh — đây là chủ đề ngắn hạn (vài giờ đến vài ngày), phù hợp để quan sát cảm xúc và chọn hành động nhỏ có chủ đích.`);
  return parts.join(' ');
}

function transitResult(t) {
  const chart = state.chart;
  const wrap = h('div', { class: 'transit-content' });

  // Header bầu trời
  const when = t.when;
  wrap.appendChild(h('div', { class: 'card transit-head' },
    h('div', { class: 'transit-head-top' },
      h('div', {},
        h('div', { class: 'eyebrow' }, 'BẦU TRỜI THỜI ĐIỂM CHỌN'),
        h('h3', {}, when.label),
        h('p', { class: 'muted small' }, `UTC ${when.utcISO.replace('T', ' ').replace('Z', '')} · JD ${when.jdUt.toFixed(4)} · ${when.day ? 'ban ngày' : 'ban đêm'} (Mặt Trời ${when.sunAltitude.toFixed(1)}° so với chân trời)`)
      ),
      h('div', { class: 'moon-phase-box' },
        h('div', { class: 'moon-phase-name' }, t.moonPhase.name),
        h('div', { class: 'moon-phase-num' }, `${t.moonPhase.illumination}%`),
        h('div', { class: 'tiny muted' }, `góc kéo dài ${t.moonPhase.elongation.toFixed(1)}°`)
      )
    ),
    t.retrogrades && t.retrogrades.length ? h('div', { class: 'retro-line' },
      h('strong', {}, 'Nghịch hành: '), t.retrogrades.map((r) => `${r.glyph} ${r.name} (${r.signName})`).join(' · ')
    ) : h('div', { class: 'retro-line' }, h('strong', {}, 'Nghịch hành: '), 'không có hành tinh nào nghịch hành.'),
  ));

  // Bầu trời hôm nay
  const skyKeys = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron', 'northNode'];
  const skyGrid = h('div', { class: 'sky-grid' });
  for (const key of skyKeys) {
    const p = t.sky[key];
    if (!p) continue;
    const info = PLANETS[key] || pointInfo(key);
    skyGrid.appendChild(h('div', { class: 'sky-item' },
      h('span', { class: 'glyph sky-glyph', style: { color: info.color || '#e8c37a' } }, p.glyph || info.glyph),
      h('div', { class: 'sky-info' },
        h('div', { class: 'sky-name' }, info.name || p.name, p.retrograde ? h('span', { class: 'retro-tag' }, ' ℞') : null),
        h('div', { class: 'sky-pos' }, p.formatted),
        h('div', { class: 'tiny muted' }, `nhà bẩm sinh: ${p.natalHouse || '—'}`)
      )
    ));
  }
  wrap.appendChild(h('div', { class: 'card' },
    h('h3', { class: 'panel-title' }, 'Vị trí bầu trời tại thời điểm chọn'),
    h('p', { class: 'panel-sub' }, '12 điểm trên bầu trời, quy chiếu theo hệ nhà bẩm sinh của bạn (transit qua nhà nào).'),
    skyGrid
  ));

  // Chuyển vận kích hoạt
  const list = h('div', { class: 'transit-list' });
  const transits = [...(t.transits || [])].sort((a, b) => a.orb - b.orb);
  if (!transits.length) {
    list.appendChild(h('div', { class: 'card' }, h('p', { class: 'muted' }, 'Không có khía cạnh chuyển vận nào trong khoảng orb hiện tại. Bầu trời yên ả với lá số này — hãy thư giãn hoặc chọn ngày khác để xem.')));
  }
  for (const tr of transits) {
    const ta = ASPECT_TYPES[tr.type];
    const ti = PLANETS[tr.transitKey] || pointInfo(tr.transitKey);
    const ni = PLANETS[tr.natalKey] || pointInfo(tr.natalKey);
    list.appendChild(h('article', { class: 'card transit-item', style: { '--asp': ta ? ta.color : '#aaa' } },
      h('div', { class: 'transit-item-top' },
        h('div', { class: 'transit-pair' },
          h('span', { class: 'glyph', style: { color: ti.color } }, tr.transitGlyph || ti.glyph),
          h('span', { class: 't-name' }, `${tr.transitName} ở ${tr.transitSign}`),
          tr.transitRetrograde ? h('span', { class: 'retro-tag' }, '℞') : null,
          h('span', { class: 'aspect-chip', style: { color: ta ? ta.color : '#aaa', borderColor: ta ? ta.color : '#aaa' } }, `${tr.glyph} ${tr.typeName}`),
          h('span', { class: 'glyph', style: { color: ni.color } }, ni.glyph || tr.natalGlyph),
          h('span', { class: 't-name' }, `${tr.natalName} (${tr.natalSign})`),
        ),
        h('div', { class: 'transit-meta' },
          h('span', { class: 'badge' }, `orb ${tr.orb.toFixed(2)}° / ${tr.orbAllowed}°`),
          h('span', { class: `badge${tr.applying ? ' badge-gold' : ''}` }, tr.applying ? 'đang tụ' : 'đang tán')
        )
      ),
      h('p', { class: 'transit-text' }, transitExplanation(tr))
    ));
  }
  wrap.appendChild(h('div', { class: 'section-head' },
    h('h3', {}, `Chuyển vận đang kích hoạt (${transits.length})`),
    h('p', { class: 'muted small' }, `Đối chiếu với lá số ${chart.input.name} · sắp xếp theo orb nhỏ nhất (mạnh nhất) trước.`)
  ));
  wrap.appendChild(list);

  wrap.appendChild(h('div', { class: 'card note-card' }, h('p', {}, 'Chuyển vận là nghệ thuật diễn giải thời điểm: cùng một góc trời có thể mang ý nghĩa rất khác nhau tùy hoàn cảnh sống. Dùng nó để đặt câu hỏi tốt hơn, không phải để quyết định thay bạn.')));
  return wrap;
}

/* ── KHỞI ĐỘNG ──────────────────────────────────────────────────────── */

async function probeApi() {
  try {
    const opts = { cache: 'no-store' };
    if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) opts.signal = AbortSignal.timeout(4000);
    const r = await fetch('api/health', opts);
    if (!r.ok) return false;
    const d = await r.json();
    return !!(d && d.ok);
  } catch { return false; }
}

async function boot() {
  ui = { tarot: createTarotUI(), numerology: createNumerologyUI() };
  const last = loadLast();
  if (last) applyPayloadToForm(last);
  const hadHash = /^#\/[a-z]+/.test(location.hash || '');
  state.tab = tabFromHash();
  state.transitDate = todayISO();

  // Bản tĩnh (GitHub Pages...) không có /api: chuyển thẳng vào Tâm lý và bật thông báo chế độ tĩnh.
  const online = await probeApi();
  state.apiOffline = !online;
  if (!online && (!hadHash || state.tab === 'overview')) {
    try { history.replaceState(null, '', '#/psyche'); } catch { /* file:// hoặc môi trường hạn chế */ }
    state.tab = 'psyche';
  }

  buildShell();
  renderChrome();
  renderView();

  window.addEventListener('hashchange', () => {
    const id = tabFromHash();
    if (id !== state.tab) {
      state.tab = id;
      renderChrome();
      renderView();
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  });

  if (online && last) {
    const { payload, error } = buildPayload();
    if (payload && !error) submitChart(payload, { silent: true, source: 'restore' });
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
