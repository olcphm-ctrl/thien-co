// Thiên Cơ — giao diện đánh giá tâm lý: phiếu tự đánh giá 68 câu + hồ sơ kết quả.
// Thuần ES module, không framework; dữ liệu lưu trong localStorage của trình duyệt.

import { h, clear } from './ui.js';
import { SCALES, TOTAL_ITEMS } from './data/psych-scales.js';
import { analyzePsych, resultToText, HOTLINES } from './psych-core.js';

const LS_KEY = 'thienco.psych.v1';
const MAX_HISTORY = 8;

/* ── Lưu trữ ────────────────────────────────────────────────────────── */

function readStore() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    const obj = raw ? JSON.parse(raw) : null;
    return obj && typeof obj === 'object' ? obj : {};
  } catch { return {}; }
}

function writeStore(store) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(store)); } catch { /* trình duyệt chặn lưu trữ — bỏ qua */ }
}

function sigOf(chart) {
  if (!chart || !chart.input) return 'local';
  return `${chart.input.name}|${chart.input.date}|${chart.input.time}`;
}

function readEntries(chart) {
  const store = readStore();
  const bucket = store[sigOf(chart)];
  return bucket && Array.isArray(bucket.entries) ? bucket.entries : [];
}

function saveEntry(chart, answers, result) {
  const store = readStore();
  const sig = sigOf(chart);
  const bucket = store[sig] && Array.isArray(store[sig].entries) ? store[sig] : { name: chart && chart.input ? chart.input.name : 'Bạn', entries: [] };
  const sc = result.scales;
  const entry = {
    at: new Date().toISOString(),
    answers: { ...answers },
    summary: {
      phq9: sc.phq9.complete ? sc.phq9.score : null,
      gad7: sc.gad7.complete ? sc.gad7.score : null,
      pss10: sc.pss10.complete ? sc.pss10.score : null,
      rses: sc.rses.complete ? sc.rses.score : null,
      risk: result.risk.level,
      riskLabel: result.risk.label,
    },
  };
  bucket.entries.unshift(entry);
  bucket.entries = bucket.entries.slice(0, MAX_HISTORY);
  bucket.name = chart && chart.input ? chart.input.name : 'Bạn';
  store[sig] = bucket;
  writeStore(store);
}

function clearHistory(chart) {
  const store = readStore();
  delete store[sigOf(chart)];
  writeStore(store);
}

/* ── Định dạng ──────────────────────────────────────────────────────── */

function fmtDate(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch { return iso; }
}

/* ── Phiếu câu hỏi ──────────────────────────────────────────────────── */

