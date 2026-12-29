// Vòng bản đồ sao SVG thuần — không thư viện ngoài.
// Quy ước: Cung Mọc ở bên trái (9 giờ), hoàng đạo tăng theo chiều ngược kim đồng hồ.
// θ_screen = 180° + (λ − λ_asc); x = cx + r·cosθ, y = cy − r·sinθ.
// Nhãn glyph luôn xoay thẳng đứng để đọc được; nét nối mảnh chỉ về đúng độ hoàng đạo thật.

import { PLANETS, POINT_ORDER, ANGLE_INFO, pointInfo } from './data/planets.js';
import { HOUSE_BY_NUMBER } from './data/houses.js';
import { ASPECT_TYPES } from './data/aspects.js';
import { ELEMENTS, SIGN_BY_KEY } from './data/signs.js';

const NS = 'http://www.w3.org/2000/svg';
const CX = 380, CY = 380;
const R_OUT = 376, R_ZOD_IN = 304, R_HOUSE_IN = 242;
const R_SIGN_GLYPH = 340;
const R_HOUSE_NUM = 274;
const R_PLANET = 203;
const R_ASPECT = 184;
const R_TICK_START = 242, R_TICK_END = 224;
const ZODIAC = [
  { key: 'aries', glyph: '♈' }, { key: 'taurus', glyph: '♉' }, { key: 'gemini', glyph: '♊' },
  { key: 'cancer', glyph: '♋' }, { key: 'leo', glyph: '♌' }, { key: 'virgo', glyph: '♍' },
  { key: 'libra', glyph: '♎' }, { key: 'scorpio', glyph: '♏' }, { key: 'sagittarius', glyph: '♐' },
  { key: 'capricorn', glyph: '♑' }, { key: 'aquarius', glyph: '♒' }, { key: 'pisces', glyph: '♓' },
];
const ZODIAC_ORDER = ZODIAC.map((z) => z.key);
const ZODIAC_GLYPH = Object.fromEntries(ZODIAC.map((z) => [z.key, z.glyph]));

const FONT_GLYPH = "'Segoe UI Symbol','Apple Symbols','Noto Sans Symbols 2','DejaVu Sans',sans-serif";
const FONT_BODY = "'Be Vietnam Pro','Segoe UI',sans-serif";
const FONT_DISPLAY = "'Playfair Display',Georgia,serif";

function el(tag, attrs = {}, parent = null) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  }
  if (parent) parent.appendChild(node);
  return node;
}

