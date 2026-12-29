// Cross-checks Swiss Ephemeris longitudes in this app against NASA/JPL Horizons
// (DE441, geocentric apparent ecliptic longitude of date). Writes test/horizons-results.json.
// Run: node test/verify-horizons.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const sweph = require('sweph');
sweph.set_ephe_path(path.join(root, 'ephe'));
const C = sweph.constants;

const BODIES = [
  ['sun', '10', C.SE_SUN], ['moon', '301', C.SE_MOON], ['mercury', '199', C.SE_MERCURY],
  ['venus', '299', C.SE_VENUS], ['mars', '499', C.SE_MARS], ['jupiter', '5', C.SE_JUPITER],
  ['saturn', '6', C.SE_SATURN], ['uranus', '7', C.SE_URANUS], ['neptune', '8', C.SE_NEPTUNE],
  ['pluto', '9', C.SE_PLUTO],
];
const EPOCHS = [
  { label: 'J2000', y: 2000, m: 1, d: 1, h: 12.0 },
  { label: '1995-05-15 01:30 UT', y: 1995, m: 5, d: 15, h: 1.5 },
  { label: '2024-11-20 18:45 UT', y: 2024, m: 11, d: 20, h: 18.75 },
  { label: '1988-02-29 06:15 UT', y: 1988, m: 2, d: 29, h: 6.25 },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const wrap = (x) => ((x % 360) + 360) % 360;
const diffArcsec = (a, b) => {
  let d = wrap(a - b);
  if (d > 180) d -= 360;
  return d * 3600;
};

function pad(n) { return String(n).padStart(2, '0'); }

async function horizonsLon(bodyId, e) {
  const start = `${e.y}-${pad(e.m)}-${pad(e.d)} ${pad(Math.floor(e.h))}:${pad(Math.round((e.h % 1) * 60))}`;
  const url = new URL('https://ssd.jpl.nasa.gov/api/horizons.api');
  const p = url.searchParams;
  p.set('format', 'text');
  p.set('COMMAND', `'${bodyId}'`);
  p.set('OBJ_DATA', "'NO'");
  p.set('MAKE_EPHEM', "'YES'");
  p.set('EPHEM_TYPE', "'OBSERVER'");
  p.set('CENTER', "'500@399'");
  p.set('START_TIME', `'${start}'`);
  p.set('STOP_TIME', `'${start.slice(0, 14)}${pad(Number(start.slice(14)) + 1)}'`);
  p.set('STEP_SIZE', "'1m'");
  p.set('QUANTITIES', "'31'");
  const urlText = url.toString().replace(/\+/g, '%20');
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(urlText, { signal: AbortSignal.timeout(30000) });
      const text = await r.text();
      const m = /\$\$SOE\s*\n\s*([^\n]+)/.exec(text);
      if (!m) {
        const lines = text.split('\n').filter((l) => /error|cannot|unknown|exceed|limit|invalid|\$\$/i.test(l)).slice(0, 6).join(' | ');
        throw new Error(`no SOE block for ${bodyId} at ${start}: ${lines || text.slice(-300)}`);
      }
      const cols = m[1].trim().split(/\s+/);
      const lon = Number(cols[cols.length - 2]);
      const lat = Number(cols[cols.length - 1]);
      if (!Number.isFinite(lon)) throw new Error('unparseable: ' + m[1]);
      return { lon, lat };
    } catch (err) {
      if (attempt === 2) throw err;
      await sleep(1500 * (attempt + 1));
    }
  }
}

const out = { generatedAt: new Date().toISOString(), engine: `Swiss Ephemeris ${sweph.version()}`, reference: 'NASA/JPL Horizons DE441, geocentric apparent ecliptic of date (ObsEcLon)', epochs: [] };
let worst = 0;

for (const e of EPOCHS) {
  const jd = sweph.julday(e.y, e.m, e.d, e.h, C.SE_GREG_CAL);
  const rows = [];
  for (const [key, id, swId] of BODIES) {
    const r = sweph.calc_ut(jd, swId, C.SEFLG_SWIEPH | C.SEFLG_SPEED);
    const swLon = wrap(r.data[0]);
    const hz = await horizonsLon(id, e);
    const dArcsec = diffArcsec(swLon, hz.lon);
    worst = Math.max(worst, Math.abs(dArcsec));
    rows.push({ body: key, swephLon: Number(swLon.toFixed(6)), horizonsLon: Number(hz.lon.toFixed(6)), diffArcsec: Number(dArcsec.toFixed(3)), ok: Math.abs(dArcsec) < 60 });
    await sleep(250);
  }
  out.epochs.push({ label: e.label, jd, rows });
  console.log(`${e.label}: worst |diff| so far = ${worst.toFixed(2)}″`);
}

out.worstAbsArcsec = Number(worst.toFixed(3));
out.allPass = out.epochs.every((ep) => ep.rows.every((r) => r.ok));
fs.writeFileSync(path.join(__dirname, 'horizons-results.json'), JSON.stringify(out, null, 2));
console.log('worst abs diff (arcsec):', out.worstAbsArcsec, '| all pass:', out.allPass);
if (!out.allPass) process.exitCode = 1;
