# Thiên Cơ — Bản đồ sao chiêm tinh · Tâm lý · Bói toán

Web app tiếng Việt chạy cục bộ (localhost): lập **bản đồ sao chiêm tinh** bằng Swiss Ephemeris với toạ độ thiên văn được kiểm chứng ngược với **NASA/JPL Horizons (DE441)**, diễn giải tâm lý theo cung/hành tinh/khía cạnh, **Tarot 78 lá**, **nhân số học (Numerology)**, và **vận khí (transit)** so với bản đồ gốc.

## Chạy nhanh

Yêu cầu: **Node.js ≥ 18** (khuyến nghị 20/22/24+).

```bat
:: Cách 1 — nhấp đúp
KHOI-DONG.bat

:: Cách 2 — terminal
cd outputs\thien-co
npm install
npm start
```

Mở **http://127.0.0.1:8686** (tự mở bằng `KHOI-DONG.bat`). Cổng mặc định 8686, nghe `0.0.0.0` để **điện thoại cùng Wi-Fi mở được**. Muốn chỉ mở trên chính máy này: `HOST=127.0.0.1`.
Đổi cổng/host: `set PORT=9000 && set HOST=0.0.0.0 && npm start` (PowerShell: `$env:PORT=9000; npm start`).

### Rủ người yêu / bạn bè cùng làm (trong cùng Wi-Fi)

1. Máy tính chạy `KHOI-DONG.bat` (hoặc `npm start`), nối chung một Wi-Fi với điện thoại.
2. Mở tab **Tâm lý → Đánh giá tâm lý — trắc nghiệm**. Thẻ **"Gửi bài trắc nghiệm cho bạn gái"** hiện mã QR + đường dẫn dạng `http://192.168.x.x:8686/#/psyche`.
3. Đưa điện thoại quét QR (hoặc bấm **Sao chép tin nhắn mời** rồi gửi qua Zalo/Messenger). Bạn gái mở là làm được ngay, không cần cài gì; kết quả lưu riêng trên máy cô ấy (`localStorage`), không gửi lên máy chủ.
4. Muốn so kết quả: mỗi người bấm **Sao chép kết quả** rồi gửi cho nhau (văn bản có đủ điểm từng thang + khuyến nghị).
5. Điện thoại không mở được? Kiểm tra cùng Wi-Fi (hoặc bật điểm phát sóng từ điện thoại rồi cho máy tính nối vào), và mở cổng 8686 trong Windows Firewall bằng PowerShell quyền Administrator:
   `netsh advfirewall firewall add rule name="Thien Co 8686" dir=in action=allow protocol=TCP localport=8686 profile=private`

> Lưu ý: đường dẫn LAN chỉ dùng trong mạng nội bộ và chỉ mở được khi máy tính đang bật server.

### Link công khai — không cần máy tính bật (GitHub Pages)

**https://olcphm-ctrl.github.io/thien-co/#/psyche**

- Bản tĩnh của `public/` nằm trong `docs/`, được GitHub Pages phục vụ tại `/thien-co/`. Gửi link này cho bạn gái là cô ấy làm được ngay trên điện thoại/máy tính, kể cả khi máy bạn đã tắt.
- Bản tĩnh chạy đủ: **trắc nghiệm tâm lý 68 câu** (kết quả lưu `localStorage` trên máy người làm), **Tarot 78 lá**, **Nhân số học**. Bản đồ sao (Swiss Ephemeris) và Vận khí cần máy chủ Node cục bộ — mở `#/chart` / `#/transits` ở bản tĩnh sẽ hiện thông báo hướng dẫn chạy `KHOI-DONG.bat`.
- Phát hiện bản tĩnh: frontend gọi `api/health` tương đối; không có `/api` thì bật `offline` — tự chuyển `#/psyche`, thẻ chia sẻ đổi thành "link trang hiện tại" (không QR LAN), ẩn form tính lá số.
- Cập nhật bản công khai: sửa `public/`, chép `public/` → `docs/` (`robocopy public docs /MIR`), rồi `git add -A && git commit -m "..." && git push` — Pages tự build lại từ `/docs`.

