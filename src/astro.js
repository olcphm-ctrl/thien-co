'use strict';

/**
 * Astronomical core — Swiss Ephemeris 2.10.04 via sweph, with DE431 .se1 files
 * in ../ephe (1800–2399). Outside that range the library transparently falls back
 * to the Moshier ephemeris (arcsecond-level for the bodies used here).
 *
 * All longitudes are tropical ecliptic longitude of date, degrees [0, 360).
 * Time input is local civil time + IANA timezone (Luxon/ICU tz database),
 * converted to UTC, then to Julian Day UT for Swiss Ephemeris.
 */

const path = require('path');
const fs = require('fs');
const sweph = require('sweph');
const { DateTime, IANAZone } = require('luxon');
const { SIGNS, DIGNITY, POINT_DEFS, HOUSE_SYSTEMS, ASPECTS } = require('./constants');

const EPHE_DIR = path.join(__dirname, '..', 'ephe');
sweph.set_ephe_path(EPHE_DIR);

const C = sweph.constants;
const EPHE_FLAGS = C.SEFLG_SWIEPH | C.SEFLG_SPEED;
const MOSEPH_FLAGS = C.SEFLG_MOSEPH | C.SEFLG_SPEED;
const EPHE_FILES = ['sepl_18.se1', 'semo_18.se1', 'seas_18.se1'];
const EPHE_READY = EPHE_FILES.every((f) => fs.existsSync(path.join(EPHE_DIR, f)));

const CORE_PLANETS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const ASPECT_KEYS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron', 'northNode', 'asc', 'mc'];
const NAME_BY_KEY = Object.fromEntries(POINT_DEFS.map((d) => [d.key, d.vi]));
NAME_BY_KEY.asc = 'Cung Mọc';
NAME_BY_KEY.mc = 'Thiên Đỉnh';
NAME_BY_KEY.southNode = 'Nam Giao Điểm';
NAME_BY_KEY.partOfFortune = 'Điểm Phúc';
const GLYPH_BY_KEY = Object.fromEntries(POINT_DEFS.map((d) => [d.key, d.glyph]));
GLYPH_BY_KEY.asc = 'AC';
GLYPH_BY_KEY.mc = 'MC';
GLYPH_BY_KEY.southNode = '☋';
GLYPH_BY_KEY.partOfFortune = '⊗';

const MOON_PHASES = [
  { key: 'new', vi: 'Trăng mới' },
  { key: 'waxingCrescent', vi: 'Lưỡi liềm đầu tháng' },
  { key: 'firstQuarter', vi: 'Thượng huyền' },
  { key: 'waxingGibbous', vi: 'Trăng tròn dần' },
  { key: 'full', vi: 'Trăng tròn' },
  { key: 'waningGibbous', vi: 'Trăng khuyết dần' },
  { key: 'lastQuarter', vi: 'Hạ huyền' },
  { key: 'waningCrescent', vi: 'Lưỡi liềm cuối tháng' },
];

class ChartError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'ChartError';
    this.status = status;
  }
}

/* ------------------------------------------------------------------ */
/* Math helpers                                                        */
/* ------------------------------------------------------------------ */

const norm360 = (x) => ((x % 360) + 360) % 360;
const wrap180 = (x) => {
  const v = norm360(x);
  return v > 180 ? v - 360 : v;
};

function angleSep(a, b) {
  const d = Math.abs(wrap180(a - b));
  return d;
}

function signIndex(lon) {
  return Math.floor(norm360(lon) / 30) % 12;
}

function dmsString(degInSign) {
  let deg = Math.floor(degInSign);
  let minF = (degInSign - deg) * 60;
  let min = Math.floor(minF);
  let sec = Math.floor((minF - min) * 60 + 1e-6);
  if (sec >= 60) {
    sec = 0;
    min += 1;
  }
  if (min >= 60) {
    min = 0;
    deg += 1;
  }
  return `${deg}°${String(min).padStart(2, '0')}'${String(sec).padStart(2, '0')}"`;
}

function signInfo(lon) {
  const norm = norm360(lon);
  const idx = signIndex(norm);
  const deg = norm - idx * 30;
  const s = SIGNS[idx];
  return {
    signIndex: idx,
    signKey: s.key,
    signName: s.vi,
    signGlyph: s.glyph,
    element: s.element,
    mode: s.mode,
    polarity: s.polarity,
    degInSign: Number(deg.toFixed(5)),
    dms: dmsString(deg),
    formatted: `${dmsString(deg)} ${s.vi}`,
  };
}

/* ------------------------------------------------------------------ */
/* Time handling                                                       */
/* ------------------------------------------------------------------ */

