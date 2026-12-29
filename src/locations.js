'use strict';

/**
 * Built-in birthplace dataset: 63 Vietnamese provinces/cities (administrative
 * centres) + ~80 major world cities. Coordinates are city-centre WGS84,
 * rounded to 4 decimals (≈11 m). Used for instant offline search and as a
 * fallback when OpenStreetMap Nominatim is unreachable.
 */

const VN_TZ = 'Asia/Ho_Chi_Minh';

const VN = [
  ['Hà Nội', 'Hà Nội', 21.0278, 105.8342],
  ['TP. Hồ Chí Minh', 'Sài Gòn', 10.7769, 106.7009],
  ['Bệnh viện Từ Dũ', 'TP. Hồ Chí Minh', 10.7679, 106.6849],
  ['Hải Phòng', 'Hải Phòng', 20.8449, 106.6881],
  ['Đà Nẵng', 'Đà Nẵng', 16.0544, 108.2022],
  ['Cần Thơ', 'Cần Thơ', 10.0452, 105.7469],
  ['Huế', 'Thừa Thiên Huế', 16.4637, 107.5909],
  ['Nha Trang', 'Khánh Hòa', 12.2388, 109.1967],
  ['Vũng Tàu', 'Bà Rịa – Vũng Tàu', 10.3460, 107.0843],
  ['Bà Rịa', 'Bà Rịa – Vũng Tàu', 10.4963, 107.1684],
  ['Biên Hòa', 'Đồng Nai', 10.9574, 106.8427],
  ['Thủ Dầu Một', 'Bình Dương', 10.9804, 106.6519],
  ['Long Xuyên', 'An Giang', 10.3864, 105.4352],
  ['Châu Đốc', 'An Giang', 10.7000, 105.1167],
  ['Bắc Giang', 'Bắc Giang', 21.2819, 106.1975],
  ['Bắc Kạn', 'Bắc Kạn', 22.1470, 105.8348],
  ['Bạc Liêu', 'Bạc Liêu', 9.2941, 105.7216],
  ['Bắc Ninh', 'Bắc Ninh', 21.1861, 106.0763],
  ['Bến Tre', 'Bến Tre', 10.2415, 106.3756],
  ['Quy Nhơn', 'Bình Định', 13.7829, 109.2196],
  ['Đồng Xoài', 'Bình Phước', 11.5349, 106.8832],
  ['Phan Thiết', 'Bình Thuận', 10.9289, 108.1021],
  ['Cà Mau', 'Cà Mau', 9.1769, 105.1524],
  ['Cao Bằng', 'Cao Bằng', 22.6657, 106.2570],
  ['Buôn Ma Thuột', 'Đắk Lắk', 12.6667, 108.0500],
  ['Gia Nghĩa', 'Đắk Nông', 12.0042, 107.6907],
  ['Điện Biên Phủ', 'Điện Biên', 21.3860, 103.0230],
  ['Cao Lãnh', 'Đồng Tháp', 10.4602, 105.6329],
  ['Pleiku', 'Gia Lai', 13.9833, 108.0000],
  ['Hà Giang', 'Hà Giang', 22.8233, 104.9836],
  ['Phủ Lý', 'Hà Nam', 20.5411, 105.9139],
  ['Hà Tĩnh', 'Hà Tĩnh', 18.3428, 105.9056],
  ['Hải Dương', 'Hải Dương', 20.9373, 106.3145],
  ['Vị Thanh', 'Hậu Giang', 9.7845, 105.4698],
  ['Hòa Bình', 'Hòa Bình', 20.8172, 105.3376],
  ['Hưng Yên', 'Hưng Yên', 20.6464, 106.0511],
  ['Rạch Giá', 'Kiên Giang', 10.0125, 105.0809],
  ['Hà Tiên', 'Kiên Giang', 10.3833, 104.4833],
  ['Kon Tum', 'Kon Tum', 14.3497, 108.0005],
  ['Lai Châu', 'Lai Châu', 22.3964, 103.4582],
  ['Lạng Sơn', 'Lạng Sơn', 21.8537, 106.7615],
  ['Lào Cai', 'Lào Cai', 22.4856, 103.9707],
  ['Đà Lạt', 'Lâm Đồng', 11.9404, 108.4583],
  ['Bảo Lộc', 'Lâm Đồng', 11.5470, 107.8077],
  ['Tân An', 'Long An', 10.5359, 106.4137],
  ['Nam Định', 'Nam Định', 20.4388, 106.1621],
  ['Vinh', 'Nghệ An', 18.6796, 105.6813],
  ['Ninh Bình', 'Ninh Bình', 20.2506, 105.9745],
  ['Phan Rang – Tháp Chàm', 'Ninh Thuận', 11.5826, 108.9910],
  ['Việt Trì', 'Phú Thọ', 21.3019, 105.4321],
  ['Tuy Hòa', 'Phú Yên', 13.0882, 109.3373],
  ['Đồng Hới', 'Quảng Bình', 17.4689, 106.6223],
  ['Tam Kỳ', 'Quảng Nam', 15.5736, 108.4740],
  ['Hội An', 'Quảng Nam', 15.8801, 108.3380],
  ['Quảng Ngãi', 'Quảng Ngãi', 15.1214, 108.8044],
  ['Hạ Long', 'Quảng Ninh', 20.9712, 107.0448],
  ['Đông Hà', 'Quảng Trị', 16.8163, 107.1003],
  ['Sóc Trăng', 'Sóc Trăng', 9.6025, 105.9739],
  ['Sơn La', 'Sơn La', 21.3270, 103.9144],
  ['Tây Ninh', 'Tây Ninh', 11.3100, 106.0983],
  ['Thái Bình', 'Thái Bình', 20.4463, 106.3365],
  ['Thái Nguyên', 'Thái Nguyên', 21.5866, 105.8482],
  ['Thanh Hóa', 'Thanh Hóa', 19.8067, 105.7852],
  ['Mỹ Tho', 'Tiền Giang', 10.3600, 106.3638],
  ['Trà Vinh', 'Trà Vinh', 9.9513, 106.3346],
  ['Tuyên Quang', 'Tuyên Quang', 21.8236, 105.2142],
  ['Vĩnh Long', 'Vĩnh Long', 10.2537, 105.9722],
  ['Vĩnh Yên', 'Vĩnh Phúc', 21.3089, 105.6048],
  ['Yên Bái', 'Yên Bái', 21.7168, 104.8986],
];