## Kiểm chứng

```bat
npm test              :: 35 kiểm tra thiên văn/HTTP + 37 kiểm tra trắc nghiệm tâm lý (offline)
npm run verify:horizons  :: gọi lại API NASA/JPL Horizons (cần internet) và ghi test/horizons-results.json
npm run test:astro    :: chỉ bộ 35 kiểm tra thiên văn + HTTP
npm run test:psych    :: chỉ bộ 37 kiểm tra chấm điểm tâm lý
npm run test:browser  :: Chrome headless qua CDP kiểm tra tab Tâm lý (server phải đang chạy)
npm run test:static   :: dựng server tĩnh nội bộ phục vụ docs/ tại /thien-co/ (không /api) + Chrome headless kiểm tra bản tĩnh
```

Kết quả hiện tại: **35/35 (thiên văn/HTTP) + 37/37 (tâm lý) + 20/20 (trình duyệt, bản cục bộ) + 13/13 (bản tĩnh dưới đường dẫn con) pass**.

### Độ chính xác thiên văn

| Hạng mục | Cách kiểm | Kết quả |
|---|---|---|
| Toạ độ 10 thiên thể (Mặt Trời → Diêm Vương) | Swiss Ephemeris 2.10.04 (`.se1` DE431) so với NASA/JPL Horizons DE441, 4 kỷ nguyên (J2000, 1995, 2024, 1988-02-29) × 10 thiên thể = 40 mẫu | Sai lệch lớn nhất **0.124″ cung** (giới hạn pass: 60″) |
| Phát lại (replay) trong `npm test` | Tính lại 40 mẫu bằng engine đang chạy, so với file Horizons đã ghi | Khớp tuyệt đối với bản ghi; sai lệch lớn nhất với Horizons **0.124″** |
| Cung Mọc / Thiên Đỉnh | Công thức cầu phương độc lập từ ARMC + hoàng đạo chéo thật (true obliquity), 7 vị trí/vĩ độ (Hà Nội, London, Sydney, Reykjavik, Quito, Tokyo, New York) | Lệch **< 0.0001″** so với Swiss Ephemeris |
| Cung nhà | Cusp 1 = Asc, cusp 10 = MC, cusp tăng dần, `houseOf` kiểm biên | Pass |
| Múi giờ | Luxon/IANA: Hà Nội 1990 → +07:00 (01:30 UTC từ 08:30), 1970 → +08:00 lịch sử; override `utcOffsetMinutes`; 11 ca lỗi | Pass |

- Ephemeris: `ephe/sepl_18.se1`, `semo_18.se1`, `seas_18.se1` — phủ **1800–2399**. Riêng 1700–1799 engine tự chuyển sang Moshier và bật cờ `meta.ephemerisFallback = true` để giao diện hiển thị rõ; ngoài 1700–2200 API trả lỗi 400.
- Cao độ Mặt Trời (cờ ngày/đêm và công thức Điểm Phúc) tính bằng giờ sao địa phương `LST = GST·15 + kinh độ`; sai số dưới 0.01° so với công thức thiên văn chuẩn.
- Toạ độ trả về là **hoàng đạo nhiệt đới (tropical) theo ngày (of date)**, kinh độ [0, 360).
- Giờ sinh có thể nhập theo IANA timezone (mặc định `Asia/Ho_Chi_Minh`) hoặc ép lệch múi giờ UTC thủ công trong mục Nâng cao.
- Vị trí: chọn từ 155 địa điểm có sẵn (69 Việt Nam + 86 quốc tế, gồm Bệnh viện Từ Dũ) hoặc nhập lat/lon thủ công; khi có mạng, ô tìm kiếm bổ sung kết quả từ OpenStreetMap Nominatim (timeout 4.5 s, lỗi mạng không chặn tìm kiếm nội bộ).

## Tính năng