function resolveMoment(input) {
  const date = String(input.date ?? '').trim();
  const time = String(input.time ?? '').trim();
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!dm) throw new ChartError('Ngày sinh phải có dạng YYYY-MM-DD.');
  const tm = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(time);
  if (!tm) throw new ChartError('Giờ sinh phải có dạng HH:mm.');
  const year = Number(dm[1]), month = Number(dm[2]), day = Number(dm[3]);
  const hour = Number(tm[1]), minute = Number(tm[2]), second = Number(tm[3] || 0);
  if (year < 1700 || year > 2200) throw new ChartError('Ứng dụng hỗ trợ năm sinh trong khoảng 1700–2200.');
  if (hour > 23 || minute > 59 || second > 59) throw new ChartError('Giờ sinh không hợp lệ.');

  const hasOverride = input.utcOffsetMinutes !== undefined && input.utcOffsetMinutes !== null && input.utcOffsetMinutes !== '';
  let utc, offsetMinutes, tzLabel, localISO, IANA = null;

  if (hasOverride) {
    const ov = Number(input.utcOffsetMinutes);
    if (!Number.isFinite(ov) || Math.abs(ov) > 14 * 60) throw new ChartError('Lệch múi giờ tùy chỉnh phải nằm trong khoảng -14:00 đến +14:00.');
    const wall = DateTime.fromISO(`${date}T${time}`, { zone: 'UTC' });
    if (!wall.isValid) throw new ChartError('Ngày giờ không tồn tại trên lịch.');
    // Verify the calendar date actually exists (Luxon rolls over invalid dates like 1990-02-31).
    if (wall.year !== year || wall.month !== month || wall.day !== day) throw new ChartError('Ngày sinh không tồn tại trên lịch.');
    utc = wall.minus({ minutes: Math.round(ov) });
    offsetMinutes = Math.round(ov);
    const sign = offsetMinutes >= 0 ? '+' : '-';
    const abs = Math.abs(offsetMinutes);
    tzLabel = `UTC${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
    localISO = `${date}T${time.length === 5 ? `${time}:00` : time}${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
  } else {
    const tz = String(input.tz || 'Asia/Ho_Chi_Minh').trim() || 'Asia/Ho_Chi_Minh';
    if (!IANAZone.isValidZone(tz)) throw new ChartError(`Múi giờ không hợp lệ: ${tz}`);
    const local = DateTime.fromISO(`${date}T${time}`, { zone: tz });
    if (!local.isValid) throw new ChartError('Ngày giờ không tồn tại trên lịch.');
    if (local.year !== year || local.month !== month || local.day !== day) throw new ChartError('Ngày sinh không tồn tại trên lịch.');
    utc = local.toUTC();
    offsetMinutes = local.offset;
    tzLabel = `${tz} (UTC${offsetMinutes >= 0 ? '+' : '-'}${String(Math.floor(Math.abs(offsetMinutes) / 60)).padStart(2, '0')}:${String(Math.abs(offsetMinutes) % 60).padStart(2, '0')})`;
    IANA = tz;
    localISO = local.toISO({ suppressMilliseconds: true });
  }

  const hourDecimal = utc.hour + utc.minute / 60 + (utc.second + utc.millisecond / 1000) / 3600;
  const jdUt = sweph.julday(utc.year, utc.month, utc.day, hourDecimal, C.SE_GREG_CAL);

  // Sanity: round-trip the Julian Day through sweph.revjul and compare to UTC.
  const rev = sweph.revjul(jdUt, C.SE_GREG_CAL);
  if (rev.year !== utc.year || rev.month !== utc.month) throw new ChartError('Không chuyển đổi được sang Julian Day.', 500);

  return {
    date, time, year, month, day, hour, minute, second,
    tz: IANA,
    tzLabel,
    offsetMinutes,
    localISO,
    utcISO: utc.toISO({ suppressMilliseconds: true }).replace('Z', 'Z'),
    utc,
    jdUt,
  };
}

/* ------------------------------------------------------------------ */
/* Swiss Ephemeris wrappers                                            */
/* ------------------------------------------------------------------ */

function calcBody(jdUt, id) {
  let r = sweph.calc_ut(jdUt, id, EPHE_FLAGS);
  let usedMoshier = false;
  if (!r || !r.data || Number.isNaN(Number(r.data[0]))) {
    r = sweph.calc_ut(jdUt, id, MOSEPH_FLAGS);
    usedMoshier = true;
  }
  if (!r || !r.data || Number.isNaN(Number(r.data[0]))) {
    throw new ChartError(`Swiss Ephemeris không trả về kết quả cho thiên thể id=${id}: ${r && r.error ? r.error : 'unknown'}`, 500);
  }
  if (r.error && !usedMoshier) {
    // sweph auto-falls back to Moshier outside the .se1 range; note it.
    usedMoshier = /Moshier/i.test(r.error);
  }
  const [lon, lat, dist, lonSpeed, latSpeed, distSpeed] = r.data;
  return {
    lon: norm360(Number(lon)),
    lat: Number(lat),
    dist: Number(dist),
    speed: Number(lonSpeed),
    latSpeed: Number(latSpeed),
    distSpeed: Number(distSpeed),
    usedMoshier,
    flag: r.flag,
  };
}

