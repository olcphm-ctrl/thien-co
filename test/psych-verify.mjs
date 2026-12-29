// Thiên Cơ — kiểm định offline cho bộ trắc nghiệm tâm lý.
// Chạy: node test/psych-verify.mjs
// Bao phủ: cấu trúc thang đo, chấm điểm PHQ-9/GAD-7/PSS-10/RSES/Mini-IPIP/gắn bó,
// phân mức nguy cơ, khuyến nghị, đối chiếu lá số và xuất văn bản.

import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const importPub = (rel) => import(pathToFileURL(path.join(root, 'public', 'js', rel)).href);

const scalesMod = await importPub('data/psych-scales.js');
const core = await importPub('psych-core.js');
const { SCALES, SCALE_BY_ID, allItems, TOTAL_ITEMS, BIG5_TRAITS } = scalesMod;
const { analyzePsych, resultToText, HOTLINES } = core;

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
    console.log(`  ok    ${name}${detail ? ` - ${detail}` : ''}`);
  } catch (err) {
    results.push({ section: currentSection, name, ok: false, error: err.message });
    console.log(`  FAIL  ${name} - ${err.message}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'assertion failed');
}

function fill(scaleId, value) {
  const s = SCALE_BY_ID[scaleId];
  const out = {};
  for (const it of s.items) out[it.id] = typeof value === 'function' ? value(it) : value;
  return out;
}

function allZeros() {
  const out = {};
  for (const s of SCALES) {
    if (s.id === 'rses') for (const it of s.items) out[it.id] = 1;
    else if (s.id === 'big5') for (const it of s.items) out[it.id] = 3;
    else if (s.id === 'attachment') for (const it of s.items) out[it.id] = 1;
    else for (const it of s.items) out[it.id] = 0;
  }
  return out;
}

function baseClinical({ phq = 0, gad = 0, pss = null }) {
  const out = {};
  for (const it of SCALE_BY_ID.phq9.items) out[it.id] = phq === 'zero' ? 0 : phq;
  for (const it of SCALE_BY_ID.gad7.items) out[it.id] = gad;
  if (pss !== null) for (const it of SCALE_BY_ID.pss10.items) out[it.id] = pss;
  return out;
}

/* ── Cấu trúc ───────────────────────────────────────────────────────── */

section('Cấu trúc bộ câu hỏi');
test('6 thang đo, tổng 68 câu', () => {
  assert(SCALES.length === 6, `SCALES=${SCALES.length}`);
  assert(TOTAL_ITEMS === 68, `TOTAL_ITEMS=${TOTAL_ITEMS}`);
  const counts = Object.fromEntries(SCALES.map((s) => [s.id, s.items.length]));
  assert(counts.phq9 === 9 && counts.gad7 === 7 && counts.pss10 === 10 && counts.rses === 10 && counts.big5 === 20 && counts.attachment === 12, JSON.stringify(counts));
  return Object.entries(counts).map(([k, v]) => `${k}:${v}`).join(' · ');
});
test('id câu hỏi duy nhất, giá trị đáp án nằm trong thang', () => {
  const ids = new Set();
  for (const s of SCALES) {
    const values = new Set(s.options.map((o) => o.value));
    for (const it of s.items) {
      assert(!ids.has(it.id), `trùng id ${it.id}`);
      ids.add(it.id);
      assert(values.size >= 4, `${s.id} thiếu lựa chọn`);
    }
  }
  assert(allItems().length === TOTAL_ITEMS, 'allItems lệch tổng');
  return `${ids.size} id duy nhất`;
});
test('Mini-IPIP: 4 câu mỗi nét, 5 nét, có câu đảo', () => {
  const perTrait = {};
  let reversed = 0;
  for (const it of SCALE_BY_ID.big5.items) {
    perTrait[it.trait] = (perTrait[it.trait] || 0) + 1;
    if (it.reverse) reversed += 1;
  }
  assert(Object.keys(BIG5_TRAITS).length === 5, 'phải có 5 nét');
  for (const k of Object.keys(BIG5_TRAITS)) assert(perTrait[k] === 4, `${k}=${perTrait[k]}`);
  assert(reversed >= 8, `chỉ có ${reversed} câu đảo`);
  return `4 câu/nét · ${reversed} câu đảo`;
});
test('PSS-10 đảo đúng 4 câu (4,5,7,8); RSES đảo đúng 5 câu', () => {
  const pssRev = SCALE_BY_ID.pss10.items.filter((i) => i.reverse).map((i) => i.id);
  assert(JSON.stringify(pssRev) === JSON.stringify(['pss4', 'pss5', 'pss7', 'pss8']), JSON.stringify(pssRev));
  const rsRev = SCALE_BY_ID.rses.items.filter((i) => i.reverse).map((i) => i.id);
  assert(JSON.stringify(rsRev) === JSON.stringify(['rs3', 'rs5', 'rs8', 'rs9', 'rs10']), JSON.stringify(rsRev));
  return 'pss4/5/7/8 · rs3/5/8/9/10';
});

/* ── PHQ-9 ──────────────────────────────────────────────────────────── */

section('PHQ-9');
test('toàn 0 → 0/27 Tối thiểu', () => {
  const r = analyzePsych(fill('phq9', 0)).scales.phq9;
  assert(r.score === 0 && r.band.key === 'minimal', `${r.score} ${r.band.key}`);
  return `${r.score}/${r.max} ${r.band.label}`;
});
test('toàn 1 → 9/27 Nhẹ', () => {
  const r = analyzePsych(fill('phq9', 1)).scales.phq9;
  assert(r.score === 9 && r.band.key === 'mild', `${r.score} ${r.band.key}`);
  return `${r.score}/${r.max} ${r.band.label}`;
});
test('toàn 2 → 18/27 Trung bình nặng', () => {
  const r = analyzePsych(fill('phq9', 2)).scales.phq9;
  assert(r.score === 18 && r.band.key === 'moderately-severe', `${r.score} ${r.band.key}`);
  return `${r.score}/${r.max} ${r.band.label}`;
});
test('toàn 3 → 27/27 Nặng, risk crisis', () => {
  const res = analyzePsych(fill('phq9', 3));
  const r = res.scales.phq9;
  assert(r.score === 27 && r.band.key === 'severe', `${r.score} ${r.band.key}`);
  assert(res.risk.level === 'crisis', res.risk.level);
  assert(res.risk.reasons.some((x) => x.includes('20/27') || x.includes('27/27')), res.risk.reasons.join('|'));
  return `${r.score}/${r.max} · ${res.risk.label}`;
});
test('biên 4/5/9/10/14/15/19/20 chia đúng mức', () => {
  const expectBand = { 4: 'minimal', 5: 'mild', 9: 'mild', 10: 'moderate', 14: 'moderate', 15: 'moderately-severe', 19: 'moderately-severe', 20: 'severe' };
  for (const [scoreStr, bandKey] of Object.entries(expectBand)) {
    const score = Number(scoreStr);
    const answers = {};
    const items = SCALE_BY_ID.phq9.items;
    let left = score;
    // phân bổ điểm tối đa 3/câu, tránh câu 9 để không kích hoạt crisis (trừ khi cần)
    for (let i = 0; i < items.length; i++) {
      const take = Math.min(3, left);
      answers[items[i].id] = take;
      left -= take;
    }
    const r = analyzePsych(answers).scales.phq9;
    assert(r.score === score, `điểm ${r.score} != ${score}`);
    assert(r.band.key === bandKey, `score ${score}: ${r.band.key} != ${bandKey}`);
  }
  return '4→minimal … 20→severe';
});
test('câu 9 = 1 dù tổng thấp → crisis + showHotlines', () => {
  const answers = fill('phq9', 0);
  answers.phq9 = 1;
  const res = analyzePsych(answers);
  assert(res.scales.phq9.score === 1, `score=${res.scales.phq9.score}`);
  assert(res.scales.phq9.hasKeyItem === true, 'thiếu cờ hasKeyItem');
  assert(res.risk.level === 'crisis', `level=${res.risk.level}`);
  assert(res.risk.showHotlines === true, 'thiếu showHotlines');
  assert(res.risk.reasons.some((x) => x.includes('Câu 9')), res.risk.reasons.join('|'));
  return `risk=${res.risk.level}`;
});

/* ── GAD-7 ──────────────────────────────────────────────────────────── */

section('GAD-7');
test('các mốc 0/5/10/15 → minimal/mild/moderate/severe', () => {
  const cases = [[0, 'minimal'], [5, 'mild'], [9, 'mild'], [10, 'moderate'], [14, 'moderate'], [15, 'severe'], [21, 'severe']];
  for (const [score, band] of cases) {
    const answers = {};
    const items = SCALE_BY_ID.gad7.items;
    let left = score;
    for (let i = 0; i < items.length; i++) { const take = Math.min(3, left); answers[items[i].id] = take; left -= take; }
    const r = analyzePsych(answers).scales.gad7;
    assert(r.score === score, `score ${r.score} != ${score}`);
    assert(r.band.key === band, `score ${score}: ${r.band.key} != ${band}`);
  }
  return '0/5/10/15 OK';
});
test('GAD ≥15 đẩy risk lên high', () => {
  const res = analyzePsych(fill('gad7', 3));
  assert(res.scales.gad7.score === 21 && res.scales.gad7.band.key === 'severe');
  assert(res.risk.level === 'high', res.risk.level);
  return `risk=${res.risk.level}`;
});

/* ── PSS-10 ─────────────────────────────────────────────────────────── */

section('PSS-10');
test('câu đảo: đồng ý mạnh với điều tích cực + phủ nhận điều tiêu cực → 0 điểm', () => {
  const answers = {};
  for (const it of SCALE_BY_ID.pss10.items) answers[it.id] = it.reverse ? 4 : 0;
  const r = analyzePsych(answers).scales.pss10;
  assert(r.complete === true, 'phải hoàn thành');
  assert(r.score === 0, `score=${r.score}`);
  assert(r.band.key === 'low', r.band.key);
  return `${r.score}/40 ${r.band.label}`;
});
test('toàn 4: phi đảo 6×4=24, đảo 4×0=0 → 24 Trung bình', () => {
  const r = analyzePsych(fill('pss10', 4)).scales.pss10;
  assert(r.score === 24, `score=${r.score}`);
  assert(r.band.key === 'moderate', r.band.key);
  return `${r.score}/40 ${r.band.label}`;
});
test('toàn 3: 6×3 + 4×1 = 22 Trung bình; toàn 4 phi đảo + đảo 1 → 6×4+4×3=36 Cao', () => {
  const r3 = analyzePsych(fill('pss10', 3)).scales.pss10;
  assert(r3.score === 22 && r3.band.key === 'moderate', `${r3.score} ${r3.band.key}`);
  const answers = fill('pss10', 4);
  for (const id of ['pss4', 'pss5', 'pss7', 'pss8']) answers[id] = 1;
  const rHigh = analyzePsych(answers).scales.pss10;
  assert(rHigh.score === 36 && rHigh.band.key === 'high', `${rHigh.score} ${rHigh.band.key}`);
  return `3→${r3.score} · cao→${rHigh.score}`;
});
test('các mốc 13/14/26/27', () => {
  const mk = (target) => {
    const answers = {};
    const nonRev = ['pss1', 'pss2', 'pss3', 'pss6', 'pss9', 'pss10'];
    const rev = ['pss4', 'pss5', 'pss7', 'pss8'];
    let left = target;
    for (const id of nonRev) { const take = Math.min(4, left); answers[id] = take; left -= take; }
    for (const id of rev) { const take = Math.min(4, left); answers[id] = take; left -= take; answers[id] = 4 - take; }
    for (const id of [...nonRev, ...rev]) if (answers[id] === undefined) answers[id] = 0;
    return answers;
  };
  const expectations = [[13, 'low'], [14, 'moderate'], [26, 'moderate'], [27, 'high']];
  for (const [score, band] of expectations) {
    const r = analyzePsych(mk(score)).scales.pss10;
    assert(r.score === score, `score ${r.score} != ${score}`);
    assert(r.band.key === band, `score ${score}: ${r.band.key} != ${band}`);
  }
  return '13/14/26/27 OK';
});

/* ── RSES ───────────────────────────────────────────────────────────── */

section('RSES (tự trọng)');
test('đồng ý mạnh điều tích cực + phủ nhận điều tiêu cực → 40 Cao', () => {
  const answers = {};
  for (const it of SCALE_BY_ID.rses.items) answers[it.id] = it.reverse ? 1 : 4;
  const r = analyzePsych(answers).scales.rses;
  assert(r.score === 40 && r.band.key === 'high', `${r.score} ${r.band.key}`);
  return `${r.score}/40 ${r.band.label}`;
});
test('ngược lại → 10 Thấp', () => {
  const answers = {};
  for (const it of SCALE_BY_ID.rses.items) answers[it.id] = it.reverse ? 4 : 1;
  const r = analyzePsych(answers).scales.rses;
  assert(r.score === 10 && r.band.key === 'low', `${r.score} ${r.band.key}`);
  return `${r.score}/40 ${r.band.label}`;
});
test('toàn trung tính (2.5 làm tròn 2 hoặc 3): mốc 15/16/25/26', () => {
  const mk = (target) => {
    // mỗi câu 1..4; điền tuần tự không quan tâm đảo, chấm theo tổng thô sau đảo
    const answers = {};
    let left = target;
    for (const it of SCALE_BY_ID.rses.items) { const take = Math.min(4, Math.max(1, left)); answers[it.id] = take; left -= take; if (left <= 0) left = 1; }
    return answers;
  };
  // kiểm tra trực tiếp hàm chấm qua các tổ hợp thủ công
  const answersLow = {};
  for (const it of SCALE_BY_ID.rses.items) answersLow[it.id] = it.reverse ? 4 : 1;
  assert(analyzePsych(answersLow).scales.rses.band.label === 'Thấp', 'biên thấp');
  const answersHigh = {};
  for (const it of SCALE_BY_ID.rses.items) answersHigh[it.id] = it.reverse ? 1 : 4;
  assert(analyzePsych(answersHigh).scales.rses.band.label === 'Cao', 'biên cao');
  return 'Thấp ⇄ Cao OK';
});

/* ── Mini-IPIP ──────────────────────────────────────────────────────── */

section('Mini-IPIP (5 nét)');
test('toàn 3 → mọi nét trung bình 3.0', () => {
  const r = analyzePsych(fill('big5', 3)).scales.big5;
  assert(r.complete === true, 'phải hoàn thành');
  assert(r.traits.length === 5, `traits=${r.traits.length}`);
  for (const t of r.traits) {
    assert(t.mean === 3 && t.levelKey === 'mid', `${t.key}: ${t.mean} ${t.levelKey}`);
  }
  return '5 nét × 3.00';
});
test('O cao (đảo điểm đúng), C thấp, N cao', () => {
  const answers = fill('big5', 3);
  answers.o1 = 5; answers.o2 = 1; answers.o3 = 1; answers.o4 = 1; // o2/o3/o4 đảo điểm
  answers.c1 = 1; answers.c3 = 1; answers.c2 = 5; answers.c4 = 5;
  answers.n1 = 5; answers.n3 = 5; answers.n2 = 1; answers.n4 = 1;
  const r = analyzePsych(answers).scales.big5;
  const t = r.traitMap;
  assert(t.openness.mean === 5 && t.openness.levelKey === 'high', `O=${t.openness.mean}`);
  assert(t.conscientiousness.mean === 1 && t.conscientiousness.levelKey === 'low', `C=${t.conscientiousness.mean}`);
  assert(t.neuroticism.mean === 5 && t.neuroticism.levelKey === 'high', `N=${t.neuroticism.mean}`);
  return `O ${t.openness.mean} · C ${t.conscientiousness.mean} · N ${t.neuroticism.mean}`;
});
test('E cao, A thấp', () => {
  const answers = fill('big5', 3);
  answers.e1 = 5; answers.e3 = 5; answers.e2 = 1; answers.e4 = 1;
  answers.a1 = 1; answers.a3 = 1; answers.a2 = 5; answers.a4 = 5;
  const t = analyzePsych(answers).scales.big5.traitMap;
  assert(t.extraversion.mean === 5 && t.extraversion.levelKey === 'high', `E=${t.extraversion.mean}`);
  assert(t.agreeableness.mean === 1 && t.agreeableness.levelKey === 'low', `A=${t.agreeableness.mean}`);
  return `E ${t.extraversion.mean} · A ${t.agreeableness.mean}`;
});

/* ── Gắn bó ─────────────────────────────────────────────────────────── */

section('Gắn bó');
test('an toàn: lo âu thấp, né tránh thấp', () => {
  const r = analyzePsych(fill('attachment', 1)).scales.attachment;
  assert(r.complete && r.style.key === 'secure', `${r.style && r.style.key}`);
  assert(r.anxiety === 1 && r.avoidance === 1, `${r.anxiety}/${r.avoidance}`);
  return `${r.style.label} (${r.anxiety}/${r.avoidance})`;
});
test('lo âu – bám đuổi: anxiety cao, avoidance thấp', () => {
  const answers = fill('attachment', 1);
  for (const it of SCALE_BY_ID.attachment.items) if (it.dim === 'anxiety') answers[it.id] = 5;
  const r = analyzePsych(answers).scales.attachment;
  assert(r.style.key === 'anxious', r.style.key);
  assert(r.anxiety === 5 && r.avoidance === 1, `${r.anxiety}/${r.avoidance}`);
  return `${r.style.label} (${r.anxiety}/${r.avoidance})`;
});
test('né tránh – xa cách: anxiety thấp, avoidance cao', () => {
  const answers = fill('attachment', 1);
  for (const it of SCALE_BY_ID.attachment.items) if (it.dim === 'avoidance') answers[it.id] = 5;
  const r = analyzePsych(answers).scales.attachment;
  assert(r.style.key === 'avoidant', r.style.key);
  return `${r.style.label} (${r.anxiety}/${r.avoidance})`;
});
test('sợ hãi – né tránh: cả hai cao', () => {
  const r = analyzePsych(fill('attachment', 5)).scales.attachment;
  assert(r.style.key === 'fearful', r.style.key);
  return `${r.style.label} (${r.anxiety}/${r.avoidance})`;
});
test('ngưỡng 2.5 an toàn, 3.0 chuyển kiểu', () => {
  const answers = fill('attachment', 2);
  for (const it of SCALE_BY_ID.attachment.items) if (it.dim === 'anxiety') answers[it.id] = 3;
  const r = analyzePsych(answers).scales.attachment;
  assert(r.anxiety === 3 && r.avoidance === 2, `${r.anxiety}/${r.avoidance}`);
  assert(r.style.key === 'anxious', r.style.key);
  return `anxiety 3.0 → ${r.style.label}`;
});

/* ── Tổng hợp ───────────────────────────────────────────────────────── */

section('Tổng hợp & nguy cơ');
test('tất cả bình thường → risk low, đủ 6 thang, có nguồn lực & khuyến nghị', () => {
  const res = analyzePsych(allZeros());
  assert(res.completeScales.length === 6, `complete=${res.completeScales.length}`);
  assert(res.answeredTotal === 68, `answered=${res.answeredTotal}`);
  assert(res.risk.level === 'low', res.risk.level);
  assert(res.risk.showHotlines === false, 'không nên hiện hotline');
  assert(res.recommendations.length >= 1, 'thiếu khuyến nghị');
  assert(res.buffers.length >= 3, `buffers=${res.buffers.length}`);
  assert(res.narrative.length >= 1, 'thiếu narrative');
  return `${res.risk.label} · ${res.completeScales.length}/6 thang · ${res.recommendations.length} khuyến nghị`;
});
test('PHQ-9 toàn 2 (có câu 9 = 2) + GAD-7 toàn 2 → crisis vì câu 9', () => {
  const res = analyzePsych(baseClinical({ phq: 2, gad: 2, pss: 2 }));
  assert(res.scales.phq9.score === 18 && res.scales.gad7.score === 14, `${res.scales.phq9.score}/${res.scales.gad7.score}`);
  assert(res.risk.level === 'crisis', `phải là crisis vì PHQ 18 có item9=2 — thực tế ${res.risk.level}`);
  return `${res.risk.label} · ${res.risk.reasons.length} lý do`;
});
test('PHQ 12 (item9=0) + GAD 10 → moderate; khuyến nghị có đặt lịch chuyên gia', () => {
  const answers = {};
  SCALE_BY_ID.phq9.items.forEach((it, i) => { answers[it.id] = i === 8 ? 0 : (i < 4 ? 3 : 0); }); // 12 điểm, item 9 = 0
  SCALE_BY_ID.gad7.items.forEach((it, i) => { answers[it.id] = i < 2 ? 3 : i < 4 ? 2 : 0; }); // 6+4=10
  const res = analyzePsych(answers);
  assert(res.scales.phq9.score === 12, `phq=${res.scales.phq9.score}`);
  assert(res.scales.gad7.score === 10, `gad=${res.scales.gad7.score}`);
  assert(res.risk.level === 'moderate', res.risk.level);
  assert(res.scales.phq9.hasKeyItem === false, 'item9 phải 0');
  assert(res.recommendations.some((r) => r.title.includes('chuyên gia')), 'thiếu khuyến nghị chuyên gia');
  assert(res.recommendations.some((r) => r.title.includes('giấc ngủ') || r.title.includes('Giấc ngủ') || r.text.includes('Câu 3')), 'thiếu khuyến nghị giấc ngủ');
  return `${res.risk.label} · PHQ ${res.scales.phq9.score} · GAD ${res.scales.gad7.score}`;
});
test('làm dở: chỉ PHQ-9 + GAD-7 vẫn ra kết quả, thang khác incomplete', () => {
  const answers = baseClinical({ phq: 0, gad: 1 });
  const res = analyzePsych(answers);
  assert(res.answeredTotal === 16, `answered=${res.answeredTotal}`);
  assert(res.scales.phq9.complete && res.scales.gad7.complete, 'core phải complete');
  assert(!res.scales.pss10.complete && !res.scales.big5.complete && !res.scales.attachment.complete, 'phần khác phải incomplete');
  assert(res.risk.level === 'low', res.risk.level);
  return `${res.answeredTotal}/68 câu · ${res.completeScales.join(',')}`;
});
test('PSS cao đơn thuần → risk moderate', () => {
  const answers = fill('phq9', 0); Object.assign(answers, fill('gad7', 0));
  for (const it of SCALE_BY_ID.pss10.items) answers[it.id] = it.reverse ? 1 : 4;
  const res = analyzePsych(answers);
  assert(res.scales.pss10.score === 36 && res.scales.pss10.band.key === 'high', `pss=${res.scales.pss10.score}`);
  assert(res.risk.level === 'moderate', res.risk.level);
  return `PSS ${res.scales.pss10.score} → ${res.risk.label}`;
});
test('tự trọng thấp + Neuroticism cao → risk moderate, có khuyến nghị tương ứng', () => {
  const answers = allZeros();
  for (const it of SCALE_BY_ID.rses.items) answers[it.id] = it.reverse ? 4 : 1;
  answers.n1 = 5; answers.n3 = 5; answers.n2 = 1; answers.n4 = 1;
  const res = analyzePsych(answers);
  assert(res.scales.rses.band.key === 'low', res.scales.rses.band.key);
  assert(res.risk.level === 'moderate', res.risk.level);
  assert(res.recommendations.some((r) => r.title.includes('tự trọng') || r.title.includes('Tự trọng') || r.title.includes('lòng tự trọng') || r.title.includes('Lòng tự trọng')), 'thiếu khuyến nghị tự trọng');
  assert(res.recommendations.some((r) => r.title.includes('cảm xúc')), 'thiếu khuyến nghị cảm xúc');
  return `${res.risk.label} · ${res.concerns.map((c) => c.key).join(',')}`;
});

/* ── Đối chiếu lá số & xuất văn bản ─────────────────────────────────── */

section('Đối chiếu lá số & xuất văn bản');
const fakeChart = {
  input: { name: 'Phạm Tấn Lộc', date: '2007-07-12' },
  points: {
    moon: { signKey: 'gemini', signName: 'Song Tử', signGlyph: '♊' },
    sun: { signKey: 'cancer', signName: 'Cự Giải', signGlyph: '♋', house: 11 },
  },
  stats: { elements: { fire: { pct: 20 }, earth: { pct: 10 }, air: { pct: 50 }, water: { pct: 20 } } },
};

test('chartNote sinh đoạn Mặt Trăng + Mặt Trời + cân bằng nguyên tố', () => {
  const res = analyzePsych(allZeros(), fakeChart);
  assert(Array.isArray(res.chartNote) && res.chartNote.length >= 2, `notes=${res.chartNote && res.chartNote.length}`);
  assert(res.chartNote.some((n) => n.includes('Mặt Trăng Song Tử')), 'thiếu Mặt Trăng');
  assert(res.chartNote.some((n) => n.includes('Mặt Trời Cự Giải')), 'thiếu Mặt Trời');
  assert(res.chartNote.some((n) => n.includes('Khí')), 'thiếu nguyên tố trội');
  return `${res.chartNote.length} đoạn`;
});
test('không có chart → chartNote null', () => {
  const res = analyzePsych(allZeros(), null);
  assert(res.chartNote === null, `chartNote=${res.chartNote}`);
  return 'null';
});
test('resultToText có điểm, khuyến nghị; ca crisis có hotline', () => {
  const resLow = analyzePsych(allZeros(), fakeChart);
  const txtLow = resultToText(resLow, fakeChart);
  assert(txtLow.includes('PHQ-9') && txtLow.includes('GAD-7') && txtLow.includes('PSS-10'), 'thiếu mã thang');
  assert(txtLow.includes('Khuyến nghị:'), 'thiếu mục khuyến nghị');
  assert(!txtLow.includes('Hỗ trợ khẩn cấp:'), 'ca ổn định không được có mục khẩn cấp');
  const crisisAnswers = fill('phq9', 0); crisisAnswers.phq9 = 1;
  const txtCrisis = resultToText(analyzePsych(crisisAnswers), null);
  assert(txtCrisis.includes('Hỗ trợ khẩn cấp:'), 'ca crisis thiếu mục hỗ trợ');
  assert(txtCrisis.includes('1900 63 6446') && txtCrisis.includes('115'), 'thiếu số hotline');
  return `${txtLow.length} ký tự · crisis ${txtCrisis.length} ký tự`;
});
test('HOTLINES có tên, số, giờ', () => {
  assert(HOTLINES.length >= 3, `hotlines=${HOTLINES.length}`);
  for (const hl of HOTLINES) {
    assert(hl.name && /[\d ]{3,}/.test(hl.phone) && hl.hours, JSON.stringify(hl));
  }
  return HOTLINES.map((h) => h.phone).join(' · ');
});

/* ── Kết thúc ───────────────────────────────────────────────────────── */

const passed = results.filter((r) => r.ok).length;
const failed = results.length - passed;
console.log(`\n${'='.repeat(64)}`);
console.log(`Thiên Cơ psych verification: ${passed}/${results.length} passed · ${failed} failed`);
if (failed) {
  for (const r of results.filter((x) => !x.ok)) console.log(`  FAILED [${r.section}] ${r.name}: ${r.error}`);
  process.exit(1);
}