- **Tổng quan**: giới thiệu, trạng thái engine, lưu hồ sơ người dùng vào `localStorage`, khôi phục lần nhập gần nhất.
- **Bản đồ sao** (`#/chart`):
  - Bánh xe sao SVG 12 cung · 12 nhà · 15 điểm (10 hành tinh, Chiron, Bắc/Nam Giao Điểm, Lilith, Điểm Phúc) · các đường khía cạnh có màu theo sắc thái.
  - Bảng vị trí (độ–phút–giây, cung, nhà, nghịch hành, tôn vinh/hãm…), bảng 12 cung nhà, danh sách khía cạnh (orb, applying/separating), mẫu hình (Stellium, Đại tam giác, T-square, Đại Thập Tự, Yod).
  - Thông tin kỹ thuật: JD UT, UTC, múi giờ, GST (giờ), ARMC (độ), hệ nhà, pha Mặt Trăng, độ cao Mặt Trời, cờ fallback.
  - 7 hệ nhà: Placidus (P), Koch (K), Whole Sign (W), Equal (E), Regiomontanus (R), Campanus (C), Porphyry (O). Hệ không xác định tại vĩ độ cực sẽ tự fallback và ghi chú trong `meta.houseSystemNote`.
  - Xuất ảnh bánh xe (tải SVG) và in trang (print CSS).
- **Tâm lý** (`#/psyche`) có hai phần (pill chuyển qua lại):
  - **Đánh giá tâm lý — trắc nghiệm** (mặc định, làm được không cần lá số): phiếu tự đánh giá **68 câu / 6 thang đo**, ~8–10 phút — **PHQ-9** (trầm cảm, 2 tuần qua), **GAD-7** (lo âu, 2 tuần qua), **PSS-10** (căng thẳng cảm nhận, 1 tháng qua), **Mini-IPIP** (5 nét tính cách lớn, 20 câu), **RSES** (lòng tự trọng, 10 câu), **Gắn bó** (12 câu tham khảo theo mô hình hai chiều lo âu – né tránh). Bộ lõi PHQ-9 + GAD-7 bắt buộc; các phần còn lại có thể bỏ trống và được ghi rõ là chưa hoàn thành.
    - Chấm điểm theo ngưỡng công bố của từng thang, đảo điểm câu nghịch (PSS-10: câu 4/5/7/8; RSES: câu 3/5/8/9/10; Mini-IPIP: 11 câu đảo).
    - Phân mức nguy cơ **Ổn định / Cần chú ý / Nên gặp chuyên gia / Cần hỗ trợ ngay**. Câu 9 PHQ-9 > 0 hoặc PHQ-9 ≥ 20 → mức khẩn; PHQ-9 ≥ 15 hoặc GAD-7 ≥ 15 → mức cao. Mức cao/khẩn hiện khung cảnh báo kèm đường dây hỗ trợ (Hội Tâm lý trị liệu Việt Nam 1900 63 6446; Đường dây nóng Ngày Mai 096 306 1414; Tổng đài bảo vệ trẻ em 111; Cấp cứu 115).
    - Báo cáo: 4 thẻ điểm lâm sàng, biểu đồ 5 nét tính cách, kiểu gắn bó, bức tranh tổng hợp, điểm cần lưu ý – nguồn lực bảo vệ, khuyến nghị hành động theo từng điểm số, đoạn đối chiếu biểu tượng với lá số (nếu có), sao chép kết quả / in PDF. Kết quả lưu trong `localStorage` (`thienco.psych.v1`, tối đa 8 lần/hồ sơ, xem được lịch sử).
  - **Luận giải bản đồ sao**: diễn giải tiếng Việt theo Big Three (Mặt Trời/Mặt Trăng/Cung Mọc), cân bằng nguyên tố – tính chất – cực tính – bán cầu, từng hành tinh theo cung + nhà, Chiron, Giao Điểm, Lilith, Điểm Phúc, hành tinh thống lĩnh, các dòng khía cạnh (hòa quyện / căng thẳng / dòng chảy / điều chỉnh), mẫu hình, điểm mạnh – thách thức – lời khuyên phát triển.