function text(parent, x, y, str, attrs = {}) {
  const t = el('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'central', ...attrs }, parent);
  t.textContent = str;
  return t;
}

function norm360(d) {
  return ((d % 360) + 360) % 360;
}

export function makeProjector(ascLon) {
  const angleFor = (lon) => norm360(180 + (lon - ascLon));
  const pt = (lon, r, angleOverride = null) => {
    const theta = ((angleOverride !== null ? angleOverride : angleFor(lon)) * Math.PI) / 180;
    return { x: CX + r * Math.cos(theta), y: CY - r * Math.sin(theta) };
  };
  const thetaFor = (lon) => {
    const theta = ((angleFor(lon)) * Math.PI) / 180;
    return theta;
  };
  return { angleFor, pt, thetaFor };
}

/**
 * Giãn nhãn theo góc màn hình để glyph không chồng nhau.
 * items: [{ angle, ... }] (angle 0..360). Trả về mảng cùng thứ tự với angle đã điều chỉnh.
 */
export function spreadAngles(items, minSep = 8.5) {
  if (!items.length) return [];
  const sorted = items.map((it, i) => ({ ...it, _i: i })).sort((a, b) => a.angle - b.angle);
  // Xoay vòng để cắt tại khoảng trống lớn nhất → cụm không vắt qua 0/360.
  let cut = 0, bestGap = -1;
  for (let i = 0; i < sorted.length; i++) {
    const cur = sorted[i].angle;
    const next = i + 1 < sorted.length ? sorted[i + 1].angle : sorted[0].angle + 360;
    const gap = next - cur;
    if (gap > bestGap) { bestGap = gap; cut = (i + 1) % sorted.length; }
  }
  const arranged = [];
  for (let k = 0; k < sorted.length; k++) {
    const src = sorted[(cut + k) % sorted.length];
    let angle = src.angle;
    if (k > 0) {
      const prev = arranged[k - 1]._placed;
      while (angle < prev + minSep) angle += 360;
    }
    arranged.push({ ...src, _placed: angle });
  }
  // Kéo cụm về giữa nếu bị lệch nhiều so với vị trí gốc (không để lệch quá 22°).
  const out = new Array(items.length);
  for (const a of arranged) {
    let delta = a._placed - a.angle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    // giới hạn dịch chuyển để không lấn sang cung khác
    const clamped = Math.max(-24, Math.min(24, delta));
    out[a._i] = norm360(a.angle + clamped);
  }
  return out;
}

function clusterOffset(items) {
  return spreadAngles(items, 8.6);
}

/**
 * Vẽ vòng bản đồ sao vào container (HTMLElement).
 * options: { minor: boolean, showNodes: boolean, showLilith: boolean, showFortune: boolean }
 */
export function renderChartWheel(container, chart, options = {}) {
  const opts = { minor: false, showNodes: true, showLilith: true, showFortune: true, showSouthNode: true, ...options };
  const ascLon = chart.angles.asc.lon;
  const { angleFor, pt, thetaFor } = makeProjector(ascLon);

  container.innerHTML = '';
  const svg = el('svg', {
    viewBox: '0 0 760 760', class: 'chart-svg', role: 'img',
    'aria-label': `Bản đồ sao của ${chart.input.name || 'bạn'}, Cung Mọc ${chart.angles.asc.signName}`,
    xmlns: NS,
  });
  const defs = el('defs', {}, svg);
  const glow = el('filter', { id: 'wheelGlow', x: '-40%', y: '-40%', width: '180%', height: '180%' }, defs);
  el('feGaussianBlur', { stdDeviation: '2.2', result: 'b' }, glow);
  const merge = el('feMerge', {}, glow);
  el('feMergeNode', { in: 'b' }, merge);
  el('feMergeNode', { in: 'SourceGraphic' }, merge);

  const gBack = el('g', { class: 'wheel-back' }, svg);
  const gZodiac = el('g', { class: 'wheel-zodiac' }, svg);
  const gHouses = el('g', { class: 'wheel-houses' }, svg);
  const gAspect = el('g', { class: 'wheel-aspects' }, svg);
  const gTicks = el('g', { class: 'wheel-ticks' }, svg);
  const gPlanets = el('g', { class: 'wheel-planets' }, svg);
  const gCenter = el('g', { class: 'wheel-center' }, svg);

  // ── Nền: đĩa tối + vòng tròn hướng dẫn ──────────────────────────────
  el('circle', { cx: CX, cy: CY, r: R_OUT + 2, fill: 'rgba(7,10,26,0.55)', stroke: 'rgba(232,195,122,0.35)', 'stroke-width': 1.4 }, gBack);
  el('circle', { cx: CX, cy: CY, r: R_ZOD_IN, fill: 'rgba(10,14,34,0.72)', stroke: 'rgba(232,195,122,0.22)', 'stroke-width': 1 }, gBack);
  el('circle', { cx: CX, cy: CY, r: R_HOUSE_IN, fill: 'none', stroke: 'rgba(232,195,122,0.16)', 'stroke-width': 1 }, gBack);
  el('circle', { cx: CX, cy: CY, r: R_ASPECT, fill: 'rgba(8,11,28,0.35)', stroke: 'rgba(154,166,201,0.12)', 'stroke-width': 1 }, gBack);

  // ── Vành hoàng đạo: 12 cung, tô màu theo nguyên tố ──────────────────
  for (let i = 0; i < 12; i++) {
    const start = i * 30;
    const mid = start + 15;
    const a0 = (angleFor(start) * Math.PI) / 180;
    const a1 = (angleFor(start + 30) * Math.PI) / 180;
    const am = (angleFor(mid) * Math.PI) / 180;
    const x0 = CX + R_OUT * Math.cos(a0), y0 = CY - R_OUT * Math.sin(a0);
    const x1 = CX + R_OUT * Math.cos(a1), y1 = CY - R_OUT * Math.sin(a1);
    const xi0 = CX + R_ZOD_IN * Math.cos(a0), yi0 = CY - R_ZOD_IN * Math.sin(a0);
    const xi1 = CX + R_ZOD_IN * Math.cos(a1), yi1 = CY - R_ZOD_IN * Math.sin(a1);
    const elColor = ELEMENTS[SIGN_BY_KEY[ZODIAC_ORDER[i]].element].color;
    const d = `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${R_OUT} ${R_OUT} 0 0 0 ${x1.toFixed(2)} ${y1.toFixed(2)} L ${xi1.toFixed(2)} ${yi1.toFixed(2)} A ${R_ZOD_IN} ${R_ZOD_IN} 0 0 1 ${xi0.toFixed(2)} ${yi0.toFixed(2)} Z`;
    el('path', { d, fill: elColor, 'fill-opacity': 0.11, stroke: 'rgba(232,195,122,0.25)', 'stroke-width': 0.8 }, gZodiac);

    // Vạch chia độ mỗi 5°, nhấn mạnh mỗi 10°
    for (let dgr = 0; dgr < 30; dgr += 5) {
      if (dgr === 0) continue;
      const lon = start + dgr;
      const major = dgr % 10 === 0;
      const p1 = pt(lon, R_OUT - 1);
      const p2 = pt(lon, R_OUT - (major ? 8 : 5));
      el('line', { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, stroke: 'rgba(232,195,122,0.35)', 'stroke-width': major ? 1 : 0.6 }, gZodiac);
    }
    // Đường phân cung
    const b0 = pt(start, R_OUT), b1 = pt(start, R_ZOD_IN);
    el('line', { x1: b0.x, y1: b0.y, x2: b1.x, y2: b1.y, stroke: 'rgba(232,195,122,0.55)', 'stroke-width': 1.2 }, gZodiac);

    // Glyph cung
    const gx = CX + R_SIGN_GLYPH * Math.cos(am);
    const gy = CY - R_SIGN_GLYPH * Math.sin(am);
    const signName = SIGN_BY_KEY[ZODIAC_ORDER[i]].name;
    const gt = text(gZodiac, gx, gy, ZODIAC_GLYPH[ZODIAC_ORDER[i]], {
      fill: elColor, 'font-size': 30, 'font-family': FONT_GLYPH, filter: 'url(#wheelGlow)',
    });
    const title = el('title', {}, gt);
    title.textContent = `${signName} — ${ELEMENTS[SIGN_BY_KEY[ZODIAC_ORDER[i]].element].name}`;
  }

  // ── Vành nhà: 12 cung nhà + nhãn góc AC/MC/DC/IC ────────────────────
  const angleKeys = { asc: 'AC', mc: 'MC', dsc: 'DC', ic: 'IC' };
  const angleLon = {
    asc: chart.angles.asc.lon, mc: chart.angles.mc.lon,
    dsc: chart.angles.dsc ? chart.angles.dsc.lon : norm360(ascLon + 180),
    ic: chart.angles.ic ? chart.angles.ic.lon : norm360(chart.angles.mc.lon + 180),
  };
  for (const h of chart.houses) {
    const isAngle = h.house === 1 || h.house === 4 || h.house === 7 || h.house === 10;
    const p1 = pt(h.cusp, R_ZOD_IN), p2 = pt(h.cusp, R_HOUSE_IN);
    el('line', {
      x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
      stroke: isAngle ? 'rgba(232,195,122,0.95)' : 'rgba(232,195,122,0.32)',
      'stroke-width': isAngle ? 2 : 1,
    }, gHouses);
    if (isAngle) {
      el('circle', { cx: p1.x, cy: p1.y, r: 4, fill: '#e8c37a' }, gHouses);
      const labelAt = pt(h.cusp, R_ZOD_IN - 16);
      const lbl = text(gHouses, labelAt.x, labelAt.y, h.house === 1 ? 'AC' : h.house === 4 ? 'IC' : h.house === 7 ? 'DC' : 'MC', {
        fill: '#ffd98a', 'font-size': 13, 'font-weight': 700, 'font-family': FONT_BODY,
        stroke: '#070a1a', 'stroke-width': 4, 'paint-order': 'stroke',
      });
      const at = el('title', {}, lbl);
      at.textContent = h.house === 1 ? `Cung Mọc ${chart.angles.asc.formatted}` : h.house === 10 ? `Thiên Đỉnh ${chart.angles.mc.formatted}` : h.house === 7 ? 'Cung Lặn' : 'Đáy Trời';
    }
  }
  // Số nhà đặt giữa hai cusp liên tiếp
  for (let i = 0; i < chart.houses.length; i++) {
    const cur = chart.houses[i];
    const nxt = chart.houses[(i + 1) % chart.houses.length];
    let span = nxt.cusp - cur.cusp;
    if (span <= 0) span += 360;
    const mid = norm360(cur.cusp + span / 2);
    const p = pt(mid, R_HOUSE_NUM);
    const t = text(gHouses, p.x, p.y, String(cur.house), {
      fill: 'rgba(255,225,170,0.85)', 'font-size': 14, 'font-weight': 600, 'font-family': FONT_DISPLAY,
    });
    const ht = el('title', {}, t);
    const info = HOUSE_BY_NUMBER[cur.house];
    ht.textContent = info ? `${info.name} — ${info.title}` : `Nhà ${cur.house}`;
  }

  // ── Tập điểm để vẽ: hành tinh + góc (AC/MC cho aspect) ──────────────
  const drawKeys = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
  if (opts.showNodes) drawKeys.push('northNode');
  if (opts.showSouthNode) drawKeys.push('southNode');
  if (opts.showLilith) drawKeys.push('lilith');
  if (opts.showFortune) drawKeys.push('partOfFortune');
  drawKeys.push('chiron');

  const items = [];
  for (const key of drawKeys) {
    const p = chart.points[key];
    if (!p) continue;
    items.push({ key, lon: p.lon, angle: angleFor(p.lon), point: p, kind: 'planet' });
  }
  // Góc AC & MC như điểm để vẽ (không có glyph trong vành hành tinh — chỉ dùng cho aspect)
  const aspectNodes = {};
  for (const key of drawKeys) {
    const p = chart.points[key];
    if (p) aspectNodes[key] = p.lon;
  }
  aspectNodes.asc = angleLon.asc;
  aspectNodes.mc = angleLon.mc;
  aspectNodes.dsc = angleLon.dsc;
  aspectNodes.ic = angleLon.ic;

  // ── Khía cạnh ───────────────────────────────────────────────────────
  const aspects = chart.aspects || [];
  for (const asp of aspects) {
    if (asp.type === 'conjunction') continue; // hai đầu trùng hướng — không có dây cung
    if (!opts.minor && !asp.major) continue;
    const lonA = aspectNodes[asp.a];
    const lonB = aspectNodes[asp.b];
    if (lonA === undefined || lonB === undefined) continue;
    const ta = ASPECT_TYPES[asp.type];
    if (!ta) continue;
    const a = pt(lonA, R_ASPECT), b = pt(lonB, R_ASPECT);
    const strength = Math.max(0.25, Math.min(1, 1 - asp.orb / (asp.orbAllowed || 8)));
    const line = el('line', {
      x1: a.x.toFixed(2), y1: a.y.toFixed(2), x2: b.x.toFixed(2), y2: b.y.toFixed(2),
      stroke: ta.color, 'stroke-width': asp.major ? 0.9 + strength * 0.9 : 0.7,
      'stroke-opacity': asp.major ? 0.32 + strength * 0.34 : 0.2,
      'stroke-linecap': 'round',
    }, gAspect);
    const pa = PLANETS[asp.a] || pointInfo(asp.a);
    const pb = PLANETS[asp.b] || pointInfo(asp.b);
    const tt = el('title', {}, line);
    tt.textContent = `${pa.name || asp.a} ${ta.name.toLowerCase()} ${pb.name || asp.b} · orb ${asp.orb.toFixed(2)}°${asp.applying ? ' · đang tụ' : ' · đang tán'}`;
  }

  // ── Glyph hành tinh, vạch nối về độ thật ────────────────────────────
  items.sort((a, b) => a.angle - b.angle);
  const placedAngles = clusterOffset(items.map((it) => ({ angle: it.angle, key: it.key })));
  const placedByKey = Object.fromEntries(items.map((it, i) => [it.key, placedAngles[i]]));

  for (const it of items) {
    const p = it.point;
    const info = PLANETS[it.key] || pointInfo(it.key);
    const dispAngle = placedByKey[it.key];
    // vạch thật
    const t1 = pt(it.lon, R_TICK_START);
    const t2 = pt(it.lon, R_TICK_END);
    el('circle', { cx: t1.x, cy: t1.y, r: 2.2, fill: info.color || '#e8c37a' }, gTicks);
    el('line', { x1: t1.x, y1: t1.y, x2: t2.x, y2: t2.y, stroke: info.color || '#e8c37a', 'stroke-width': 1.5, 'stroke-opacity': 0.85 }, gTicks);
    // đường dẫn từ vạch tới glyph (nếu lệch)
    let diff = Math.abs(norm360(dispAngle - it.angle + 180) - 180);
    if (diff > 1.5) {
      const g0 = pt(it.lon, R_TICK_END);
      const g1 = pt(it.lon, R_PLANET + 15, dispAngle);
      el('line', { x1: g0.x, y1: g0.y, x2: g1.x, y2: g1.y, stroke: info.color || '#e8c37a', 'stroke-width': 0.8, 'stroke-opacity': 0.5 }, gTicks);
    }
    // glyph
    const gp = pt(it.lon, R_PLANET, dispAngle);
    const isPoint = it.key === 'northNode' || it.key === 'southNode' || it.key === 'lilith' || it.key === 'partOfFortune' || it.key === 'chiron';
    const glyph = text(gPlanets, gp.x, gp.y, info.glyph || p.glyph || '•', {
      fill: info.color || '#e8c37a',
      'font-size': it.key === 'southNode' ? 20 : isPoint ? 21 : 24,
      'font-family': FONT_GLYPH,
      filter: 'url(#wheelGlow)',
      class: 'wheel-planet-glyph',
      'data-key': it.key,
    });
    const title = el('title', {}, glyph);
    const houseInfo = HOUSE_BY_NUMBER[p.house];
    title.textContent = `${info.name || p.name} — ${p.formatted}${p.house ? ` · ${houseInfo ? houseInfo.name : 'Nhà ' + p.house}` : ''}${p.retrograde ? ' · nghịch hành' : ''}${p.dignity ? ' · ' + p.dignity : ''}`;
    // nhãn độ nhỏ bên dưới glyph
    const degLabel = text(gPlanets, gp.x, gp.y + 20, `${Math.floor(p.degInSign)}°${p.retrograde ? '℞' : ''}`, {
      fill: 'rgba(232,222,200,0.8)', 'font-size': 8.5, 'font-family': FONT_BODY,
    });
    degLabel.setAttribute('pointer-events', 'none');
  }

  // ── Chữ giữa vòng ───────────────────────────────────────────────────
  const name = (chart.input.name || 'Bản đồ sao').trim();
  const dateParts = String(chart.input.date || '').split('-');
  const dateStr = dateParts.length === 3 ? `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}` : chart.input.date;
  const timeStr = chart.input.timeUnknown ? 'giờ sinh không rõ (12:00)' : (chart.input.time || '');
  const place = chart.input.place || '';
  const lines = [
    { str: name.length > 26 ? name.slice(0, 25) + '…' : name, y: CY - 58, size: 22, fill: '#ffe4ad', family: FONT_DISPLAY, weight: 600 },
    { str: `${timeStr} · ${dateStr}`, y: CY - 26, size: 12.5, fill: 'rgba(236,232,220,0.92)', family: FONT_BODY },
    { str: place.length > 30 ? place.slice(0, 29) + '…' : place, y: CY - 4, size: 11.5, fill: 'rgba(200,205,225,0.8)', family: FONT_BODY },
    { str: `Cung Mọc ${chart.angles.asc.signName} · ${chart.meta ? chart.meta.houseSystemName : ''}`, y: CY + 24, size: 11.5, fill: 'rgba(232,195,122,0.9)', family: FONT_BODY },
    { str: `☉ ${chart.points.sun.degInSign.toFixed(0)}° ${chart.points.sun.signGlyph}   ☽ ${chart.points.moon.degInSign.toFixed(0)}° ${chart.points.moon.signGlyph}   AC ${chart.angles.asc.degInSign.toFixed(0)}° ${chart.angles.asc.signGlyph}`, y: CY + 50, size: 12.5, fill: 'rgba(236,232,220,0.85)', family: FONT_GLYPH },
    { str: 'THIÊN CƠ', y: CY + 86, size: 9, fill: 'rgba(232,195,122,0.55)', family: FONT_BODY, spacing: '3px' },
  ];
  for (const l of lines) {
    const t = text(gCenter, CX, l.y, l.str, {
      fill: l.fill, 'font-size': l.size, 'font-family': l.family, 'font-weight': l.weight || 400,
      'letter-spacing': l.spacing || '0',
    });
    if (l.spacing) t.setAttribute('letter-spacing', l.spacing);
  }

  container.appendChild(svg);
  return svg;
}

/**
 * Chú giải màu cho khía cạnh (dùng ở cạnh vòng).
 */
export function aspectLegend() {
  return Object.values(ASPECT_TYPES).map((t) => ({ key: t.key, name: t.name, glyph: t.glyph, color: t.color }));
}

export function pointGlyph(key) {
  if (key === 'asc') return 'AC';
  if (key === 'mc') return 'MC';
  if (key === 'dsc') return 'DC';
  if (key === 'ic') return 'IC';
  const info = PLANETS[key] || ANGLE_INFO[key];
  return info ? info.glyph || key : key;
}

export { ZODIAC_ORDER, ZODIAC_GLYPH, POINT_ORDER };