function houseOf(lon, cusps) {
  const L = norm360(lon);
  for (let i = 0; i < 12; i++) {
    const a = norm360(cusps[i]);
    const b = norm360(cusps[(i + 1) % 12]);
    const span = norm360(b - a);
    const off = norm360(L - a);
    if (span > 0 && off < span) return i + 1;
  }
  // Numeric edge: fall back to nearest preceding cusp.
  let best = 1, bestOff = Infinity;
  for (let i = 0; i < 12; i++) {
    const off = norm360(L - norm360(cusps[i]));
    if (off < bestOff) { bestOff = off; best = i + 1; }
  }
  return best;
}

function sunAltitude(jdUt, lat, lon) {
  const eq = sweph.calc_ut(jdUt, C.SE_SUN, C.SEFLG_SWIEPH | C.SEFLG_EQUATORIAL);
  const ra = norm360(Number(eq.data[0]));
  const dec = Number(eq.data[1]);
  // sweph.sidtime() is Greenwich sidereal time; add east longitude for LST.
  const lstDeg = norm360(sweph.sidtime(jdUt) * 15 + lon);
  const H = wrap180(lstDeg - ra);
  const phi = (lat * Math.PI) / 180;
  const d = (dec * Math.PI) / 180;
  const h = (H * Math.PI) / 180;
  const sinAlt = Math.sin(phi) * Math.sin(d) + Math.cos(phi) * Math.cos(d) * Math.cos(h);
  return (Math.asin(Math.max(-1, Math.min(1, sinAlt))) * 180) / Math.PI;
}

function moonPhaseInfo(moonLon, sunLon) {
  const elong = norm360(moonLon - sunLon);
  const idx = Math.floor(norm360(elong + 22.5) / 45) % 8;
  const phase = MOON_PHASES[idx];
  const illumination = ((1 - Math.cos((elong * Math.PI) / 180)) / 2) * 100;
  return {
    elongation: Number(elong.toFixed(3)),
    key: phase.key,
    name: phase.vi,
    illumination: Number(illumination.toFixed(1)),
  };
}

function dignityOf(planetKey, signKey) {
  const list = (k) => (DIGNITY[k] && DIGNITY[k][planetKey]) || [];
  if (list('domicile').includes(signKey)) return { score: 5, label: 'Nội trú', key: 'domicile' };
  if (list('exaltation').includes(signKey)) return { score: 4, label: 'Vượng', key: 'exaltation' };
  if (list('detriment').includes(signKey)) return { score: -4, label: 'Hãm', key: 'detriment' };
  if (list('fall').includes(signKey)) return { score: -3, label: 'Rơi', key: 'fall' };
  return { score: 0, label: 'Trung tính', key: 'peregrine' };
}

/* ------------------------------------------------------------------ */
/* Aspects                                                             */
/* ------------------------------------------------------------------ */

function orbFor(aspect, aKey, bKey) {
  const isLight = (k) => k === 'sun' || k === 'moon';
  const isAngle = (k) => k === 'asc' || k === 'mc';
  if (aspect.major) {
    let orb = aspect.orb;
    if (isLight(aKey)) orb += 2;
    if (isLight(bKey)) orb += 2;
    if (isLight(aKey) && isLight(bKey)) orb += 1;
    if (isAngle(aKey) || isAngle(bKey)) orb += 1;
    return orb;
  }
  let orb = aspect.orb;
  if (isLight(aKey)) orb += 1;
  if (isLight(bKey)) orb += 1;
  return orb;
}

function computeAspects(lonSpeed) {
  const list = [];
  for (let i = 0; i < ASPECT_KEYS.length; i++) {
    for (let j = i + 1; j < ASPECT_KEYS.length; j++) {
      const ka = ASPECT_KEYS[i], kb = ASPECT_KEYS[j];
      const A = lonSpeed[ka], B = lonSpeed[kb];
      if (!A || !B) continue;
      const sep = angleSep(A.lon, B.lon);
      const raw = A.lon - B.lon;
      let best = null;
      for (const asp of ASPECTS) {
        const orbAllowed = orbFor(asp, ka, kb);
        // Signed distance to the nearest branch (+angle or -angle).
        const dPlus = wrap180(raw - asp.angle);
        const dMinus = wrap180(raw + asp.angle);
        const d = Math.abs(dPlus) <= Math.abs(dMinus) ? dPlus : dMinus;
        const orb = Math.abs(d);
        if (orb <= orbAllowed && (!best || orb < best.orb)) {
          best = { asp, d, orb, orbAllowed, sep };
        }
      }
      if (!best) continue;

      // Applying / separating: recompute the same branch one hour later.
      const sa = A.speed / 24, sb = B.speed / 24;
      const laterRaw = raw + sa - sb;
      const laterPlus = wrap180(laterRaw - best.asp.angle);
      const laterMinus = wrap180(laterRaw + best.asp.angle);
      const dLater = Math.abs(laterPlus) <= Math.abs(laterMinus) ? laterPlus : laterMinus;
      const applying = Math.abs(dLater) < Math.abs(best.d);

      list.push({
        a: ka,
        b: kb,
        type: best.asp.key,
        typeName: best.asp.vi,
        glyph: best.asp.glyph,
        angle: best.asp.angle,
        orb: Number(best.orb.toFixed(2)),
        orbAllowed: Number(best.orbAllowed.toFixed(1)),
        applying,
        major: best.asp.major,
      });
    }
  }
  list.sort((x, y) => Number(y.major) - Number(x.major) || x.orb - y.orb);
  return list;
}

