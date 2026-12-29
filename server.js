'use strict';

/**
 * Thiên Cơ — local web server.
 *   node server.js            → http://127.0.0.1:8686
 *   PORT=xxxx HOST=0.0.0.0 node server.js
 *
 * Routes:
 *   GET  /api/health       engine + ephemeris status
 *   GET  /api/locations    birthplace search (local dataset + OpenStreetMap Nominatim)
 *   POST /api/chart        natal chart { name, date, time, tz, lat, lon, houseSystem, ... }
 *   POST /api/transits     current sky vs natal chart { birth: {...}, whenDate?: 'YYYY-MM-DD' }
 */

const os = require('os');
const path = require('path');
const express = require('express');
const tzlookup = require('tz-lookup');
const { computeChart, computeTransits, engineStatus, ChartError } = require('./src/astro');
const { searchLocal, stripAccents } = require('./src/locations');

const app = express();
const PORT = Number(process.env.PORT) || 8686;
// Mặc định nghe mọi giao diện để điện thoại cùng Wi-Fi mở được (mục "rủ người yêu làm chung").
// Muốn khoá lại máy này thôi: HOST=127.0.0.1 node server.js
const HOST = process.env.HOST || '0.0.0.0';

/* ---------------- địa chỉ chia sẻ trong mạng LAN ---------------- */

function privateRank(ip) {
  if (ip.startsWith('192.168.')) return 0;
  if (ip.startsWith('10.')) return 1;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return 2;
  return 9; // không phải dải riêng — vẫn liệt kê sau cùng
}

function lanAddresses() {
  const out = [];
  const ifaces = os.networkInterfaces();
  for (const [iface, list] of Object.entries(ifaces)) {
    for (const a of list || []) {
      if (a.family !== 'IPv4' || a.internal) continue;
      if (a.address.startsWith('169.254.')) continue; // link-local, cấp khi không có DHCP
      out.push({ iface, ip: a.address, rank: privateRank(a.address) });
    }
  }
  out.sort((x, y) => x.rank - y.rank || x.iface.localeCompare(y.iface));
  return out.map(({ iface, ip }) => ({ iface, ip, url: `http://${ip}:${PORT}/#/psyche` }));
}

function lanReachable() {
  return HOST === '0.0.0.0' || HOST === '::' || HOST === '';
}

app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));
app.use(express.static(path.join(__dirname, 'public'), {
  extensions: ['html'],
  etag: true,
  setHeaders(res, filePath) {
    if (/\.(js|css|html)$/.test(filePath)) res.setHeader('Cache-Control', 'no-cache');
  },
}));

function tzForCoords(lat, lon) {
  // Prefer the Vietnamese zone for the Vietnamese mainland box (tz-lookup
  // returns Asia/Bangkok there, which matches current UTC+7 but not the
  // historical Indochina transitions in ICU's Asia/Ho_Chi_Minh record).
  if (lat >= 8 && lat <= 24 && lon >= 101.5 && lon <= 111) return 'Asia/Ho_Chi_Minh';
  try {
    return tzlookup(lat, lon) || 'UTC';
  } catch {
    return 'UTC';
  }
}

/* ---------------- geocoding (local + Nominatim, cached) ---------------- */

const geoCache = new Map(); // key → { at, items }
const GEO_TTL_MS = 24 * 60 * 60 * 1000;

async function nominatimSearch(query) {
  const key = query.toLowerCase();
  const hit = geoCache.get(key);
  if (hit && Date.now() - hit.at < GEO_TTL_MS) return hit.items;

  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('q', query);
  url.searchParams.set('limit', '6');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('accept-language', 'vi');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': 'ThienCo/1.0 (local astrology web app)', Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!r.ok) throw new Error(`Nominatim HTTP ${r.status}`);
    const arr = await r.json();
    const items = (Array.isArray(arr) ? arr : []).map((it) => {
      const lat = Number(it.lat), lon = Number(it.lon);
      const parts = String(it.display_name || '').split(',').map((s) => s.trim()).filter(Boolean);
      const name = String(it.name || parts[0] || query).trim();
      const region = parts.filter((p) => p !== name).slice(0, 2).join(', ');
      const a = it.address || {};
      const country = a.country || '';
      return {
        id: `osm:${it.place_id}`,
        name,
        region,
        country,
        displayName: parts.slice(0, 4).join(', '),
        lat, lon,
        tz: tzForCoords(lat, lon),
        source: 'osm',
      };
    });
    geoCache.set(key, { at: Date.now(), items });
    if (geoCache.size > 400) {
      const oldest = [...geoCache.keys()].slice(0, 100);
      for (const k of oldest) geoCache.delete(k);
    }
    return items;
  } finally {
    clearTimeout(timer);
  }
}

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    name: 'Thiên Cơ',
    time: new Date().toISOString(),
    engine: engineStatus(),
  });
});

