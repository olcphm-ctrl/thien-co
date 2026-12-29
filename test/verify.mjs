// Thiên Cơ — offline verification suite.
// Run: node test/verify.mjs   (or: npm test)
//
// Covers: Swiss Ephemeris engine + file presence, replay of the JPL Horizons
// cross-check, timezone/UTC resolution, an independent spherical-trig check of
// Asc/MC from ARMC + true obliquity, house/aspect math, frontend data modules,
// and the live HTTP server (spawned on an ephemeral port).

import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const sweph = require('sweph');
const astro = require(path.join(root, 'src', 'astro.js'));
const { computeChart, computeTransits, engineStatus, ChartError, _internals } = astro;
const C = sweph.constants;

/* ------------------------------------------------------------------ */
/* Harness                                                             */
/* ------------------------------------------------------------------ */

const results = [];
let currentSection = '';

function section(title) {
  currentSection = title;
  console.log(`\n[${title}]`);
}

function test(name, fn) {
  try {
    const detail = fn();
    results.push({ section: currentSection, name, ok: true });
    console.log(`  ok    ${name}${detail ? ` — ${detail}` : ''}`);
  } catch (err) {
    results.push({ section: currentSection, name, ok: false, error: err.message });
    console.log(`  FAIL  ${name} — ${err.message}`);
  }
}