function buildForm(chart, onDone) {
  const answers = {};
  const totalItems = TOTAL_ITEMS;

  const progressText = h('span', { class: 'psy-progress-text' }, `0/${totalItems} câu đã trả lời`);
  const progressFill = h('div', { class: 'psy-progress-fill', style: { width: '0%' } });
  const errorBox = h('div', { class: 'psy-error', role: 'alert' });

  function updateProgress() {
    const n = Object.keys(answers).length;
    progressText.textContent = `${n}/${totalItems} câu đã trả lời`;
    progressFill.style.width = `${Math.round((n / totalItems) * 100)}%`;
  }

  function itemRow(item, idx) {
    const options = item.options;
    return h('div', { class: 'psy-item' },
      h('div', { class: 'psy-q' },
        h('span', { class: 'psy-num' }, String(idx + 1)),
        h('span', { class: 'psy-q-text' }, item.text)
      ),
      h('div', { class: 'psy-opts', role: 'radiogroup', 'aria-label': item.text },
        options.map((opt) => h('label', { class: 'psy-opt' },
          h('input', { type: 'radio', name: item.id, value: String(opt.value) }),
          h('span', {}, opt.label)
        ))
      )
    );
  }

  function scaleCard(scale) {
    let n = 0;
    const items = scale.items.map((it) => itemRow({ ...it, options: scale.options }, n++));
    return h('section', { class: 'card psy-scale', id: `psy-scale-${scale.id}` },
      h('div', { class: 'psy-scale-head' },
        h('div', {},
          h('div', { class: 'psy-scale-top' },
            h('span', { class: 'psy-code' }, scale.code),
            h('span', { class: `badge${scale.core ? ' badge-gold' : ''}` }, scale.core ? 'Bộ lõi' : 'Mở rộng')
          ),
          h('h4', { class: 'psy-scale-title' }, scale.title),
          h('p', { class: 'tiny muted' }, `${scale.instrument} · ${scale.period}`)
        ),
        h('p', { class: 'psy-scale-intro' }, scale.intro)
      ),
      h('div', { class: 'psy-items' }, items)
    );
  }

  function collect() {
    if (!document.body.contains(form)) return;
    // Đọc trực tiếp từ DOM để chắc chắn không lệch state
    for (const el of form.querySelectorAll('input[type=radio]:checked')) {
      answers[el.name] = Number(el.value);
    }
    updateProgress();
  }

  const form = h('form', { class: 'psy-form', novalidate: true, onSubmit: (e) => { e.preventDefault(); submit(); } },
    h('div', { class: 'card psy-intro-card' },
      h('div', { class: 'psy-intro-top' },
        h('div', {},
          h('div', { class: 'eyebrow' }, 'TRẮC NGHIỆM TÂM LÝ'),
          h('h3', { class: 'psy-intro-title' }, `Phiếu sàng lọc tâm lý — ${totalItems} câu, khoảng 8–10 phút`),
          h('p', { class: 'muted small' }, 'Trả lời theo cảm giác thật của bạn trong khoảng thời gian được ghi ở mỗi phần. Không có câu trả lời đúng/sai — câu trả lời trung thực cho bức tranh rõ nhất. Kết quả được lưu trong trình duyệt này, không gửi đi đâu.')
        )
      ),
      h('div', { class: 'psy-progress', 'aria-live': 'polite' },
        progressText,
        h('div', { class: 'psy-progress-track' }, progressFill)
      ),
      h('div', { class: 'psy-intro-meta' },
        h('span', { class: 'chip' }, 'PHQ-9 · trầm cảm'),
        h('span', { class: 'chip' }, 'GAD-7 · lo âu'),
        h('span', { class: 'chip' }, 'PSS-10 · căng thẳng'),
        h('span', { class: 'chip' }, 'Mini-IPIP · 5 nét tính cách'),
        h('span', { class: 'chip' }, 'RSES · tự trọng'),
        h('span', { class: 'chip' }, 'Gắn bó · 12 câu tham khảo')
      )
    ),
    ...SCALES.map(scaleCard),
    errorBox,
    h('div', { class: 'psy-submit-row' },
      h('button', { type: 'submit', class: 'btn btn-primary btn-lg', id: 'psy-submit' }, 'Phân tích kết quả ✦'),
      h('p', { class: 'tiny muted' }, 'Bắt buộc hoàn thành PHQ-9 và GAD-7 (bộ lõi). Các phần còn lại có thể bỏ trống nếu muốn làm nhanh — kết quả sẽ ghi rõ phần nào chưa làm.')
    )
  );

  form.addEventListener('change', (e) => {
    if (e.target && e.target.type === 'radio') collect();
  });

  function submit() {
    collect();
    const missing = [];
    for (const id of ['phq9', 'gad7']) {
      const sc = SCALES.find((s) => s.id === id);
      const left = sc.items.filter((it) => answers[it.id] === undefined).length;
      if (left > 0) missing.push(`${sc.code} còn ${left} câu`);
    }
    if (missing.length) {
      errorBox.textContent = `Cần trả lời đủ bộ lõi trước khi phân tích: ${missing.join(', ')}.`;
      const firstUnanswered = form.querySelector('.psy-scale .psy-item');
      if (firstUnanswered) firstUnanswered.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    errorBox.textContent = '';
    const result = analyzePsych(answers, chart);
    saveEntry(chart, answers, result);
    onDone();
  }

  return form;
}

/* ── Kết quả ────────────────────────────────────────────────────────── */

function toneClass(tone) { return `tone-${tone || 'ok'}`; }

function bandBadge(band, customLabel) {
  return h('span', { class: `psy-band ${toneClass(band.tone)}` }, customLabel || band.label);
}

function hotlineList() {
  return h('div', { class: 'psy-hotlines' },
    HOTLINES.map((hl) => h('a', { class: 'psy-hotline', href: `tel:${hl.phone.replace(/\s+/g, '')}` },
      h('span', { class: 'hl-name' }, hl.name),
      h('strong', { class: 'hl-phone' }, hl.phone),
      h('span', { class: 'hl-hours tiny muted' }, hl.hours)
    ))
  );
}

function riskBanner(result) {
  const r = result.risk;
  if (r.level === 'low' || !r.reasons.length) return null;
  const cls = r.level === 'crisis' ? 'psy-crisis' : r.level === 'high' ? 'psy-alert' : 'psy-watch';
  const title = r.level === 'crisis'
    ? 'Cần hỗ trợ ngay — đừng ở một mình lúc này'
    : r.level === 'high'
      ? 'Nên gặp chuyên gia tâm lý / bác sĩ sớm'
      : 'Tín hiệu cần chú ý';
  return h('section', { class: `card ${cls}` },
    h('div', { class: 'psy-banner-head' },
      h('span', { class: 'psy-banner-icon', 'aria-hidden': 'true' }, r.level === 'crisis' ? '⚠' : 'ℹ'),
      h('div', {},
        h('h3', { class: 'psy-banner-title' }, title),
        h('p', { class: 'psy-banner-sub' }, r.level === 'crisis'
          ? 'Nếu bạn đang có ý nghĩ tự làm hại bản thân, hãy gọi một trong các số dưới đây hoặc nhờ người thân ở bên ngay.'
          : r.level === 'high'
            ? 'Kết quả sàng lọc ở mức cao. Hãy đặt lịch với chuyên gia tâm lý hoặc bác sĩ trong 1–2 tuần tới.'
            : 'Có dấu hiệu ở ngưỡng trung bình — nên theo dõi trong 2 tuần và tìm hỗ trợ chuyên môn nếu không cải thiện.')
      )
    ),
    r.reasons.length ? h('ul', { class: 'psy-reasons' }, r.reasons.map((x) => h('li', {}, x))) : null,
    (r.level === 'crisis' || r.level === 'high') ? hotlineList() : null,
    r.level === 'crisis' ? h('p', { class: 'tiny muted psy-crisis-note' },
      'Nếu đang có nguy cơ ngay lúc này: gọi 115 hoặc đến khoa cấp cứu bệnh viện gần nhất; nhờ một người thân/đồng nghiệp ở bên bạn cho đến khi được hỗ trợ. Hãy cất/hạn chế tiếp cận những thứ có thể gây hại cho bản thân.') : null
  );
}

function clinicalCard(s) {
  const tone = s.band.tone;
  return h('article', { class: `card psy-score-card ${toneClass(tone)}` },
    h('div', { class: 'psy-score-head' },
      h('div', {},
        h('div', { class: 'psy-score-code' }, s.code),
        h('h4', { class: 'psy-score-title' }, s.title)
      ),
      bandBadge(s.band)
    ),
    h('div', { class: 'psy-score-line' },
      h('span', { class: 'psy-score-num' }, String(s.score)),
      h('span', { class: 'psy-score-max' }, `/${s.max}`)
    ),
    h('div', { class: 'psy-meter', role: 'img', 'aria-label': `Điểm ${s.score} trên ${s.max}` },
      h('div', { class: `psy-meter-fill ${toneClass(tone)}`, style: { width: `${Math.max(2, s.percent)}%` } })
    ),
    h('p', { class: 'psy-score-text' }, s.band.text),
    h('p', { class: 'tiny muted psy-score-src' }, s.instrument),
    s.hasKeyItem ? h('p', { class: 'psy-keyitem-note' }, '⚠ Bạn có đánh dấu câu 9 (ý nghĩ tự làm hại) — xem khung cảnh báo phía trên.') : null
  );
}

function clinicalSection(scales) {
  const cards = [];
  for (const id of ['phq9', 'gad7', 'pss10', 'rses']) {
    const s = scales[id];
    if (s && s.complete) cards.push(clinicalCard(s));
  }
  if (!cards.length) return null;
  return h('section', { class: 'psy-block' },
    h('div', { class: 'section-head' },
      h('h3', {}, 'Kết quả các thang sàng lọc'),
      h('p', { class: 'muted small' }, 'Điểm càng cao thì mức độ càng nặng (riêng RSES: điểm cao là tích cực). Ngưỡng phân mức theo tài liệu gốc của từng thang.')
    ),
    h('div', { class: 'psy-score-grid' }, cards)
  );
}

function big5Section(big5) {
  if (!big5.complete) return null;
  return h('section', { class: 'psy-block' },
    h('div', { class: 'section-head' },
      h('h3', {}, 'Năm nét tính cách lớn — Mini-IPIP'),
      h('p', { class: 'muted small' }, 'Thang 1–5 cho mỗi nét (4 câu/nét, đã tính câu đảo điểm). Không có nét nào tốt/xấu tuyệt đối — điều quan trọng là biết mình nghiêng về đâu để dùng đúng chỗ.')
    ),
    h('div', { class: 'card psy-big5-card' },
      big5.traits.map((t) => h('div', { class: `psy-trait ${t.levelKey === 'high' ? 'is-high' : t.levelKey === 'low' ? 'is-low' : ''}` },
        h('div', { class: 'psy-trait-head' },
          h('div', { class: 'psy-trait-name' },
            h('span', { class: 'glyph', style: { color: t.color } }, t.glyph),
            h('strong', {}, t.name), h('span', { class: 'muted tiny' }, ` · ${t.short}`)
          ),
          h('div', { class: 'psy-trait-score' },
            h('span', { class: 'psy-trait-mean' }, Number(t.mean).toFixed(2)),
            h('span', { class: 'muted tiny' }, '/5'),
            h('span', { class: `badge tone-${t.levelKey === 'high' ? 'accent' : t.levelKey === 'low' ? 'soft' : 'mid'}` }, t.levelLabel)
          )
        ),
        h('div', { class: 'psy-meter' },
          h('div', { class: 'psy-meter-fill', style: { width: `${Math.max(4, t.percent)}%`, background: t.color } })
        ),
        h('p', { class: 'psy-trait-desc tiny muted' }, t.desc),
        h('p', { class: 'psy-trait-text' }, t.text)
      ))
    )
  );
}

function attachmentSection(att) {
  if (!att.complete || !att.style) return null;
  const dimBar = (label, value, pct) => h('div', { class: 'psy-dim' },
    h('div', { class: 'psy-dim-head' }, h('span', {}, label), h('strong', {}, `${value}/5`)),
    h('div', { class: 'psy-meter' },
      h('div', { class: 'psy-meter-fill', style: { width: `${Math.max(4, pct)}%` } })
    )
  );
  return h('section', { class: 'psy-block' },
    h('div', { class: 'section-head' },
      h('h3', {}, 'Kiểu gắn bó trong quan hệ'),
      h('p', { class: 'muted small' }, 'Bản tham khảo 12 câu theo mô hình hai chiều lo âu – né tránh (dựa trên ECR). Ngưỡng tham khảo: trung bình ≥ 3/5 tính là cao.')
    ),
    h('div', { class: 'card psy-att-card' },
      h('div', { class: 'psy-att-head' },
        h('div', {},
          h('div', { class: 'eyebrow' }, 'KIỂU GẮN BÓ'),
          h('h4', { class: 'psy-att-style' }, att.style.label)
        ),
        h('span', { class: `psy-band ${toneClass(att.style.tone === 'ok' ? 'ok' : att.style.tone === 'warn' ? 'danger' : 'watch')}` }, att.style.label)
      ),
      h('div', { class: 'psy-dims' },
        dimBar('Lo âu bị bỏ rơi', att.anxiety.toFixed(2), att.anxietyPct),
        dimBar('Né tránh gần gũi', att.avoidance.toFixed(2), att.avoidancePct)
      ),
      h('p', { class: 'psy-att-text' }, att.style.text)
    )
  );
}

function listCard(title, items, cls, emptyText) {
  return h('div', { class: `card psy-list-card ${cls}` },
    h('h4', {}, title),
    items.length
      ? h('ul', {}, items.map((x) => h('li', {}, x)))
      : h('p', { class: 'muted small' }, emptyText)
  );
}

function historyBlock(entries, chart, rerender) {
  if (entries.length <= 1) return null;
  return h('details', { class: 'card psy-history' },
    h('summary', {}, `Lịch sử làm bài (${entries.length})`),
    h('div', { class: 'psy-history-list' },
      entries.map((e) => {
        const sm = e.summary || {};
        const chips = [];
        if (sm.phq9 !== null && sm.phq9 !== undefined) chips.push(`PHQ-9 ${sm.phq9}`);
        if (sm.gad7 !== null && sm.gad7 !== undefined) chips.push(`GAD-7 ${sm.gad7}`);
        if (sm.pss10 !== null && sm.pss10 !== undefined) chips.push(`PSS-10 ${sm.pss10}`);
        return h('div', { class: 'psy-history-row' },
          h('span', { class: 'tiny muted' }, fmtDate(e.at)),
          h('span', { class: 'chip' }, sm.riskLabel || '—'),
          h('span', { class: 'tiny' }, chips.join(' · '))
        );
      })
    ),
    h('div', { class: 'btn-row' },
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => {
        if (window.confirm('Xoá toàn bộ lịch sử làm bài tâm lý của hồ sơ này?')) { clearHistory(chart); rerender(); }
      } }, 'Xoá lịch sử')
    )
  );
}