// Đường dẫn để gửi cho người khác cùng làm trắc nghiệm (cùng Wi-Fi).
app.get('/api/share', (req, res) => {
  const enabled = lanReachable();
  res.json({
    port: PORT,
    host: HOST,
    lanEnabled: enabled,
    local: `http://127.0.0.1:${PORT}/#/psyche`,
    urls: enabled ? lanAddresses() : [],
    firewallHint: `netsh advfirewall firewall add rule name="Thien Co ${PORT}" dir=in action=allow protocol=TCP localport=${PORT} profile=private`,
  });
});

app.get('/api/locations', async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 80);
  const local = searchLocal(q, 7).map((x) => ({
    id: x.id, name: x.name, region: x.region, country: x.country,
    displayName: x.displayName, lat: x.lat, lon: x.lon, tz: x.tz, source: 'local',
  }));

  let remote = [];
  let remoteError = null;
  if (q.length >= 2) {
    try {
      const items = await nominatimSearch(q);
      const seen = new Set(local.map((x) => `${stripAccents(x.name)}|${x.lat.toFixed(1)}|${x.lon.toFixed(1)}`));
      remote = items.filter((x) => {
        const sig = `${stripAccents(x.name)}|${x.lat.toFixed(1)}|${x.lon.toFixed(1)}`;
        if (seen.has(sig)) return false;
        seen.add(sig);
        return true;
      });
    } catch (e) {
      remoteError = e.name === 'AbortError' ? 'OSM timeout' : String(e.message || e);
    }
  }
  res.json({ query: q, results: [...local, ...remote].slice(0, 12), remoteError });
});

/* ---------------- chart + transits ---------------- */

function sendError(res, e) {
  if (e instanceof ChartError) {
    res.status(e.status || 400).json({ error: e.message });
  } else {
    console.error('[thien-co] unexpected error:', e);
    res.status(500).json({ error: 'Lỗi máy chủ khi tính toán. Xem log terminal để biết chi tiết.' });
  }
}

app.post('/api/chart', (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') throw new ChartError('Thiếu dữ liệu đầu vào.');
    res.json(computeChart(req.body));
  } catch (e) {
    sendError(res, e);
  }
});

app.post('/api/transits', (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') throw new ChartError('Thiếu dữ liệu đầu vào.');
    res.json(computeTransits(req.body));
  } catch (e) {
    sendError(res, e);
  }
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Không tìm thấy API.' }));

// JSON body parse errors + generic handler
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err && err.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'JSON không hợp lệ.' });
    return;
  }
  if (err && err.type === 'entity.too.large') {
    res.status(413).json({ error: 'Dữ liệu gửi lên quá lớn.' });
    return;
  }
  console.error('[thien-co] express error:', err);
  res.status(500).json({ error: 'Lỗi máy chủ.' });
});

if (require.main === module) {
  app.listen(PORT, HOST, () => {
    const st = engineStatus();
    console.log(`Thiên Cơ đang chạy: http://127.0.0.1:${PORT} (bind ${HOST}:${PORT})`);
    if (lanReachable()) {
      const urls = lanAddresses();
      if (urls.length) {
        console.log('Gửi cho người yêu/bạn bè cùng Wi-Fi mở:');
        for (const u of urls) console.log(`  ${u.url}  (${u.iface})`);
      } else {
        console.log('Không tìm thấy địa chỉ LAN nào (đang không nối Wi-Fi/LAN?).');
      }
    } else {
      console.log('Chỉ mở trên máy này (HOST=' + HOST + '). Đặt HOST=0.0.0.0 để chia sẻ trong Wi-Fi.');
    }
    console.log(`Engine: ${st.engine} ${st.version} · ephe files ready: ${st.ready}`);
    if (!st.ready) console.log('CẢNH BÁO: thiếu file ephemeris trong thư mục ephe/ — sẽ dùng Moshier fallback.');
  });
}

module.exports = app;