async function testAsync(name, fn) {
  try {
    const detail = await fn();
    results.push({ section: currentSection, name, ok: true });
    console.log(`  ok    ${name}${detail ? ` — ${detail}` : ''}`);
  } catch (err) {
    results.push({ section: currentSection, name, ok: false, error: err.message });
    console.log(`  FAIL  ${name} — ${err.message}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'assertion failed');
}

function approx(actual, expected, tol, label = 'value') {
  const d = Math.abs(actual - expected);
  if (!(d <= tol)) throw new Error(`${label}: expected ${expected} ± ${tol}, got ${actual} (Δ=${d})`);
}

function approxDeg(actual, expected, tolDeg, label = 'angle') {
  let d = ((actual - expected) % 360 + 360) % 360;
  if (d > 180) d -= 360;
  if (!(Math.abs(d) <= tolDeg)) throw new Error(`${label}: expected ${expected}° ± ${tolDeg}°, got ${actual}° (Δ=${d}°)`);
}

const norm360 = (x) => ((x % 360) + 360) % 360;
const wrap180 = (x) => { const v = norm360(x); return v > 180 ? v - 360 : v; };
const angleSep = (a, b) => Math.abs(wrap180(a - b));
const arcsecDiff = (a, b) => Math.abs(wrap180(a - b)) * 3600;

function expectChartError(fn, label) {
  try {
    fn();
  } catch (err) {
    assert(err instanceof ChartError, `${label}: expected ChartError, got ${err && err.name}: ${err && err.message}`);
    assert(err.status === 400, `${label}: expected status 400, got ${err.status}`);
    return err.message;
  }
  throw new Error(`${label}: expected ChartError, but no error was thrown`);
}

/* ------------------------------------------------------------------ */
/* 1. Engine                                                           */
/* ------------------------------------------------------------------ */

section('engine');

test('Swiss Ephemeris loads with .se1 files', () => {
  const st = engineStatus();
  assert(st.ready === true, 'engine not ready');
  assert(st.version === sweph.version(), 'version mismatch');
  assert(st.engine === 'Swiss Ephemeris', 'engine name');
  for (const f of ['sepl_18.se1', 'semo_18.se1', 'seas_18.se1']) assert(st.epheFiles[f] === true, `${f} missing`);
  return `v${st.version} · 3/3 ephemeris files`;
});

/* ------------------------------------------------------------------ */
/* 2. Horizons replay                                                  */
/* ------------------------------------------------------------------ */

section('horizons');

const HZ = JSON.parse(fs.readFileSync(path.join(__dirname, 'horizons-results.json'), 'utf8'));
const BODY_IDS = {
  sun: C.SE_SUN, moon: C.SE_MOON, mercury: C.SE_MERCURY, venus: C.SE_VENUS, mars: C.SE_MARS,
  jupiter: C.SE_JUPITER, saturn: C.SE_SATURN, uranus: C.SE_URANUS, neptune: C.SE_NEPTUNE, pluto: C.SE_PLUTO,
};

test('recorded Horizons run passed with worst ≤ 0.5″', () => {
  assert(HZ.allPass === true, 'allPass is not true');
  assert(typeof HZ.worstAbsArcsec === 'number' && HZ.worstAbsArcsec <= 0.5, `worstAbsArcsec=${HZ.worstAbsArcsec}`);
  const rows = HZ.epochs.flatMap((e) => e.rows);
  assert(rows.length === 40, `expected 40 rows (4 epochs × 10 bodies), got ${rows.length}`);
  assert(rows.every((r) => r.ok === true), 'some rows not ok');
  return `worst |Δ| = ${HZ.worstAbsArcsec}″ across ${rows.length} samples`;
});

test('recomputed ephemeris matches recorded Horizons samples (< 1″)', () => {
  let worst = 0;
  let count = 0;
  for (const ep of HZ.epochs) {
    for (const row of ep.rows) {
      const id = BODY_IDS[row.body];
      assert(id !== undefined, `unknown body ${row.body}`);
      const r = sweph.calc_ut(ep.jd, id, C.SEFLG_SWIEPH | C.SEFLG_SPEED);
      assert(r && r.data && Number.isFinite(Number(r.data[0])), `calc_ut failed for ${row.body} @ ${ep.label}`);
      const lon = norm360(Number(r.data[0]));
      approx(lon, row.swephLon, 1e-5, `${row.body}@${ep.label} sweph replay`);
      const d = arcsecDiff(lon, row.horizonsLon);
      worst = Math.max(worst, d);
      assert(d < 1.0, `${row.body}@${ep.label}: |Δ| = ${d.toFixed(3)}″ vs Horizons`);
      count++;
    }
  }
  return `${count} replayed · recomputed worst |Δ| = ${worst.toFixed(3)}″`;
});

/* ------------------------------------------------------------------ */
/* 3. Time resolution                                                  */
/* ------------------------------------------------------------------ */

section('time');

const BASE = { date: '1990-05-15', time: '08:30', tz: 'Asia/Ho_Chi_Minh', lat: 21.0285, lon: 105.8542 };

test('VN 1990 local 08:30 → 01:30 UTC (+07:00)', () => {
  const c = computeChart(BASE);
  assert(c.meta.offsetMinutes === 420, `offset ${c.meta.offsetMinutes}`);
  assert(c.meta.utcISO === '1990-05-15T01:30:00Z', c.meta.utcISO);
  approx(c.meta.jdUt, sweph.julday(1990, 5, 15, 1.5, C.SE_GREG_CAL), 1e-9, 'jdUt');
  return `${c.meta.utcISO} · JD ${c.meta.jdUt.toFixed(5)}`;
});

test('VN 1970 local 08:00 → 00:00 UTC (+08:00 historical rule)', () => {
  const c = computeChart({ ...BASE, date: '1970-01-01', time: '08:00' });
  assert(c.meta.offsetMinutes === 480, `offset ${c.meta.offsetMinutes}`);
  assert(c.meta.utcISO === '1970-01-01T00:00:00Z', c.meta.utcISO);
  return '+08:00 → 00:00Z';
});

test('utcOffsetMinutes override matches IANA result', () => {
  const iana = computeChart(BASE);
  const ov = computeChart({ ...BASE, tz: undefined, utcOffsetMinutes: 420 });
  assert(ov.meta.utcISO === iana.meta.utcISO, `${ov.meta.utcISO} ≠ ${iana.meta.utcISO}`);
  approx(ov.meta.jdUt, iana.meta.jdUt, 1e-9, 'jdUt');
  assert(ov.meta.tzLabel === 'UTC+07:00', ov.meta.tzLabel);
  return `override 420 → ${ov.meta.utcISO}`;
});

test('negative override −300 → 13:30 UTC', () => {
  const c = computeChart({ ...BASE, tz: undefined, utcOffsetMinutes: -300 });
  assert(c.meta.utcISO === '1990-05-15T13:30:00Z', c.meta.utcISO);
  assert(c.meta.tzLabel === 'UTC-05:00', c.meta.tzLabel);
  return `${c.meta.localISO}`;
});

test('rejects invalid inputs with ChartError 400', () => {
  expectChartError(() => computeChart({ ...BASE, date: '1990-02-31' }), 'nonexistent date');
  expectChartError(() => computeChart({ ...BASE, date: '1699-12-31' }), 'year < 1700');
  expectChartError(() => computeChart({ ...BASE, date: '2201-01-01' }), 'year > 2200');
  expectChartError(() => computeChart({ ...BASE, date: '15/05/1990' }), 'date format');
  expectChartError(() => computeChart({ ...BASE, time: '25:00' }), 'hour');
  expectChartError(() => computeChart({ ...BASE, time: '8:30' }), 'time format');
  expectChartError(() => computeChart({ ...BASE, tz: 'Mars/Olympus' }), 'timezone');
  expectChartError(() => computeChart({ ...BASE, lat: 91 }), 'lat > 90');
  expectChartError(() => computeChart({ ...BASE, lon: 181 }), 'lon > 180');
  expectChartError(() => computeChart({ ...BASE, houseSystem: 'ZZ' }), 'house system');
  expectChartError(() => computeChart({ ...BASE, utcOffsetMinutes: 900 }), 'offset > +14h');
  return '11 invalid cases rejected';
});

test('outside 1800–2399 falls back to Moshier and flags it', () => {
  const c = computeChart({ date: '1750-06-15', time: '12:00', tz: 'Asia/Ho_Chi_Minh', lat: 21, lon: 105 });
  assert(c.meta.ephemerisFallback === true, 'ephemerisFallback not set');
  assert(c.points.sun.usedMoshier === true, 'sun not flagged Moshier');
  const c2 = computeChart({ date: '2150-06-15', time: '12:00', tz: 'Asia/Ho_Chi_Minh', lat: 21, lon: 105 });
  assert(c2.meta.ephemerisFallback === false, '2150 should use .se1');
  return '1750 → Moshier · 2150 → .se1';
});

/* ------------------------------------------------------------------ */
/* 4. Sample chart (Hà Nội 1990-05-15 08:30)                           */
/* ------------------------------------------------------------------ */

section('sample-chart');

const SAMPLE = computeChart(BASE);

test('Sun, Moon, Asc, MC match verified positions', () => {
  approx(SAMPLE.points.sun.lon, 53.974229, 5e-4, 'Sun lon');
  assert(SAMPLE.points.sun.formatted === '23°58\'27" Kim Ngưu', SAMPLE.points.sun.formatted);
  assert(SAMPLE.points.sun.signKey === 'taurus' && SAMPLE.points.sun.house === 11, `sun sign/house ${SAMPLE.points.sun.signKey}/${SAMPLE.points.sun.house}`);
  assert(SAMPLE.points.moon.formatted === '21°46\'41" Ma Kết', SAMPLE.points.moon.formatted);
  assert(SAMPLE.points.moon.signKey === 'capricorn' && SAMPLE.points.moon.house === 7, `moon sign/house ${SAMPLE.points.moon.signKey}/${SAMPLE.points.moon.house}`);
  assert(SAMPLE.angles.asc.formatted === '9°28\'58" Cự Giải', SAMPLE.angles.asc.formatted);
  assert(SAMPLE.angles.mc.formatted === '0°57\'29" Bạch Dương', SAMPLE.angles.mc.formatted);
  approx(SAMPLE.angles.asc.lon, 99.482795, 5e-4, 'Asc lon');
  approx(SAMPLE.angles.mc.lon, 0.958237, 5e-4, 'MC lon');
  return 'Sun 23°58\'27" Kim Ngưu H11 · Moon 21°46\'41" Ma Kết H7 · AC 9°28\'58" Cự Giải';
});

test('meta: ARMC in degrees, GST in hours, JD, moon phase', () => {
  approx(SAMPLE.meta.armc, 0.879159, 5e-5, 'armc°');
  approx(SAMPLE.meta.siderealTimeHours, 17.001664, 1e-5, 'GST h');
  approx(SAMPLE.meta.jdUt, 2448026.5625, 1e-6, 'jdUt');
  assert(SAMPLE.meta.engine === 'Swiss Ephemeris', SAMPLE.meta.engine);
  assert(SAMPLE.meta.ephemerisFallback === false, 'unexpected fallback');
  assert(SAMPLE.meta.moonPhase.key === 'waningGibbous', SAMPLE.meta.moonPhase.key);
  approx(SAMPLE.meta.moonPhase.illumination, 76.6, 0.2, 'illumination');
  assert(SAMPLE.chartRuler.key === 'moon', `ruler ${SAMPLE.chartRuler.key}`);
  return `ARMC ${SAMPLE.meta.armc.toFixed(4)}° · GST ${SAMPLE.meta.siderealTimeHours}h · phase ${SAMPLE.meta.moonPhase.name}`;
});

test('houses: 12 cusps, cusp1 = Asc, cusp10 = MC, cusps ordered', () => {
  assert(SAMPLE.houses.length === 12, `houses ${SAMPLE.houses.length}`);
  approxDeg(SAMPLE.houses[0].cusp, SAMPLE.angles.asc.lon, 1e-6, 'cusp1 vs Asc');
  approxDeg(SAMPLE.houses[9].cusp, SAMPLE.angles.mc.lon, 1e-6, 'cusp10 vs MC');
  for (let i = 0; i < 12; i++) {
    const span = norm360(SAMPLE.houses[(i + 1) % 12].cusp - SAMPLE.houses[i].cusp);
    assert(span > 0 && span < 180, `house ${i + 1} span ${span}`);
  }
  return `Placidus · span cusp1→2 = ${norm360(SAMPLE.houses[1].cusp - SAMPLE.houses[0].cusp).toFixed(2)}°`;
});

test('points, angles and derived points', () => {
  const expected = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron', 'northNode', 'southNode', 'lilith', 'partOfFortune'];
  for (const k of expected) assert(SAMPLE.points[k] && Number.isFinite(SAMPLE.points[k].lon), `missing point ${k}`);
  assert(expected.length === Object.keys(SAMPLE.points).length, 'unexpected point count');
  const n = SAMPLE.points.northNode;
  approxDeg(SAMPLE.points.southNode.lon, norm360(n.lon + 180), 1e-9, 'South Node opposite North Node');
  approxDeg(SAMPLE.angles.dsc.lon, norm360(SAMPLE.angles.asc.lon + 180), 1e-9, 'DSC opposite ASC');
  approxDeg(SAMPLE.angles.ic.lon, norm360(SAMPLE.angles.mc.lon + 180), 1e-9, 'IC opposite MC');
  const pofExpected = SAMPLE.meta.dayChart
    ? norm360(SAMPLE.angles.asc.lon + SAMPLE.points.moon.lon - SAMPLE.points.sun.lon)
    : norm360(SAMPLE.angles.asc.lon + SAMPLE.points.sun.lon - SAMPLE.points.moon.lon);
  approxDeg(SAMPLE.points.partOfFortune.lon, pofExpected, 1e-9, 'Part of Fortune');
  return `${expected.length} points · PoF ${SAMPLE.points.partOfFortune.formatted}`;
});

test('stats add up (11 = 10 planets + Asc)', () => {
  const s = SAMPLE.stats;
  const sum = (o) => Object.values(o).reduce((a, b) => a + b.count, 0);
  assert(sum(s.elements) === 11, `elements sum ${sum(s.elements)}`);
  assert(sum(s.modes) === 11, `modes sum ${sum(s.modes)}`);
  assert(sum(s.polarities) === 11, `polarities sum ${sum(s.polarities)}`);
  assert(s.hemispheres.above + s.hemispheres.below === 10, 'above+below');
  assert(s.hemispheres.east + s.hemispheres.west === 10, 'east+west');
  const hc = s.houseCounts.reduce((a, b) => a + b.count, 0);
  assert(hc === 10, `houseCounts sum ${hc}`);
  assert(SAMPLE.dominants.length === 5, `dominants ${SAMPLE.dominants.length}`);
  return `dominants: ${SAMPLE.dominants.slice(0, 3).map((d) => d.name).join(', ')}…`;
});

test('aspects: geometry, orbs, uniqueness', () => {
  assert(SAMPLE.aspects.length > 0, 'no aspects');
  const lonOf = (k) => {
    if (k === 'asc') return SAMPLE.angles.asc.lon;
    if (k === 'mc') return SAMPLE.angles.mc.lon;
    return SAMPLE.points[k].lon;
  };
  const seen = new Set();
  for (const a of SAMPLE.aspects) {
    assert(a.orb <= a.orbAllowed + 1e-9, `${a.a}/${a.b} orb ${a.orb} > ${a.orbAllowed}`);
    const sep = angleSep(lonOf(a.a), lonOf(a.b));
    approx(Math.abs(sep - a.angle), a.orb, 0.02, `${a.a}–${a.b} ${a.type} orb geometry`);
    const sig = [a.a, a.b].sort().join('|');
    assert(!seen.has(sig), `duplicate pair ${sig}`);
    seen.add(sig);
    assert(typeof a.applying === 'boolean', 'applying not boolean');
    assert(typeof a.major === 'boolean', 'major not boolean');
  }
  for (let i = 1; i < SAMPLE.aspects.length; i++) {
    const p = SAMPLE.aspects[i - 1], q = SAMPLE.aspects[i];
    assert(p.major === q.major || p.major === true, 'not sorted major-first');
    if (p.major === q.major) assert(p.orb <= q.orb, 'not sorted by orb');
  }
  return `${SAMPLE.aspects.length} aspects (${SAMPLE.aspects.filter((a) => a.major).length} major)`;
});

test('patterns reference real points', () => {
  for (const p of SAMPLE.patterns) {
    assert(p.label && p.detail, 'pattern missing label/detail');
    assert(p.points.length >= 3, 'pattern needs ≥ 3 points');
    for (const k of p.points) assert(SAMPLE.points[k], `pattern references unknown ${k}`);
  }
  return `${SAMPLE.patterns.map((p) => p.label).join(' · ')}`;
});

test('moon phase elongation is consistent with Sun/Moon', () => {
  const elong = norm360(SAMPLE.points.moon.lon - SAMPLE.points.sun.lon);
  approx(SAMPLE.meta.moonPhase.elongation, Number(elong.toFixed(3)), 0.002, 'elongation');
  return `${SAMPLE.meta.moonPhase.elongation}° · ${SAMPLE.meta.moonPhase.name} · ${SAMPLE.meta.moonPhase.illumination}%`;
});

/* ------------------------------------------------------------------ */
/* 5. Independent Asc/MC spherical-trig check                          */
/* ------------------------------------------------------------------ */

section('independent-angles');

function anglesFromArmc(armcDeg, epsDeg, latDeg) {
  const th = (armcDeg * Math.PI) / 180;
  const eps = (epsDeg * Math.PI) / 180;
  const phi = (latDeg * Math.PI) / 180;
  const mc = norm360((Math.atan2(Math.sin(th), Math.cos(th) * Math.cos(eps)) * 180) / Math.PI);
  const asc = norm360((Math.atan2(-Math.cos(th), Math.sin(th) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps)) * 180) / Math.PI + 180);
  return { asc, mc };
}

const ANGLE_CASES = [
  ['Hà Nội 1990', { date: '1990-05-15', time: '08:30', tz: 'Asia/Ho_Chi_Minh', lat: 21.0285, lon: 105.8542 }],
  ['London 2000', { date: '2000-01-01', time: '12:00', tz: 'Europe/London', lat: 51.5074, lon: -0.1278 }],
  ['Sydney 1988', { date: '1988-02-29', time: '06:15', tz: 'Australia/Sydney', lat: -33.8688, lon: 151.2093 }],
  ['Reykjavík 2024', { date: '2024-11-20', time: '18:45', tz: 'Atlantic/Reykjavik', lat: 64.1466, lon: -21.9426 }],
  ['Quito 1975', { date: '1975-04-30', time: '23:59', tz: 'America/Guayaquil', lat: -0.1807, lon: -78.4678 }],
  ['Tokyo 2010', { date: '2010-07-07', time: '07:07', tz: 'Asia/Tokyo', lat: 35.6762, lon: 139.6503 }],
  ['New York 2026', { date: '2026-12-29', time: '00:00', tz: 'America/New_York', lat: 40.7128, lon: -74.006 }],
];

test('Asc/MC from ARMC + true obliquity match sweph across 7 sites', () => {
  let worstAsc = 0, worstMc = 0;
  for (const [label, input] of ANGLE_CASES) {
    const chart = computeChart(input);
    const nut = sweph.calc_ut(chart.meta.jdUt, C.SE_ECL_NUT, C.SEFLG_SWIEPH);
    const epsTrue = Number(nut.data[0]);
    assert(epsTrue > 22 && epsTrue < 25, `obliquity ${epsTrue}`);
    const formula = anglesFromArmc(chart.meta.armc, epsTrue, input.lat);
    const dAsc = arcsecDiff(formula.asc, chart.angles.asc.lon);
    const dMc = arcsecDiff(formula.mc, chart.angles.mc.lon);
    worstAsc = Math.max(worstAsc, dAsc);
    worstMc = Math.max(worstMc, dMc);
    assert(dAsc < 2.0, `${label}: Asc off by ${dAsc.toFixed(3)}″`);
    assert(dMc < 2.0, `${label}: MC off by ${dMc.toFixed(3)}″`);
    approxDeg(chart.angles.dsc.lon, norm360(chart.angles.asc.lon + 180), 1e-9, `${label} DSC`);
    approxDeg(chart.angles.ic.lon, norm360(chart.angles.mc.lon + 180), 1e-9, `${label} IC`);
    approxDeg(chart.houses[0].cusp, chart.angles.asc.lon, 1e-6, `${label} cusp1`);
    approxDeg(chart.houses[9].cusp, chart.angles.mc.lon, 1e-6, `${label} cusp10`);
  }
  return `worst Asc Δ ${worstAsc.toFixed(4)}″ · worst MC Δ ${worstMc.toFixed(4)}″`;
});

/* ------------------------------------------------------------------ */
/* 6. House + angle math                                               */
/* ------------------------------------------------------------------ */

section('math');

test('houseOf boundaries and wrap-around', () => {
  const equal = Array.from({ length: 12 }, (_, i) => i * 30);
  assert(_internals.houseOf(0, equal) === 1, '0° → H1');
  assert(_internals.houseOf(15, equal) === 1, '15° → H1');
  assert(_internals.houseOf(29.999, equal) === 1, '29.999° → H1');
  assert(_internals.houseOf(30, equal) === 2, '30° → H2');
  assert(_internals.houseOf(330, equal) === 12, '330° → H12');
  assert(_internals.houseOf(359.999, equal) === 12, '359.999° → H12');
  assert(_internals.houseOf(-1, equal) === 12, '−1° wraps to H12');
  assert(_internals.houseOf(360, equal) === 1, '360° wraps to H1');
  const shifted = equal.map((c) => norm360(c + 350)); // cusps 350, 20, 50, …
  assert(_internals.houseOf(355, shifted) === 1, 'shifted 355 → H1');
  assert(_internals.houseOf(10, shifted) === 1, 'shifted 10 → H1');
  assert(_internals.houseOf(20, shifted) === 2, 'shifted 20 → H2');
  assert(_internals.houseOf(345, shifted) === 12, 'shifted 345 → H12');
  return '16 boundary probes';
});

test('norm360 / wrap180 / angleSep', () => {
  assert(_internals.norm360(-10) === 350, 'norm360(-10)');
  assert(_internals.norm360(370) === 10, 'norm360(370)');
  assert(_internals.wrap180(190) === -170, 'wrap180(190)');
  assert(_internals.wrap180(-190) === 170, 'wrap180(-190)');
  assert(_internals.angleSep(359, 1) === 2, 'angleSep(359,1)');
  assert(_internals.angleSep(0, 180) === 180, 'angleSep(0,180)');
  return 'ok';
});

test('dmsString formats arcminutes/arcseconds and carries 60″', () => {
  const d = _internals.dmsString;
  assert(d(23 + 58 / 60 + 27 / 3600) === '23°58\'27"', d(23 + 58 / 60 + 27 / 3600));
  assert(d(29 + 59 / 60 + 59.9999999 / 3600) === '30°00\'00"', d(29 + 59 / 60 + 59.9999999 / 3600));
  assert(d(29.5) === '29°30\'00"', d(29.5));
  assert(d(0) === '0°00\'00"', d(0));
  return '23°58\'27" · 30°00\'00" carry · 0°00\'00"';
});

test('second chart (London 2000) aspects also obey geometry', () => {
  const c = computeChart(ANGLE_CASES[1][1]);
  assert(c.aspects.length > 0, 'no aspects');
  const lonOf = (k) => (k === 'asc' ? c.angles.asc.lon : k === 'mc' ? c.angles.mc.lon : c.points[k].lon);
  for (const a of c.aspects) {
    const sep = angleSep(lonOf(a.a), lonOf(a.b));
    approx(Math.abs(sep - a.angle), a.orb, 0.02, `${a.a}–${a.b} ${a.type}`);
    assert(a.orb <= a.orbAllowed + 1e-9, 'orb exceeds allowed');
  }
  return `${c.aspects.length} aspects · Sun ${c.points.sun.formatted}`;
});

/* ------------------------------------------------------------------ */
/* 7. Frontend data modules                                            */
/* ------------------------------------------------------------------ */

section('data-modules');

const dataUrl = (file) => pathToFileURL(path.join(root, 'public', 'js', 'data', file)).href;
const D = {};
for (const file of ['signs.js', 'planets.js', 'houses.js', 'aspects.js', 'tarot.js', 'numerology.js']) {
  D[file] = await import(dataUrl(file));
}

test('signs: 12 with balanced elements/modes/polarities and valid rulers', () => {
  const { SIGNS, ELEMENTS, MODES } = D['signs.js'];
  assert(SIGNS.length === 12, `got ${SIGNS.length}`);
  assert(new Set(SIGNS.map((s) => s.key)).size === 12, 'duplicate sign keys');
  const count = (fn) => SIGNS.reduce((m, s) => { const k = fn(s); m[k] = (m[k] || 0) + 1; return m; }, {});
  const el = count((s) => s.element);
  const mo = count((s) => s.mode);
  const po = count((s) => s.polarity);
  for (const k of Object.keys(ELEMENTS)) assert(el[k] === 3, `element ${k}: ${el[k]}`);
  for (const k of Object.keys(MODES)) assert(mo[k] === 4, `mode ${k}: ${mo[k]}`);
  assert(po.yang === 6 && po.yin === 6, 'polarities');
  const planets = D['planets.js'].PLANETS;
  for (const s of SIGNS) {
    assert(s.name && s.glyph, `${s.key} missing name/glyph`);
    assert(planets[s.ruler], `${s.key} ruler ${s.ruler} missing in PLANETS`);
    assert(s.texts && s.texts.sun && s.texts.moon && s.texts.asc, `${s.key} missing texts`);
    assert(s.essence && s.strengths.length >= 3 && s.shadows.length >= 3, `${s.key} missing essence/strengths/shadows`);
  }
  return '3 per element · 4 per mode · 6/6 · rulers valid';
});

test('planets: 15 points with names and glyphs', () => {
  const { PLANETS, POINT_ORDER } = D['planets.js'];
  const keys = Object.keys(PLANETS);
  assert(keys.length === 15, `got ${keys.length}`);
  for (const k of ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron', 'northNode', 'southNode', 'lilith', 'partOfFortune']) {
    assert(PLANETS[k], `missing ${k}`);
    assert(PLANETS[k].vi || PLANETS[k].name, `${k} missing name`);
  }
  assert(Array.isArray(POINT_ORDER) && POINT_ORDER.length === 15, 'POINT_ORDER length');
  return `${keys.length} points`;
});

test('houses: 12 house meanings + system labels', () => {
  const { HOUSES, HOUSE_BY_NUMBER, HOUSE_SYSTEM_LABELS } = D['houses.js'];
  assert(HOUSES.length === 12, `got ${HOUSES.length}`);
  for (let i = 1; i <= 12; i++) {
    assert(HOUSE_BY_NUMBER[i] && HOUSE_BY_NUMBER[i].house === i, `house ${i}`);
    assert(HOUSE_BY_NUMBER[i].vi || HOUSE_BY_NUMBER[i].name, `house ${i} missing label`);
  }
  for (const k of ['P', 'K', 'W', 'E', 'R', 'C', 'O']) assert(HOUSE_SYSTEM_LABELS[k], `system ${k} missing`);
  return `12 houses · ${Object.keys(HOUSE_SYSTEM_LABELS).join('/')}`;
});

test('aspects: 9 types, documented angles, 5 backend majors aligned', () => {
  const { ASPECT_TYPES, ASPECT_ORDER, POLARITY_LABEL } = D['aspects.js'];
  const { ASPECTS } = require(path.join(root, 'src', 'constants.js'));
  assert(ASPECT_ORDER.length === 9, `order ${ASPECT_ORDER.length}`);
  const EXPECT = {
    conjunction: 0, opposition: 180, trine: 120, square: 90, sextile: 60,
    quincunx: 150, semisextile: 30, semisquare: 45, sesquisquare: 135,
  };
  for (const k of ASPECT_ORDER) {
    const a = ASPECT_TYPES[k];
    assert(a, `missing ${k}`);
    assert(a.angle === EXPECT[k], `${k} angle ${a.angle} ≠ ${EXPECT[k]}`);
    assert(a.name && a.glyph, `${k} name/glyph`);
    assert(POLARITY_LABEL[a.polarity], `${k} polarity ${a.polarity}`);
    const backend = ASPECTS.find((x) => x.key === k);
    assert(backend && backend.angle === a.angle, `backend aspect ${k} mismatch`);
  }
  assert(ASPECTS.length === 9, `backend aspects ${ASPECTS.length}`);
  const majors = ASPECTS.filter((x) => x.major).map((x) => x.key);
  assert(majors.length === 5 && ['conjunction', 'opposition', 'trine', 'square', 'sextile'].every((k) => majors.includes(k)), `majors ${majors.join(',')}`);
  for (const a of ASPECTS) assert(Number.isFinite(a.orb) && a.orb > 0 && a.orb <= 10, `${a.key} orb ${a.orb}`);
  return 'conj 0° · opp 180° · trine 120° · square 90° · sextile 60° (5 major) + 4 minor · backend aligned';
});

test('tarot: 78 unique cards, both directions, 4 spreads', () => {
  const { TAROT, SPREADS } = D['tarot.js'];
  assert(TAROT.length === 78, `got ${TAROT.length}`);
  assert(new Set(TAROT.map((c) => c.id)).size === 78, 'duplicate ids');
  assert(TAROT.filter((c) => c.arcana === 'major').length === 22, 'major count');
  assert(TAROT.filter((c) => c.arcana === 'minor').length === 56, 'minor count');
  for (const c of TAROT) {
    assert(c.name && c.nameEn, `card ${c.id} name`);
    assert(c.upright && c.upright.text.length >= 30 && c.upright.keys.length >= 2, `card ${c.id} upright`);
    assert(c.reversed && c.reversed.text.length >= 30 && c.reversed.keys.length >= 2, `card ${c.id} reversed`);
  }
  for (const k of ['one', 'three', 'love', 'career']) {
    const sp = SPREADS[k];
    assert(sp && sp.count === sp.positions.length, `spread ${k}`);
    assert(sp.count >= 1 && sp.count <= 78, `spread ${k} count`);
  }
  return '22 major + 56 minor · spreads 1/3/5/5';
});

test('numerology: Pythagorean values, master numbers, core numbers', () => {
  const { normalizeName, reduceNumber, numerologyOf, CORE_KEYS, NUMBER_MEANINGS } = D['numerology.js'];
  assert(normalizeName('Nguyễn Văn Đức') === 'NGUYENVANDUC', normalizeName('Nguyễn Văn Đức'));
  assert(reduceNumber(1990) === 1, 'reduce 1990');
  assert(reduceNumber(11) === 11, 'keep master 11');
  assert(reduceNumber(22) === 22, 'keep master 22');
  assert(reduceNumber(33) === 33, 'keep master 33');
  assert(reduceNumber(29) === 11, '29 → 11');
  assert(reduceNumber(11, { keepMaster: false }) === 2, '11 → 2 when master off');
  const n = numerologyOf('Nguyễn Văn An', '1990-05-15', 2026);
  assert(n.clean === 'NGUYENVANAN', n.clean);
  assert(n.letterCount === 11, `letters ${n.letterCount}`);
  assert(n.expression.raw === 48 && n.expression.value === 3, `expression ${n.expression.raw}/${n.expression.value}`);
  assert(n.soulUrge.raw === 17 && n.soulUrge.value === 8, `soulUrge ${n.soulUrge.raw}/${n.soulUrge.value}`);
  assert(n.personality.raw === 31 && n.personality.value === 4, `personality ${n.personality.raw}/${n.personality.value}`);
  assert(n.birthday.value === 6, `birthday ${n.birthday.value}`);
  assert(n.lifePath.value === 3, `lifePath ${n.lifePath.value}`);
  assert(n.personalYear.value === 3, `personalYear ${n.personalYear.value}`);
  assert(CORE_KEYS.length === 6, 'CORE_KEYS');
  for (const k of [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33]) assert(NUMBER_MEANINGS[k], `meaning ${k}`);
  return 'Life Path 3 · Expression 3 · Soul 8 · Personality 4 · Birthday 6';
});

/* ------------------------------------------------------------------ */
/* 8. HTTP server (spawned)                                            */
/* ------------------------------------------------------------------ */

section('http');

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = await freePort();
const base = `http://127.0.0.1:${port}`;
let childLog = '';
const child = spawn(process.execPath, ['server.js'], {
  cwd: root,
  env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
child.stdout.on('data', (d) => { childLog += String(d); });
child.stderr.on('data', (d) => { childLog += String(d); });

async function postJson(pathname, body) {
  const r = await fetch(base + pathname, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* non-JSON error body */ }
  return { status: r.status, text, json };
}

let serverUp = false;
try {
  for (let i = 0; i < 80; i++) {
    if (child.exitCode !== null) break;
    try {
      const r = await fetch(`${base}/api/health`);
      if (r.ok) { serverUp = true; break; }
    } catch { /* not listening yet */ }
    await sleep(150);
  }
} catch { /* handled below */ }

if (!serverUp) {
  test('server starts on ephemeral port', () => { throw new Error(`server did not start (exit=${child.exitCode})\n${childLog.slice(-800)}`); });
} else {
  await testAsync('server starts and /api/health reports engine ready', async () => {
    const r = await fetch(`${base}/api/health`);
    assert(r.status === 200, `status ${r.status}`);
    const j = await r.json();
    assert(j.ok === true, 'ok');
    assert(j.name === 'Thiên Cơ', j.name);
    assert(j.engine.ready === true, 'engine not ready');
    assert(j.engine.version === sweph.version(), 'version');
    return `port ${port} · ${j.engine.engine} ${j.engine.version}`;
  });

  await testAsync('GET / serves the app shell; static JS/CSS load', async () => {
    const r = await fetch(`${base}/`);
    assert(r.status === 200, `/ status ${r.status}`);
    assert((r.headers.get('content-type') || '').includes('text/html'), 'content-type');
    const html = await r.text();
    assert(html.includes('Thiên Cơ') && html.includes('js/app.js') && html.includes('css/style.css'), 'shell content');
    const js = await fetch(`${base}/js/app.js`);
    assert(js.status === 200, `/js/app.js ${js.status}`);
    assert((js.headers.get('content-type') || '').includes('javascript'), 'js content-type');
    const jsText = await js.text();
    assert(!/Cannot GET|ENOENT/.test(jsText) && jsText.length > 500, 'app.js body');
    const css = await fetch(`${base}/css/style.css`);
    assert(css.status === 200, `/css/style.css ${css.status}`);
    assert((css.headers.get('content-type') || '').includes('css'), 'css content-type');
    return 'index + app.js + style.css';
  });

  await testAsync('POST /api/chart body is byte-identical to direct computeChart', async () => {
    const r = await postJson('/api/chart', BASE);
    assert(r.status === 200, `status ${r.status}`);
    const direct = JSON.stringify(computeChart(BASE));
    assert(r.text === direct, `body differs from direct computeChart (${r.text.length} vs ${direct.length} bytes)`);
    const j = r.json;
    assert(j.houses.length === 12, 'houses');
    assert(j.meta.engine === 'Swiss Ephemeris', 'engine');
    assert(j.aspects.length > 0, 'aspects');
    return `${r.text.length} bytes identical · ${j.aspects.length} aspects`;
  });

  await testAsync('POST /api/chart with explicit utcOffsetMinutes works over HTTP', async () => {
    const r = await postJson('/api/chart', { ...BASE, tz: undefined, utcOffsetMinutes: 420 });
    assert(r.status === 200, `status ${r.status}`);
    assert(r.json.meta.utcISO === '1990-05-15T01:30:00Z', r.json.meta.utcISO);
    assert(r.json.meta.offsetMinutes === 420, 'offset');
    return r.json.meta.tzLabel;
  });

  await testAsync('POST /api/transits returns sky map and sorted aspects', async () => {
    const r = await postJson('/api/transits', { birth: BASE, whenDate: '2026-12-29' });
    assert(r.status === 200, `status ${r.status}`);
    const j = r.json;
    assert(j.sky && Object.keys(j.sky).length === 12, `sky keys ${j.sky && Object.keys(j.sky).length}`);
    for (const k of ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron', 'northNode']) {
      assert(j.sky[k] && Number.isFinite(j.sky[k].lon), `sky.${k}`);
      assert(j.sky[k].natalHouse >= 1 && j.sky[k].natalHouse <= 12, `sky.${k}.natalHouse`);
    }
    assert(j.when.localISO.startsWith('2026-12-29T12:00'), j.when.localISO);
    assert(typeof j.moonPhase.name === 'string' && j.moonPhase.name.length > 0, 'moonPhase');
    assert(Array.isArray(j.transits), 'transits array');
    for (let i = 0; i < j.transits.length; i++) {
      const t = j.transits[i];
      assert(t.orb <= t.orbAllowed + 1e-9, `orb ${t.orb} > ${t.orbAllowed}`);
      assert(t.transitName && t.natalName && t.typeName, 'transit labels');
      if (i > 0) assert(j.transits[i - 1].orb <= t.orb, 'transits not sorted by orb');
    }
    const key = (t) => `${t.transitKey}:${t.natalKey}`;
    assert(new Set(j.transits.map(key)).size === j.transits.length, 'duplicate transit pairs');
    assert(j.natal && j.natal.name, 'natal summary');
    return `${j.transits.length} transits · ${j.when.label}`;
  });

  await testAsync('POST /api/chart rejects bad input with JSON 400', async () => {
    const badDate = await postJson('/api/chart', { ...BASE, date: '1990-02-31' });
    assert(badDate.status === 400, `status ${badDate.status}`);
    assert(badDate.json && /không tồn tại trên lịch/.test(badDate.json.error), `error ${badDate.text}`);
    const badLat = await postJson('/api/chart', { ...BASE, lat: 100 });
    assert(badLat.status === 400 && badLat.json.error, `lat ${badLat.status}`);
    const badHouse = await postJson('/api/chart', { ...BASE, houseSystem: 'ZZ' });
    assert(badHouse.status === 400 && badHouse.json.error, `house ${badHouse.status}`);
    const badJson = await postJson('/api/chart', '{not json');
    assert(badJson.status === 400 && badJson.json.error, `malformed ${badJson.status}`);
    return 'date / lat / house / malformed JSON → 400';
  });

  await testAsync('unknown API route → 404 JSON; locations search works offline', async () => {
    const nf = await fetch(`${base}/api/nope`);
    assert(nf.status === 404, `status ${nf.status}`);
    const nfJson = await nf.json();
    assert(typeof nfJson.error === 'string', 'error field');
    const loc = await fetch(`${base}/api/locations?q=H`);
    assert(loc.status === 200, `locations ${loc.status}`);
    const lj = await loc.json();
    assert(Array.isArray(lj.results) && lj.results.length >= 1, 'no local results');
    assert(lj.results.every((x) => Number.isFinite(x.lat) && Number.isFinite(x.lon) && x.displayName), 'location shape');
    assert(lj.results.some((x) => x.source === 'local'), 'expected local source');
    assert(lj.remoteError === null, `remoteError ${lj.remoteError}`);
    return `${lj.results.length} local matches · 404 JSON ok`;
  });
}

/* ------------------------------------------------------------------ */
/* Teardown + summary                                                  */
/* ------------------------------------------------------------------ */

if (child.exitCode === null) {
  await new Promise((resolve) => {
    const done = () => resolve();
    child.once('exit', done);
    child.kill();
    setTimeout(() => { try { child.kill('SIGKILL'); } catch { /* already gone */ } resolve(); }, 2500);
  });
}

const failed = results.filter((r) => !r.ok);
const passed = results.length - failed.length;
console.log(`\n${'='.repeat(64)}`);
console.log(`Thiên Cơ verification: ${passed}/${results.length} passed · ${failed.length} failed`);
if (failed.length) {
  for (const f of failed) console.log(`  FAIL [${f.section}] ${f.name}: ${f.error}`);
  process.exitCode = 1;
}