function buildReport(chart, entry, entries, { onRedo }) {
  const result = analyzePsych(entry.answers, chart);
  const sc = result.scales;
  const name = chart && chart.input ? chart.input.name : 'Bạn';

  const copyBtn = h('button', { type: 'button', class: 'btn btn-ghost btn-sm' }, 'Sao chép kết quả');
  copyBtn.addEventListener('click', async () => {
    const text = resultToText(result, chart);
    try {
      await navigator.clipboard.writeText(text);
      copyBtn.textContent = 'Đã sao chép ✓';
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); copyBtn.textContent = 'Đã sao chép ✓'; } catch { copyBtn.textContent = 'Không sao chép được'; }
      ta.remove();
    }
    setTimeout(() => { copyBtn.textContent = 'Sao chép kết quả'; }, 2400);
  });

  const incomplete = [];
  for (const s of SCALES) {
    const r = sc[s.id];
    if (r && !r.complete) incomplete.push(`${s.code} (${r.answered}/${s.items.length} câu)`);
  }

  const wrap = h('div', { class: 'psy-report' },
    // Hero
    h('section', { class: 'card psy-hero' },
      h('div', { class: 'psy-hero-top' },
        h('div', {},
          h('div', { class: 'eyebrow' }, 'HỒ SƠ TÂM LÝ'),
          h('h3', { class: 'psy-hero-name' }, name),
          h('p', { class: 'muted small' }, `Phân tích lúc ${fmtDate(entry.at)} · đã trả lời ${result.answeredTotal}/${TOTAL_ITEMS} câu · ${result.completeScales.length}/${SCALES.length} thang hoàn chỉnh`)
        ),
        h('span', { class: `psy-risk-badge ${toneClass(result.risk.tone)}` }, result.risk.label)
      ),
      h('p', { class: 'psy-hero-headline' }, result.risk.headline),
      h('div', { class: 'chip-row' },
        sc.phq9.complete ? h('span', { class: 'chip' }, `PHQ-9 ${sc.phq9.score}/27 · ${sc.phq9.band.label}`) : null,
        sc.gad7.complete ? h('span', { class: 'chip' }, `GAD-7 ${sc.gad7.score}/21 · ${sc.gad7.band.label}`) : null,
        sc.pss10.complete ? h('span', { class: 'chip' }, `PSS-10 ${sc.pss10.score}/40 · ${sc.pss10.band.label}`) : null,
        sc.rses.complete ? h('span', { class: 'chip' }, `RSES ${sc.rses.score}/40 · ${sc.rses.band.label}`) : null,
        sc.attachment.complete && sc.attachment.style ? h('span', { class: 'chip' }, sc.attachment.style.label) : null
      ),
      h('div', { class: 'btn-row psy-report-actions' },
        h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: onRedo }, 'Làm lại từ đầu'),
        copyBtn,
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => window.print() }, 'In / Lưu PDF')
      )
    ),

    riskBanner(result),

    clinicalSection(sc),
    big5Section(sc.big5),
    attachmentSection(sc.attachment),

    // Tổng hợp
    h('section', { class: 'psy-block' },
      h('div', { class: 'section-head' },
        h('h3', {}, 'Bức tranh tổng hợp'),
        h('p', { class: 'muted small' }, 'Đọc kết quả theo thứ tự: mức nguy cơ → điểm từng thang → chân dung tính cách → khuyến nghị hành động.')
      ),
      h('div', { class: 'card psy-synthesis' },
        result.narrative.map((p) => h('p', {}, p)),
        result.personalityNarrative.length ? h('div', { class: 'psy-subhead' }, 'Chân dung tính cách & quan hệ') : null,
        result.personalityNarrative.map((p) => h('p', {}, p))
      ),
      h('div', { class: 'grid-2 align-start psy-two' },
        listCard(`Điểm cần lưu ý (${result.concerns.length})`, result.concerns.map((c) => c.text), 'tension', 'Không có điểm đáng lo trên các thang đã làm.'),
        listCard(`Nguồn lực bảo vệ (${result.buffers.length})`, result.buffers, 'good', 'Chưa có nguồn lực nổi bật nào được ghi nhận — hãy nuôi những điều nhỏ làm bạn thấy ổn hơn.')
      )
    ),

    // Khuyến nghị
    h('section', { class: 'psy-block' },
      h('div', { class: 'section-head' },
        h('h3', {}, 'Khuyến nghị cụ thể'),
        h('p', { class: 'muted small' }, 'Mỗi khuyến nghị gắn với điểm số phía trên — làm được 1–2 việc đều đặn có giá trị hơn thử hết một lần.')
      ),
      h('div', { class: 'card psy-recs' },
        h('ol', {}, result.recommendations.map((r) => h('li', {},
          h('strong', { class: 'psy-rec-title' }, r.title),
          h('p', {}, r.text)
        )))
      )
    ),

    // Đối chiếu lá số
    result.chartNote && result.chartNote.length ? h('section', { class: 'psy-block' },
      h('div', { class: 'section-head' },
        h('h3', {}, 'Đối chiếu với lá số chiêm tinh'),
        h('p', { class: 'muted small' }, 'Phần biểu tượng — chỉ để soi chiếu thêm, không dùng làm căn cứ chẩn đoán.')
      ),
      h('div', { class: 'card psy-chart-note' },
        result.chartNote.map((p) => h('p', {}, p))
      )
    ) : null,

    incomplete.length ? h('p', { class: 'tiny muted psy-incomplete' }, `Chưa hoàn thành: ${incomplete.join(', ')}. Làm lại đầy đủ nếu muốn bức tranh trọn vẹn hơn.`) : null,

    historyBlock(entries, chart, () => onRedo(true)),

    h('div', { class: 'card note-card psy-disclaimer' },
      h('p', {}, 'Kết quả từ các thang tự đánh giá đã công bố (PHQ-9, GAD-7, PSS-10, Mini-IPIP, RSES; thang gắn bó là bản tham khảo 12 câu). Đây là công cụ sàng lọc giúp bạn nhận diện dấu hiệu và định hướng hành động — không thay thế chẩn đoán của bác sĩ tâm thần hoặc chuyên gia tâm lý. Nếu điểm cao, kéo dài trên 2 tuần hoặc ảnh hưởng học tập/công việc/quan hệ, hãy đặt lịch thăm khám chuyên khoa.')
    )
  );

  return wrap;
}

/* ── Điểm vào ───────────────────────────────────────────────────────── */

export function renderPsychAssessment(container, chart) {
  clear(container);
  const entries = readEntries(chart);

  function render() {
    clear(container);
    const current = readEntries(chart);
    if (current.length) {
      // Hiển thị kết quả mới nhất
      container.appendChild(buildReport(chart, current[0], current, {
        onRedo: (hard) => {
          if (hard) clearHistory(chart);
          renderForm();
        },
      }));
    } else {
      renderForm();
    }
  }

  function renderForm() {
    clear(container);
    const formEl = buildForm(chart, () => render());
    container.appendChild(formEl);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  render();
}