const WORLD = [
  ['Bangkok', 'Thái Lan', 13.7563, 100.5018, 'Asia/Bangkok'],
  ['Chiang Mai', 'Thái Lan', 18.7883, 98.9853, 'Asia/Bangkok'],
  ['Phnom Penh', 'Campuchia', 11.5564, 104.9282, 'Asia/Phnom_Penh'],
  ['Vientiane', 'Lào', 17.9757, 102.6331, 'Asia/Vientiane'],
  ['Yangon', 'Myanmar', 16.8409, 96.1735, 'Asia/Yangon'],
  ['Singapore', 'Singapore', 1.3521, 103.8198, 'Asia/Singapore'],
  ['Kuala Lumpur', 'Malaysia', 3.1390, 101.6869, 'Asia/Kuala_Lumpur'],
  ['Jakarta', 'Indonesia', -6.2088, 106.8456, 'Asia/Jakarta'],
  ['Denpasar (Bali)', 'Indonesia', -8.6705, 115.2126, 'Asia/Makassar'],
  ['Manila', 'Philippines', 14.5995, 120.9842, 'Asia/Manila'],
  ['Seoul', 'Hàn Quốc', 37.5665, 126.9780, 'Asia/Seoul'],
  ['Busan', 'Hàn Quốc', 35.1796, 129.0756, 'Asia/Seoul'],
  ['Tokyo', 'Nhật Bản', 35.6762, 139.6503, 'Asia/Tokyo'],
  ['Osaka', 'Nhật Bản', 34.6937, 135.5023, 'Asia/Tokyo'],
  ['Bắc Kinh', 'Trung Quốc', 39.9042, 116.4074, 'Asia/Shanghai'],
  ['Thượng Hải', 'Trung Quốc', 31.2304, 121.4737, 'Asia/Shanghai'],
  ['Quảng Châu', 'Trung Quốc', 23.1291, 113.2644, 'Asia/Shanghai'],
  ['Hong Kong', 'Trung Quốc', 22.3193, 114.1694, 'Asia/Hong_Kong'],
  ['Đài Bắc', 'Đài Loan', 25.0330, 121.5654, 'Asia/Taipei'],
  ['New Delhi', 'Ấn Độ', 28.6139, 77.2090, 'Asia/Kolkata'],
  ['Mumbai', 'Ấn Độ', 19.0760, 72.8777, 'Asia/Kolkata'],
  ['Bengaluru', 'Ấn Độ', 12.9716, 77.5946, 'Asia/Kolkata'],
  ['Dhaka', 'Bangladesh', 23.8103, 90.4125, 'Asia/Dhaka'],
  ['Colombo', 'Sri Lanka', 6.9271, 79.8612, 'Asia/Colombo'],
  ['Kathmandu', 'Nepal', 27.7172, 85.3240, 'Asia/Kathmandu'],
  ['Dubai', 'UAE', 25.2048, 55.2708, 'Asia/Dubai'],
  ['Abu Dhabi', 'UAE', 24.4539, 54.3773, 'Asia/Dubai'],
  ['Doha', 'Qatar', 25.2854, 51.5310, 'Asia/Qatar'],
  ['Riyadh', 'Ả Rập Xê Út', 24.7136, 46.6753, 'Asia/Riyadh'],
  ['Tehran', 'Iran', 35.6892, 51.3890, 'Asia/Tehran'],
  ['Istanbul', 'Thổ Nhĩ Kỳ', 41.0082, 28.9784, 'Europe/Istanbul'],
  ['Moscow', 'Nga', 55.7558, 37.6173, 'Europe/Moscow'],
  ['Kyiv', 'Ukraine', 50.4501, 30.5234, 'Europe/Kyiv'],
  ['Warsaw', 'Ba Lan', 52.2297, 21.0122, 'Europe/Warsaw'],
  ['Berlin', 'Đức', 52.5200, 13.4050, 'Europe/Berlin'],
  ['Paris', 'Pháp', 48.8566, 2.3522, 'Europe/Paris'],
  ['London', 'Anh', 51.5074, -0.1278, 'Europe/London'],
  ['Dublin', 'Ireland', 53.3498, -6.2603, 'Europe/Dublin'],
  ['Amsterdam', 'Hà Lan', 52.3676, 4.9041, 'Europe/Amsterdam'],
  ['Brussels', 'Bỉ', 50.8503, 4.3517, 'Europe/Brussels'],
  ['Zurich', 'Thụy Sĩ', 47.3769, 8.5417, 'Europe/Zurich'],
  ['Vienna', 'Áo', 48.2082, 16.3738, 'Europe/Vienna'],
  ['Rome', 'Ý', 41.9028, 12.4964, 'Europe/Rome'],
  ['Milan', 'Ý', 45.4642, 9.1900, 'Europe/Rome'],
  ['Madrid', 'Tây Ban Nha', 40.4168, -3.7038, 'Europe/Madrid'],
  ['Barcelona', 'Tây Ban Nha', 41.3874, 2.1686, 'Europe/Madrid'],
  ['Lisbon', 'Bồ Đào Nha', 38.7223, -9.1393, 'Europe/Lisbon'],
  ['Prague', 'Séc', 50.0755, 14.4378, 'Europe/Prague'],
  ['Budapest', 'Hungary', 47.4979, 19.0402, 'Europe/Budapest'],
  ['Stockholm', 'Thụy Điển', 59.3293, 18.0686, 'Europe/Stockholm'],
  ['Oslo', 'Na Uy', 59.9139, 10.7522, 'Europe/Oslo'],
  ['Copenhagen', 'Đan Mạch', 55.6761, 12.5683, 'Europe/Copenhagen'],
  ['Helsinki', 'Phần Lan', 60.1699, 24.9384, 'Europe/Helsinki'],
  ['Athens', 'Hy Lạp', 37.9838, 23.7275, 'Europe/Athens'],
  ['Cairo', 'Ai Cập', 30.0444, 31.2357, 'Africa/Cairo'],
  ['Casablanca', 'Maroc', 33.5731, -7.5898, 'Africa/Casablanca'],
  ['Lagos', 'Nigeria', 6.5244, 3.3792, 'Africa/Lagos'],
  ['Nairobi', 'Kenya', -1.2921, 36.8219, 'Africa/Nairobi'],
  ['Johannesburg', 'Nam Phi', -26.2041, 28.0473, 'Africa/Johannesburg'],
  ['Cape Town', 'Nam Phi', -33.9249, 18.4241, 'Africa/Johannesburg'],
  ['New York', 'Hoa Kỳ', 40.7128, -74.0060, 'America/New_York'],
  ['Boston', 'Hoa Kỳ', 42.3601, -71.0589, 'America/New_York'],
  ['Washington D.C.', 'Hoa Kỳ', 38.9072, -77.0369, 'America/New_York'],
  ['Miami', 'Hoa Kỳ', 25.7617, -80.1918, 'America/New_York'],
  ['Chicago', 'Hoa Kỳ', 41.8781, -87.6298, 'America/Chicago'],
  ['Houston', 'Hoa Kỳ', 29.7604, -95.3698, 'America/Chicago'],
  ['Denver', 'Hoa Kỳ', 39.7392, -104.9903, 'America/Denver'],
  ['Los Angeles', 'Hoa Kỳ', 34.0522, -118.2437, 'America/Los_Angeles'],
  ['San Francisco', 'Hoa Kỳ', 37.7749, -122.4194, 'America/Los_Angeles'],
  ['Seattle', 'Hoa Kỳ', 47.6062, -122.3321, 'America/Los_Angeles'],
  ['Honolulu', 'Hoa Kỳ', 21.3069, -157.8583, 'Pacific/Honolulu'],
  ['Toronto', 'Canada', 43.6532, -79.3832, 'America/Toronto'],
  ['Montreal', 'Canada', 45.5017, -73.5673, 'America/Toronto'],
  ['Vancouver', 'Canada', 49.2827, -123.1207, 'America/Vancouver'],
  ['Mexico City', 'Mexico', 19.4326, -99.1332, 'America/Mexico_City'],
  ['São Paulo', 'Brazil', -23.5505, -46.6333, 'America/Sao_Paulo'],
  ['Rio de Janeiro', 'Brazil', -22.9068, -43.1729, 'America/Sao_Paulo'],
  ['Buenos Aires', 'Argentina', -34.6037, -58.3816, 'America/Argentina/Buenos_Aires'],
  ['Santiago', 'Chile', -33.4489, -70.6693, 'America/Santiago'],
  ['Lima', 'Peru', -12.0464, -77.0428, 'America/Lima'],
  ['Bogotá', 'Colombia', 4.7110, -74.0721, 'America/Bogota'],
  ['Sydney', 'Úc', -33.8688, 151.2093, 'Australia/Sydney'],
  ['Melbourne', 'Úc', -37.8136, 144.9631, 'Australia/Melbourne'],
  ['Brisbane', 'Úc', -27.4698, 153.0251, 'Australia/Brisbane'],
  ['Perth', 'Úc', -31.9505, 115.8605, 'Australia/Perth'],
  ['Auckland', 'New Zealand', -36.8509, 174.7645, 'Pacific/Auckland'],
];