- **Bói toán** (`#/divination`):
  - **Tarot**: 78 lá (22 Ẩn chính + 56 Ẩn phụ) rút bằng `crypto.getRandomValues`, 4 kiểu trải bài (1 lá, 3 lá, Tình yêu 5 lá, Sự nghiệp 5 lá), lá ngược ~32%, tổng hợp thông điệp.
  - **Nhân số học**: hệ Pythagoras, chuẩn hoá tiếng Việt (bỏ dấu, đ→d), giữ số bậc thầy 11/22/33, 6 chỉ số (Đường Đời, Sứ Mệnh, Linh Hồn, Nhân Cách, Ngày Sinh, Năm Cá Nhân) + lưới chữ cái.
- **Vận khí** (`#/transits`): bản đồ bầu trời hiện tại (hoặc ngày chọn) so với bản đồ gốc: 12 điểm thiên thể theo cung + nhà gốc của người, danh sách transit (orb, applying), nghịch hành, pha Trăng, phân bố nguyên tố, giải thích từng transit.

## Ghi chú nội dung

Phần **thiên văn** (vị trí, nhà, khía cạnh, múi giờ, Julian Day) là tính toán chính xác có kiểm chứng số học. Phần **trắc nghiệm tâm lý** dùng bộ câu hỏi và ngưỡng phân mức của các thang sàng lọc đã công bố (PHQ-9, GAD-7, PSS-10, Mini-IPIP, RSES; thang gắn bó 12 câu là bản tham khảo theo ECR) — kết quả là **sàng lọc tự đánh giá**, không thay thế chẩn đoán của bác sĩ tâm thần hoặc chuyên gia tâm lý. Phần **diễn giải chiêm tinh, Tarot, nhân số học, vận khí** là **hệ biểu tượng tham khảo** theo truyền thống chiêm tinh/tarot/nhân số học — dùng để tự soi chiếu, không phải dự đoán khoa học. Kết quả thiên văn và văn bản diễn giải được tách bạch trong API; người dùng tự quyết định cách dùng phần biểu tượng.

## Cấu trúc

```
thien-co/
├─ server.js                Express 5 API + static server
├─ src/
│  ├─ astro.js              Swiss Ephemeris: computeChart / computeTransits / engineStatus
│  ├─ constants.js          cung, tinh, tôn vinh, nhà, khía cạnh
│  └─ locations.js          danh sách địa điểm + tìm kiếm nội bộ
├─ ephe/                    file ephemeris Swiss Ephemeris (.se1, sefstars.txt, seorbel.txt)
├─ public/
│  ├─ index.html            vỏ ứng dụng
│  ├─ css/style.css         giao diện (dark cosmic, responsive, print)
│  └─ js/
│     ├─ app.js             định tuyến hash, form, hồ sơ, các tab
│     ├─ interpret.js       bộ dựng diễn giải tâm lý tiếng Việt
│     ├─ psych-core.js      chấm điểm trắc nghiệm, phân mức nguy cơ, khuyến nghị, xuất văn bản
│     ├─ psych-ui.js        giao diện phiếu 68 câu + hồ sơ kết quả + lịch sử
│     ├─ share-ui.js        thẻ chia sẻ LAN: mã QR + liên kết + tin nhắn mời
│     ├─ vendor/qrcode.mjs  qrcode-generator 2.0.4 (MIT, Kazuhiko Arase) — vendored

│     ├─ chart-wheel.js     bánh xe sao SVG
│     ├─ tarot-ui.js        giao diện Tarot
│     ├─ numerology-ui.js   giao diện nhân số học
│     ├─ ui.js              helper DOM
│     └─ data/              signs, planets, houses, aspects, tarot, numerology, psych-scales
├─ test/
│  ├─ verify.mjs            bộ kiểm chứng offline (npm run test:astro)
│  ├─ psych-verify.mjs      kiểm chứng chấm điểm trắc nghiệm tâm lý (npm run test:psych)
│  ├─ verify-horizons.mjs   đối chiếu trực tuyến với NASA/JPL Horizons
│  ├─ horizons-results.json kết quả đối chiếu đã ghi
│  └─ horizons-run.log      log lần chạy Horizons
├─ KHOI-DONG.bat            script khởi động cho Windows
└─ package.json
```