/* ------------------------------------------------------------------ */
/* Chart patterns                                                      */
/* ------------------------------------------------------------------ */

function findPatterns(points, aspects) {
  const patterns = [];
  const planetKeys = CORE_PLANETS;
  const has = (a, b, type, maxOrb = 8) =>
    aspects.some((x) => x.type === type && ((x.a === a && x.b === b) || (x.a === b && x.b === a)) && x.orb <= maxOrb);

  // Stellium by sign
  const bySign = new Map();
  for (const k of planetKeys) {
    const key = points[k].signKey;
    if (!bySign.has(key)) bySign.set(key, []);
    bySign.get(key).push(k);
  }
  for (const [signKey, keys] of bySign) {
    if (keys.length >= 3) {
      const s = SIGNS.find((x) => x.key === signKey);
      patterns.push({ type: 'stellium', kind: 'sign', label: `Stellium ${s.vi}`, detail: `${keys.length} hành tinh cùng cung ${s.vi}`, points: keys });
    }
  }
  // Stellium by house
  const byHouse = new Map();
  for (const k of planetKeys) {
    const h = points[k].house;
    if (!byHouse.has(h)) byHouse.set(h, []);
    byHouse.get(h).push(k);
  }
  for (const [h, keys] of byHouse) {
    if (keys.length >= 3) {
      patterns.push({ type: 'stellium', kind: 'house', label: `Stellium Nhà ${h}`, detail: `${keys.length} hành tinh hội tụ trong nhà ${h}`, points: keys });
    }
  }

  const combos3 = [];
  for (let i = 0; i < planetKeys.length; i++)
    for (let j = i + 1; j < planetKeys.length; j++)
      for (let k = j + 1; k < planetKeys.length; k++) combos3.push([planetKeys[i], planetKeys[j], planetKeys[k]]);

  // Grand trine
  for (const [a, b, c] of combos3) {
    if (has(a, b, 'trine', 7) && has(b, c, 'trine', 7) && has(a, c, 'trine', 7)) {
      const el = points[a].element;
      const elVi = { fire: 'Lửa', earth: 'Đất', air: 'Khí', water: 'Nước' }[el];
      patterns.push({ type: 'grandTrine', label: `Đại tam giác hệ ${elVi}`, detail: `${NAME_BY_KEY[a]}, ${NAME_BY_KEY[b]}, ${NAME_BY_KEY[c]} nâng đỡ nhau`, points: [a, b, c] });
    }
  }
  // T-square: opposition + two squares to a third point
  for (let i = 0; i < planetKeys.length; i++) {
    for (let j = i + 1; j < planetKeys.length; j++) {
      const a = planetKeys[i], b = planetKeys[j];
      if (!has(a, b, 'opposition', 8)) continue;
      for (const c of planetKeys) {
        if (c === a || c === b) continue;
        if (has(a, c, 'square', 7) && has(b, c, 'square', 7)) {
          patterns.push({ type: 'tSquare', label: `T-square đỉnh ${NAME_BY_KEY[c]}`, detail: `${NAME_BY_KEY[a]} đối đầu ${NAME_BY_KEY[b]}, cùng vuông góc ${NAME_BY_KEY[c]}`, points: [a, b, c] });
        }
      }
    }
  }
  // Grand cross: 2 oppositions + 4 squares
  for (let i = 0; i < planetKeys.length; i++) {
    for (let j = i + 1; j < planetKeys.length; j++) {
      for (let k = j + 1; k < planetKeys.length; k++) {
        for (let l = k + 1; l < planetKeys.length; l++) {
          const q = [planetKeys[i], planetKeys[j], planetKeys[k], planetKeys[l]];
          const opp = [];
          for (let x = 0; x < 4; x++) for (let y = x + 1; y < 4; y++) if (has(q[x], q[y], 'opposition', 8)) opp.push([q[x], q[y]]);
          if (opp.length !== 2) continue;
          const flat = new Set(opp.flat());
          if (flat.size !== 4) continue;
          const pairA = opp[0], pairB = opp[1];
          const allSq = pairA.every((u) => pairB.every((v) => has(u, v, 'square', 7)));
          if (allSq) patterns.push({ type: 'grandCross', label: 'Đại Thập Tự', detail: `${q.map((x) => NAME_BY_KEY[x]).join(', ')} tạo bốn góc vuông và hai trục đối`, points: q });
        }
      }
    }
  }
  // Yod: sextile pair both quincunx a third
  for (const [a, b, c] of combos3) {
    const triples = [[a, b, c], [a, c, b], [b, c, a]];
    for (const [x, y, apex] of triples) {
      if (has(x, y, 'sextile', 5) && has(x, apex, 'quincunx', 3) && has(y, apex, 'quincunx', 3)) {
        patterns.push({ type: 'yod', label: `Yod hướng ${NAME_BY_KEY[apex]}`, detail: `${NAME_BY_KEY[x]} lục hợp ${NAME_BY_KEY[y]}, cùng bất hài hòa ${NAME_BY_KEY[apex]}`, points: [x, y, apex] });
      }
    }
  }

  // Deduplicate by type+points signature
  const seen = new Set();
  return patterns.filter((p) => {
    const sig = `${p.type}:${[...p.points].sort().join(',')}`;
    if (seen.has(sig)) return false;
    seen.add(sig);
    return true;
  });
}