function stripAccents(s) {
  return String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

const ALL = [
  ...VN.map(([name, region, lat, lon]) => ({
    id: `vn:${stripAccents(name).replace(/[^a-z0-9]+/g, '-')}`,
    name,
    region,
    country: 'Việt Nam',
    displayName: `${name}, ${region === name ? '' : `${region}, `}Việt Nam`.replace(', ,', ','),
    lat, lon, tz: VN_TZ, source: 'local',
  })),
  ...WORLD.map(([name, region, lat, lon, tz]) => ({
    id: `world:${stripAccents(name).replace(/[^a-z0-9]+/g, '-')}`,
    name,
    region,
    country: region,
    displayName: `${name}, ${region}`,
    lat, lon, tz, source: 'local',
  })),
];

for (const loc of ALL) loc._norm = stripAccents(`${loc.name} ${loc.region} ${loc.country} ${loc.displayName}`);

function searchLocal(query, limit = 8) {
  const q = stripAccents(String(query || '').trim());
  if (!q) return ALL.slice(0, limit);
  const terms = q.split(/\s+/).filter(Boolean);
  const scored = [];
  for (const loc of ALL) {
    let score = 0;
    let ok = true;
    for (const t of terms) {
      const idx = loc._norm.indexOf(t);
      if (idx === -1) { ok = false; break; }
      score += idx === 0 ? 4 : (loc._norm[idx - 1] === ' ' ? 3 : 1);
    }
    if (!ok) continue;
    if (stripAccents(loc.name).startsWith(q)) score += 6;
    scored.push({ loc, score });
  }
  scored.sort((a, b) => b.score - a.score || a.loc.name.length - b.loc.name.length);
  return scored.slice(0, limit).map((x) => x.loc);
}

module.exports = { ALL, searchLocal, stripAccents, VN_TZ };