## API

`GET /api/health` → `{ ok, name, time, engine: { engine, version, epheDir, epheFiles, ready } }`

`GET /api/share` → `{ port, host, lanEnabled, local, urls: [{ iface, ip, url }], firewallHint }`
(`urls` là các địa chỉ LAN dạng `http://<ip>:<port>/#/psyche`, sắp xếp dải riêng 192.168 → 10 → 172.16; rỗng nếu server chạy `HOST=127.0.0.1`.)

`GET /api/locations?q=...` → `{ query, results: [{ id, name, region, country, displayName, lat, lon, tz, source }], remoteError }`
(`source` = `local` | `osm`; lỗi mạng trả `remoteError`, không làm hỏng kết quả nội bộ.)

`POST /api/chart`

```json
{
  "name": "Nguyễn Văn A",
  "date": "1990-05-15",
  "time": "08:30",
  "tz": "Asia/Ho_Chi_Minh",
  "lat": 21.0285,
  "lon": 105.8542,
  "houseSystem": "P",
  "utcOffsetMinutes": 420
}
```

- `date`: `YYYY-MM-DD`, `time`: `HH:mm` (hoặc `HH:mm:ss`); năm 1700–2200.
- `tz`: IANA; hoặc bỏ `tz` và gửi `utcOffsetMinutes` (phút, −840…840) để ép lệch thủ công.
- `houseSystem`: `P|K|W|E|R|C|O` (mặc định `P`).
- `timeUnknown`: boolean tuỳ chọn (ghi nhận trong `input`/`meta`).
- Trả về JSON: `input`, `meta` (jdUt, utcISO, localISO, offsetMinutes, siderealTimeHours = GST, armc = độ, pha Trăng, v.v.), `points` (15 điểm kèm `lon`, `signKey`, `degInSign`, `dms`, `house`, `retrograde`, `dignity`…), `angles` (asc/mc/dsc/ic/vertex), `houses` (12), `aspects`, `patterns`, `stats`, `dominants`, `chartRuler`.
- Lỗi: HTTP 400/500 với `{ "error": "..." }`. Tối đa thân request 64 kB.

`POST /api/transits`

```json
{ "birth": { "date": "1990-05-15", "time": "08:30", "tz": "Asia/Ho_Chi_Minh", "lat": 21.0285, "lon": 105.8542 }, "whenDate": "2026-12-29" }
```

- `whenDate` tuỳ chọn (`YYYY-MM-DD`, lấy 12:00 theo múi giờ người sinh); bỏ trống → thời điểm hiện tại.
- Trả về: `when`, `sky` (12 thiên thể kèm `natalHouse`), `moonPhase`, `skyElements`, `retrogrades`, `transits` (sắp xếp theo orb tăng dần, mỗi cặp transit–natal chỉ giữ khía cạnh chặt nhất), `natal`.

## Ghi chú kỹ thuật

- `sweph.houses(...).data.points[2]` là **ARMC tính bằng độ**; `sweph.sidtime(jd)` là **giờ sao Greenwich** (nhân 15 để ra độ). Giao diện ghi rõ hai đơn vị này.
- Toạ độ trên bánh xe: Cung Mọc ở bên trái, `θ = 180° + (λ − λ_Asc)`, `x = cx + r·cosθ`, `y = cy − r·sinθ` (trục y màn hình hướng xuống).
- Khía cạnh: orb cơ bản theo `src/constants.js`; cộng thêm +2° cho Mặt Trời/Mặt Trăng (và +1° nếu cả hai là Mặt Trời/Mặt Trăng), +1° nếu có góc Asc/MC (khía cạnh chính); khía cạnh phụ +1° cho mỗi Mặt Trời/Mặt Trăng.
- Chỉ số nhà: khoảng 1-based, cung nhà i kéo dài từ `cusps[i]` đến `cusps[i+1]` theo chiều tăng kinh độ.
- Frontend không cần build (ES modules thuần); `public/js/package.json` (`{"type":"module"}`) chỉ để Node import trực tiếp các module dữ liệu trong test.