/* ------------------------------------------------------------------ */
/* Chart                                                               */
/* ------------------------------------------------------------------ */

function computeChart(input) {
  const moment = resolveMoment(input || {});
  const jdUt = moment.jdUt;

  const lat = Number(input.lat);
  const lon = Number(input.lon);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) throw new ChartError('Vĩ độ phải nằm trong khoảng -90 đến 90.');
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) throw new ChartError('Kinh độ phải nằm trong khoảng -180 đến 180.');

  const requestedSystem = String(input.houseSystem || 'P').toUpperCase();
  if (!HOUSE_SYSTEMS[requestedSystem]) throw new ChartError(`Hệ nhà không hỗ trợ: ${requestedSystem}`);
  let hsys = requestedSystem;
  let houseSystemNote = null;

  let hres = sweph.houses(jdUt, lat, lon, hsys);
  if (!hres || !hres.data || !Array.isArray(hres.data.houses) || hres.data.houses.length < 12 || (hres.error && String(hres.error).trim())) {
    const fallback = hsys === 'P' || hsys === 'K' ? 'O' : 'P';
    const h2 = sweph.houses(jdUt, lat, lon, fallback);
    if (!h2 || !h2.data || !Array.isArray(h2.data.houses) || h2.data.houses.length < 12) {
      throw new ChartError('Không tính được hệ nhà cho vị trí này.', 500);
    }
    houseSystemNote = `Hệ ${HOUSE_SYSTEMS[hsys]} không xác định tại vĩ độ ${lat.toFixed(2)}°; đã dùng ${HOUSE_SYSTEMS[fallback]} thay thế.`;
    hsys = fallback;
    hres = h2;
  }

  const cusps = hres.data.houses.slice(0, 12).map((x) => norm360(Number(x)));
  const pts = hres.data.points;
  const ascLon = norm360(Number(pts[0]));
  const mcLon = norm360(Number(pts[1]));
  const armc = norm360(Number(pts[2]));
  const vertexLon = norm360(Number(pts[3]));

  const points = {};
  let usedMoshierAny = false;

  for (const def of POINT_DEFS) {
    const id = C[def.constName];
    const r = calcBody(jdUt, id);
    if (r.usedMoshier) usedMoshierAny = true;
    const info = signInfo(r.lon);
    const isNode = def.group === 'node';
    points[def.key] = {
      key: def.key,
      name: def.vi,
      glyph: def.glyph,
      group: def.group,
      lon: r.lon,
      lonRaw: r.lon,
      lat: r.lat,
      speed: r.speed,
      dist: r.dist,
      ...info,
      house: houseOf(r.lon, cusps),
      retrograde: r.speed < 0,
      usedMoshier: r.usedMoshier,
      ...(isNode ? {} : {}),
    };
  }

  // Derived points: South Node, Part of Fortune
  {
    const n = points.northNode;
    const lonS = norm360(n.lon + 180);
    points.southNode = {
      key: 'southNode', name: NAME_BY_KEY.southNode, glyph: GLYPH_BY_KEY.southNode, group: 'node',
      lon: lonS, lat: -n.lat, speed: n.speed, dist: n.dist, ...signInfo(lonS),
      house: houseOf(lonS, cusps), retrograde: n.speed < 0, usedMoshier: n.usedMoshier,
    };
  }

  const sunAlt = sunAltitude(jdUt, lat, lon);
  const isDay = sunAlt > 0;
  {
    const sun = points.sun.lon, moon = points.moon.lon;
    const lonPof = norm360(isDay ? ascLon + moon - sun : ascLon + sun - moon);
    points.partOfFortune = {
      key: 'partOfFortune', name: NAME_BY_KEY.partOfFortune, glyph: GLYPH_BY_KEY.partOfFortune, group: 'point',
      lon: lonPof, lat: 0, speed: 0, dist: 0, ...signInfo(lonPof),
      house: houseOf(lonPof, cusps), retrograde: false, usedMoshier: points.sun.usedMoshier,
    };
  }

  const asc = {
    key: 'asc', name: 'Cung Mọc', short: 'AC', glyph: 'AC', lon: ascLon, ...signInfo(ascLon), house: 1,
  };
  const mc = {
    key: 'mc', name: 'Thiên Đỉnh', short: 'MC', glyph: 'MC', lon: mcLon, ...signInfo(mcLon), house: 10,
  };
  const dsc = { key: 'dsc', name: 'Cung Lặn', short: 'DC', lon: norm360(ascLon + 180), ...signInfo(ascLon + 180) };
  const ic = { key: 'ic', name: 'Đáy Trời', short: 'IC', lon: norm360(mcLon + 180), ...signInfo(mcLon + 180) };
  const vertex = { key: 'vertex', name: 'Vertex', lon: vertexLon, ...signInfo(vertexLon) };

  const houses = cusps.map((c, i) => ({
    house: i + 1,
    cusp: c,
    ...signInfo(c),
  }));

  // Aspects among core points + angles
  const lonSpeed = {};
  for (const k of ASPECT_KEYS) {
    if (k === 'asc') lonSpeed.asc = { lon: ascLon, speed: 0 };
    else if (k === 'mc') lonSpeed.mc = { lon: mcLon, speed: 0 };
    else if (points[k]) lonSpeed[k] = { lon: points[k].lon, speed: points[k].speed || 0 };
  }
  const aspects = computeAspects(lonSpeed);

  // Dignities
  for (const k of CORE_PLANETS) {
    const d = dignityOf(k, points[k].signKey);
    points[k].dignity = d.label;
    points[k].dignityKey = d.key;
    points[k].dignityScore = d.score;
  }

  // Element / mode / polarity tallies: 10 planets + Ascendant
  const counted = [...CORE_PLANETS];
  const tally = (getter, keys) => {
    const out = Object.fromEntries(keys.map((k) => [k, 0]));
    for (const k of counted) out[getter(points[k])] += 1;
    out[getter(asc)] += 1;
    for (const k of Object.keys(out)) out[k] = { count: out[k], pct: Number(((out[k] / (counted.length + 1)) * 100).toFixed(1)) };
    return out;
  };
  const elements = tally((p) => p.element, ['fire', 'earth', 'air', 'water']);
  const modes = tally((p) => p.mode, ['cardinal', 'fixed', 'mutable']);
  const polarities = {
    yang: { count: 0 }, yin: { count: 0 },
  };
  for (const k of counted) polarities[points[k].polarity].count += 1;
  polarities[asc.polarity].count += 1;
  for (const k of ['yang', 'yin']) polarities[k].pct = Number(((polarities[k].count / (counted.length + 1)) * 100).toFixed(1));

  // Hemispheres from the 10 planets (using houses)
  const hemi = { above: 0, below: 0, east: 0, west: 0 };
  for (const k of counted) {
    const h = points[k].house;
    if (h >= 7) hemi.above += 1; else hemi.below += 1;
    if ([10, 11, 12, 1, 2, 3].includes(h)) hemi.east += 1; else hemi.west += 1;
  }
  const houseCounts = Array.from({ length: 12 }, (_, i) => ({ house: i + 1, count: 0, points: [] }));
  for (const k of counted) {
    houseCounts[points[k].house - 1].count += 1;
    houseCounts[points[k].house - 1].points.push(k);
  }

  // Chart ruler and dominant planets
  const ascSign = SIGNS[asc.signIndex];
  const chartRulerKey = ascSign.ruler;
  const chartRulerCo = ascSign.coRuler;
  const majorAspectCount = {};
  for (const a of aspects) {
    if (!a.major) continue;
    majorAspectCount[a.a] = (majorAspectCount[a.a] || 0) + 1;
    majorAspectCount[a.b] = (majorAspectCount[a.b] || 0) + 1;
  }
  const dominants = CORE_PLANETS.map((k) => {
    const p = points[k];
    const reasons = [];
    let score = 0;
    if (p.dignityScore) { score += p.dignityScore; reasons.push(p.dignity); }
    if (p.house === 1 || p.house === 10) { score += 3; reasons.push(`góc nổi bật (nhà ${p.house})`); }
    else if (p.house === 4 || p.house === 7) { score += 2; reasons.push(`góc nổi bật (nhà ${p.house})`); }
    else if (p.house === 5 || p.house === 9) { score += 0.5; }
    const aspCount = majorAspectCount[k] || 0;
    if (aspCount) { score += aspCount * 0.35; reasons.push(`${aspCount} khía cạnh chính`); }
    if (k === 'sun' || k === 'moon') { score += 1.5; reasons.push('ánh sáng chủ đạo'); }
    if (k === chartRulerKey || k === chartRulerCo) { score += 3; reasons.push('chủ tinh cung Mọc'); }
    if (k !== 'sun' && k !== 'moon') {
      // conjunction to an angle within 5°
      const nearAsc = aspects.some((a) => a.type === 'conjunction' && a.orb <= 5 && ((a.a === k && a.b === 'asc') || (a.b === k && a.a === 'asc')));
      const nearMc = aspects.some((a) => a.type === 'conjunction' && a.orb <= 5 && ((a.a === k && a.b === 'mc') || (a.b === k && a.a === 'mc')));
      if (nearAsc || nearMc) { score += 2; reasons.push(nearAsc ? 'hội tụ Cung Mọc' : 'hội tụ Thiên Đỉnh'); }
    }
    return { key: k, name: p.name, glyph: p.glyph, signName: p.signName, signGlyph: p.signGlyph, house: p.house, score: Number(score.toFixed(2)), reasons };
  }).sort((a, b) => b.score - a.score);

  const patterns = findPatterns(points, aspects);
  const moonPhase = moonPhaseInfo(points.moon.lon, points.sun.lon);

  const name = String(input.name || '').trim().slice(0, 80) || 'Người ẩn danh';
  const place = input.place && typeof input.place === 'object' ? {
    name: String(input.place.name || '').slice(0, 160),
    displayName: String(input.place.displayName || input.place.name || '').slice(0, 240),
    lat, lon,
  } : { name: '', displayName: '', lat, lon };

  return {
    input: {
      name, date: moment.date, time: moment.time, tz: moment.tz || null,
      tzLabel: moment.tzLabel, offsetMinutes: moment.offsetMinutes,
      lat, lon, place,
      houseSystem: requestedSystem,
      timeUnknown: Boolean(input.timeUnknown),
    },
    meta: {
      jdUt,
      utcISO: moment.utcISO,
      localISO: moment.localISO,
      tz: moment.tz,
      tzLabel: moment.tzLabel,
      offsetMinutes: moment.offsetMinutes,
      siderealTimeHours: Number(sweph.sidtime(jdUt).toFixed(6)),
      armc,
      houseSystem: hsys,
      houseSystemRequested: requestedSystem,
      houseSystemName: HOUSE_SYSTEMS[hsys],
      houseSystemNote,
      engine: 'Swiss Ephemeris',
      engineVersion: sweph.version(),
      epheFiles: EPHE_READY,
      ephemerisFallback: !EPHE_READY || usedMoshierAny,
      dayChart: isDay,
      sunAltitude: Number(sunAlt.toFixed(2)),
      moonPhase,
      timeUnknown: Boolean(input.timeUnknown),
    },
    points,
    angles: { asc, mc, dsc, ic, vertex },
    houses,
    aspects,
    patterns,
    stats: { elements, modes, polarities, hemispheres: hemi, houseCounts },
    dominants: dominants.slice(0, 5),
    chartRuler: {
      key: chartRulerKey,
      name: NAME_BY_KEY[chartRulerKey] || chartRulerKey,
      glyph: GLYPH_BY_KEY[chartRulerKey] || '',
      signKey: asc.signKey,
      signName: asc.signName,
      coRuler: chartRulerCo || null,
      placement: points[chartRulerKey] ? { signName: points[chartRulerKey].signName, house: points[chartRulerKey].house, retrograde: points[chartRulerKey].retrograde } : null,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Transits                                                            */
/* ------------------------------------------------------------------ */

function computeTransits(body) {
  if (!body || !body.birth) throw new ChartError('Thiếu dữ liệu sinh (birth).');
  const chart = computeChart(body.birth);

  let whenUtc, whenLocalISO, whenLabel;
  if (body.whenDate) {
    const wd = String(body.whenDate).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(wd)) throw new ChartError('whenDate phải có dạng YYYY-MM-DD.');
    const tz = chart.input.tz || 'Asia/Ho_Chi_Minh';
    const local = DateTime.fromISO(`${wd}T12:00`, { zone: tz });
    if (!local.isValid || local.toISODate() !== wd) throw new ChartError('Ngày xem không hợp lệ.');
    whenUtc = local.toUTC();
    whenLocalISO = local.toISO({ suppressMilliseconds: true });
    whenLabel = `${wd} · 12:00 (${tz})`;
  } else {
    whenUtc = DateTime.utc();
    const tz = chart.input.tz || 'Asia/Ho_Chi_Minh';
    const local = whenUtc.setZone(tz);
    whenLocalISO = local.toISO({ suppressMilliseconds: true });
    whenLabel = `Hiện tại · ${local.toFormat('dd/MM/yyyy HH:mm')} (${tz})`;
  }
  const whenJd = sweph.julday(
    whenUtc.year, whenUtc.month, whenUtc.day,
    whenUtc.hour + whenUtc.minute / 60 + (whenUtc.second + whenUtc.millisecond / 1000) / 3600,
    C.SE_GREG_CAL,
  );

  const sky = {};
  const skyKeys = CORE_PLANETS.concat(['chiron', 'northNode']);
  for (const def of POINT_DEFS) {
    if (!skyKeys.includes(def.key)) continue;
    const r = calcBody(whenJd, C[def.constName]);
    sky[def.key] = {
      key: def.key, name: def.vi, glyph: def.glyph, group: def.group,
      lon: r.lon, speed: r.speed, ...signInfo(r.lon),
      retrograde: r.speed < 0,
      natalHouse: houseOf(r.lon, chart.houses.map((h) => h.cusp)),
    };
  }

  const whenSunAlt = sunAltitude(whenJd, chart.input.lat, chart.input.lon);
  const moonPhase = moonPhaseInfo(sky.moon.lon, sky.sun.lon);

  const transitPlanets = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
  const natalTargets = ['sun', 'moon', 'mercury', 'venus', 'mars', 'asc', 'mc'];
  const targetPos = {};
  for (const k of natalTargets) {
    if (k === 'asc') targetPos.asc = { lon: chart.angles.asc.lon, speed: 0 };
    else if (k === 'mc') targetPos.mc = { lon: chart.angles.mc.lon, speed: 0 };
    else targetPos[k] = { lon: chart.points[k].lon, speed: chart.points[k].speed || 0 };
  }

  const ORB_BY_TRANSIT = { moon: 3, sun: 2.5, mercury: 2, venus: 2, mars: 2, jupiter: 1.5, saturn: 1.5, uranus: 1, neptune: 1, pluto: 1 };
  const MAJOR = ASPECTS.filter((a) => a.major);
  const transits = [];
  for (const tk of transitPlanets) {
    const T = sky[tk];
    for (const nk of natalTargets) {
      const N = targetPos[nk];
      for (const asp of MAJOR) {
        const raw = T.lon - N.lon;
        const dPlus = wrap180(raw - asp.angle);
        const dMinus = wrap180(raw + asp.angle);
        const d = Math.abs(dPlus) <= Math.abs(dMinus) ? dPlus : dMinus;
        const orb = Math.abs(d);
        const allowed = ORB_BY_TRANSIT[tk];
        if (orb > allowed) continue;
        // quick filter: only the closest aspect for this pair
        const laterRaw = raw + (T.speed - N.speed) / 24;
        const lp = wrap180(laterRaw - asp.angle);
        const lm = wrap180(laterRaw + asp.angle);
        const dLater = Math.abs(lp) <= Math.abs(lm) ? lp : lm;
        transits.push({
          transitKey: tk, transitName: T.name, transitGlyph: T.glyph, transitSign: T.signName, transitSignGlyph: T.signGlyph,
          transitionDeg: T.degInSign,
          transitRetrograde: T.retrograde,
          natalKey: nk,
          natalName: nk === 'asc' ? 'Cung Mọc' : nk === 'mc' ? 'Thiên Đỉnh' : chart.points[nk].name,
          natalGlyph: nk === 'asc' ? 'AC' : nk === 'mc' ? 'MC' : chart.points[nk].glyph,
          natalSign: nk === 'asc' ? chart.angles.asc.signName : nk === 'mc' ? chart.angles.mc.signName : chart.points[nk].signName,
          type: asp.key, typeName: asp.vi, glyph: asp.glyph, angle: asp.angle,
          orb: Number(orb.toFixed(2)), orbAllowed: allowed,
          applying: Math.abs(dLater) < orb,
        });
      }
    }
  }
  // Keep the tightest aspect per transit/natal pair
  const best = new Map();
  for (const t of transits) {
    const k = `${t.transitKey}:${t.natalKey}`;
    if (!best.has(k) || best.get(k).orb > t.orb) best.set(k, t);
  }
  const transitList = [...best.values()].sort((x, y) => x.orb - y.orb);

  const elCount = { fire: 0, earth: 0, air: 0, water: 0 };
  for (const k of CORE_PLANETS) elCount[sky[k].element] += 1;
  const skyElements = Object.fromEntries(Object.entries(elCount).map(([k, v]) => [k, { count: v, pct: Number(((v / CORE_PLANETS.length) * 100).toFixed(1)) }]));

  return {
    when: {
      jdUt: whenJd,
      utcISO: whenUtc.toISO({ suppressMilliseconds: true }),
      localISO: whenLocalISO,
      label: whenLabel,
      sunAltitude: Number(whenSunAlt.toFixed(2)),
      day: whenSunAlt > 0,
    },
    sky,
    moonPhase,
    skyElements,
    retrogrades: transitPlanets.concat(['chiron']).filter((k) => sky[k] && sky[k].retrograde).map((k) => ({ key: k, name: sky[k].name, glyph: sky[k].glyph, signName: sky[k].signName })),
    transits: transitList,
    natal: {
      name: chart.input.name,
      sun: { glyph: chart.points.sun.glyph, signName: chart.points.sun.signName, deg: chart.points.sun.degInSign },
      moon: { glyph: chart.points.moon.glyph, signName: chart.points.moon.signName, deg: chart.points.moon.degInSign },
      asc: { glyph: 'AC', signName: chart.angles.asc.signName, deg: chart.angles.asc.degInSign },
    },
  };
}

/* ------------------------------------------------------------------ */
/* Status                                                              */
/* ------------------------------------------------------------------ */

function engineStatus() {
  return {
    engine: 'Swiss Ephemeris',
    version: sweph.version(),
    epheDir: EPHE_DIR,
    epheFiles: Object.fromEntries(EPHE_FILES.map((f) => [f, fs.existsSync(path.join(EPHE_DIR, f))])),
    ready: EPHE_READY,
  };
}

module.exports = {
  ChartError,
  computeChart,
  computeTransits,
  engineStatus,
  // exported for tests
  _internals: { norm360, wrap180, angleSep, signOf: signInfo, houseOf, dmsString, dignityOf, moonPhaseInfo, orbFor },
};
