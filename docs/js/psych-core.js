// Thiên Cơ — lõi tính điểm trắc nghiệm tâm lý (thuần, không phụ thuộc DOM).
// Nhận object câu trả lời {itemId: value}; trả kết quả từng thang, cờ nguy cơ, tổng hợp và khuyến nghị.

import {
  SCALES, SCALE_BY_ID, BIG5_ITEMS, BIG5_TRAITS, ATTACHMENT_ITEMS, ATTACHMENT_STYLES,
} from './data/psych-scales.js';
import { SIGN_BY_KEY } from './data/signs.js';

export const HOTLINES = [
  { name: 'Hội Tâm lý trị liệu Việt Nam', phone: '1900 63 6446', hours: '8:00–23:00 hằng ngày' },
  { name: 'Đường dây nóng Ngày Mai (hỗ trợ trầm cảm)', phone: '096 306 1414', hours: 'Thứ 4 – Chủ nhật, 13:00–20:30' },
  { name: 'Tổng đài quốc gia bảo vệ trẻ em', phone: '111', hours: '24/7' },
  { name: 'Cấp cứu y tế', phone: '115', hours: '24/7' },
];

const RISK_LEVELS = {
  low: { key: 'low', label: 'Ổn định', tone: 'ok' },
  moderate: { key: 'moderate', label: 'Cần chú ý', tone: 'watch' },
  high: { key: 'high', label: 'Nên gặp chuyên gia', tone: 'warn' },
  crisis: { key: 'crisis', label: 'Cần hỗ trợ ngay', tone: 'danger' },
};
const RISK_ORDER = ['low', 'moderate', 'high', 'crisis'];

function raiseRisk(current, next) {
  return RISK_ORDER.indexOf(next) > RISK_ORDER.indexOf(current) ? next : current;
}

function pickBand(bands, score) {
  for (const b of bands) {
    if (score <= b.max) return b;
  }
  return bands[bands.length - 1];
}

function numericAnswer(answers, id) {
  const v = answers ? answers[id] : undefined;
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/* ── Thang tổng điểm (PHQ-9, GAD-7, PSS-10, RSES) ───────────────────── */

function scoreSumScale(scale, answers) {
  let total = 0;
  let answered = 0;
  const transformed = {};
  for (const item of scale.items) {
    const raw = numericAnswer(answers, item.id);
    if (raw === null) continue;
    answered += 1;
    let val = raw;
    if (item.reverse) {
      const optValues = scale.options.map((o) => o.value);
      const min = Math.min(...optValues);
      const max = Math.max(...optValues);
      val = min + max - raw; // đảo điểm trên đúng thang (0–4 → 4–0; 1–4 → 5–x)
    }
    transformed[item.id] = val;
    total += val;
  }
  const complete = answered === scale.items.length;
  const band = complete ? pickBand(scale.bands, total) : null;
  return {
    id: scale.id, code: scale.code, title: scale.title, instrument: scale.instrument,
    complete, answered, itemCount: scale.items.length,
    score: complete ? total : null,
    max: scale.max, percent: complete ? Math.round((total / scale.max) * 100) : null,
    band, raw: transformed,
    hasKeyItem: scale.id === 'phq9' && complete ? (transformed.phq9 || 0) > 0 : false,
  };
}

/* ── Big Five (Mini-IPIP) ───────────────────────────────────────────── */

function scoreBig5(answers) {
  const traitTotals = {};
  const traitCounts = {};
  let answered = 0;
  for (const item of BIG5_ITEMS) {
    const raw = numericAnswer(answers, item.id);
    if (raw === null) continue;
    answered += 1;
    const val = item.reverse ? 6 - raw : raw; // thang 1–5
    traitTotals[item.trait] = (traitTotals[item.trait] || 0) + val;
    traitCounts[item.trait] = (traitCounts[item.trait] || 0) + 1;
  }
  const complete = answered === BIG5_ITEMS.length;
  const traits = Object.entries(BIG5_TRAITS).map(([key, meta]) => {
    const full = traitCounts[key] === 4;
    const meanRaw = full ? traitTotals[key] / 4 : null;
    const mean = meanRaw === null ? null : Math.round(meanRaw * 100) / 100;
    let levelKey = null;
    if (mean !== null) {
      if (mean < 2.5) levelKey = 'low';
      else if (mean < 3.5) levelKey = 'mid';
      else levelKey = 'high';
    }
    const level = levelKey ? meta.levels[levelKey] : null;
    return {
      key, name: meta.name, short: meta.short, glyph: meta.glyph, color: meta.color, desc: meta.desc,
      mean, percent: mean === null ? null : Math.round(((mean - 1) / 4) * 100),
      levelKey, levelLabel: level ? level.label : null, text: level ? level.text : null,
      complete: full,
    };
  });
  return {
    id: 'big5', code: 'Mini-IPIP', title: SCALE_BY_ID.big5.title, instrument: SCALE_BY_ID.big5.instrument,
    complete, answered, itemCount: BIG5_ITEMS.length, traits,
    traitMap: Object.fromEntries(traits.map((t) => [t.key, t])),
  };
}

/* ── Gắn bó (lo âu – né tránh) ──────────────────────────────────────── */

function scoreAttachment(answers) {
  const dims = { anxiety: { sum: 0, count: 0 }, avoidance: { sum: 0, count: 0 } };
  let answered = 0;
  for (const item of ATTACHMENT_ITEMS) {
    const raw = numericAnswer(answers, item.id);
    if (raw === null) continue;
    answered += 1;
    dims[item.dim].sum += raw;
    dims[item.dim].count += 1;
  }
  const complete = answered === ATTACHMENT_ITEMS.length;
  const anxiety = dims.anxiety.count ? Math.round((dims.anxiety.sum / dims.anxiety.count) * 100) / 100 : null;
  const avoidance = dims.avoidance.count ? Math.round((dims.avoidance.sum / dims.avoidance.count) * 100) / 100 : null;
  let style = null;
  if (complete) {
    const aHigh = anxiety >= 3;
    const vHigh = avoidance >= 3;
    const key = !aHigh && !vHigh ? 'secure' : aHigh && !vHigh ? 'anxious' : !aHigh && vHigh ? 'avoidant' : 'fearful';
    style = ATTACHMENT_STYLES[key];
  }
  return {
    id: 'attachment', code: 'Gắn bó', title: SCALE_BY_ID.attachment.title,
    instrument: SCALE_BY_ID.attachment.instrument,
    complete, answered, itemCount: ATTACHMENT_ITEMS.length,
    anxiety, avoidance, style,
    anxietyPct: anxiety === null ? null : Math.round(((anxiety - 1) / 4) * 100),
    avoidancePct: avoidance === null ? null : Math.round(((avoidance - 1) / 4) * 100),
  };
}

/* ── Tổng hợp toàn bộ ───────────────────────────────────────────────── */

export function analyzePsych(answers, chart) {
  const input = answers || {};
  const scales = {};
  for (const scale of SCALES) {
    if (scale.scoring === 'sum') scales[scale.id] = scoreSumScale(scale, input);
    else if (scale.scoring === 'big5') scales.big5 = scoreBig5(input);
    else if (scale.scoring === 'attachment') scales.attachment = scoreAttachment(input);
  }

  const answeredTotal = Object.values(scales)
    .filter((s) => ['phq9', 'gad7', 'pss10', 'rses'].includes(s.id))
    .reduce((n, s) => n + s.answered, 0)
    + scales.big5.answered + scales.attachment.answered;
  const completeScales = Object.values(scales).filter((s) => s.complete).map((s) => s.id);
  const coreComplete = !!(scales.phq9.complete && scales.gad7.complete);

  const concerns = [];
  const buffers = [];
  let riskLevel = 'low';
  const riskReasons = [];

  // PHQ-9
  const phq = scales.phq9;
  if (phq.complete) {
    if (phq.hasKeyItem) {
      riskLevel = raiseRisk(riskLevel, 'crisis');
      riskReasons.push('Câu 9 của PHQ-9: bạn đã đánh dấu có ý nghĩ nên chết đi hoặc tự làm đau mình trong 2 tuần qua.');
    }
    if (phq.score >= 20) {
      riskLevel = raiseRisk(riskLevel, 'crisis');
      riskReasons.push(`PHQ-9 ${phq.score}/27 — trầm cảm mức nặng.`);
    } else if (phq.score >= 15) {
      riskLevel = raiseRisk(riskLevel, 'high');
      riskReasons.push(`PHQ-9 ${phq.score}/27 — trầm cảm mức trung bình nặng.`);
    } else if (phq.score >= 10) {
      riskLevel = raiseRisk(riskLevel, 'moderate');
      riskReasons.push(`PHQ-9 ${phq.score}/27 — trầm cảm mức trung bình.`);
    } else if (phq.score >= 5) {
      riskReasons.push(`PHQ-9 ${phq.score}/27 — triệu chứng trầm cảm nhẹ.`);
    }
    if (phq.band && phq.band.key !== 'minimal') {
      concerns.push({ key: 'phq9', text: `Trầm cảm: ${phq.band.label.toLowerCase()} (PHQ-9 ${phq.score}/27)` });
    } else if (phq.band) {
      buffers.push(`Không có dấu hiệu trầm cảm đáng kể (PHQ-9 ${phq.score}/27)`);
    }
  }

  // GAD-7
  const gad = scales.gad7;
  if (gad.complete) {
    if (gad.score >= 15) {
      riskLevel = raiseRisk(riskLevel, 'high');
      riskReasons.push(`GAD-7 ${gad.score}/21 — lo âu mức nặng.`);
    } else if (gad.score >= 10) {
      riskLevel = raiseRisk(riskLevel, 'moderate');
      riskReasons.push(`GAD-7 ${gad.score}/21 — lo âu mức trung bình.`);
    } else if (gad.score >= 5) {
      riskReasons.push(`GAD-7 ${gad.score}/21 — lo âu mức nhẹ.`);
    }
    if (gad.band && gad.band.key !== 'minimal') {
      concerns.push({ key: 'gad7', text: `Lo âu: ${gad.band.label.toLowerCase()} (GAD-7 ${gad.score}/21)` });
    } else if (gad.band) {
      buffers.push(`Lo âu trong ngưỡng thấp (GAD-7 ${gad.score}/21)`);
    }
  }

  // PSS-10
  const pss = scales.pss10;
  if (pss.complete) {
    if (pss.score >= 27) {
      riskLevel = raiseRisk(riskLevel, 'moderate');
      riskReasons.push(`PSS-10 ${pss.score}/40 — căng thẳng cảm nhận mức cao.`);
      concerns.push({ key: 'pss10', text: `Căng thẳng cảm nhận: cao (PSS-10 ${pss.score}/40)` });
    } else if (pss.score >= 14) {
      riskReasons.push(`PSS-10 ${pss.score}/40 — căng thẳng mức trung bình.`);
      concerns.push({ key: 'pss10', text: `Căng thẳng cảm nhận: trung bình (PSS-10 ${pss.score}/40)` });
    } else {
      buffers.push(`Căng thẳng cảm nhận thấp (PSS-10 ${pss.score}/40)`);
    }
  }

  // RSES
  const rses = scales.rses;
  if (rses.complete && rses.band) {
    if (rses.band.key === 'low') {
      riskLevel = raiseRisk(riskLevel, 'moderate');
      concerns.push({ key: 'rses', text: `Lòng tự trọng thấp (RSES ${rses.score}/40)` });
    } else if (rses.band.key === 'high') {
      buffers.push(`Lòng tự trọng cao (RSES ${rses.score}/40)`);
    }
  }

  // Big Five
  const big5 = scales.big5;
  if (big5.complete) {
    const t = big5.traitMap;
    if (t.neuroticism.levelKey === 'high') {
      concerns.push({ key: 'big5-n', text: `Nhạy cảm cảm xúc cao (Neuroticism ${t.neuroticism.mean}/5)` });
      if (!gad.complete || gad.score < 10) riskLevel = raiseRisk(riskLevel, 'moderate');
    }
    if (t.neuroticism.levelKey === 'low') buffers.push('Cảm xúc ổn định trước áp lực (Neuroticism thấp)');
    if (t.conscientiousness.levelKey === 'high') buffers.push('Tận tâm, kỷ luật cao — yếu tố bảo vệ trước căng thẳng');
    if (t.extraversion.levelKey === 'high') buffers.push('Hướng ngoại — có mạng lưới xã hội để dựa vào');
    if (t.agreeableness.levelKey === 'high') buffers.push('Dễ chịu, đồng cảm — quan hệ hỗ trợ tốt');
    if (t.openness.levelKey === 'high') buffers.push('Cởi mở với trải nghiệm và ý tưởng mới');
  }

  // Attachment
  const att = scales.attachment;
  if (att.complete && att.style) {
    if (att.style.key === 'secure') {
      buffers.push('Gắn bó an toàn trong quan hệ thân thiết');
    } else {
      if (att.style.key === 'anxious' || att.style.key === 'fearful') {
        riskLevel = raiseRisk(riskLevel, 'moderate');
      }
      concerns.push({ key: 'attachment', text: `Kiểu gắn bó: ${att.style.label.toLowerCase()} (lo âu ${att.anxiety}/5 · né tránh ${att.avoidance}/5)` });
    }
  }

  // Mức tổng quát
  let headline;
  if (riskLevel === 'crisis') headline = 'Kết quả cho thấy bạn đang cần được hỗ trợ ngay — đừng chịu đựng một mình.';
  else if (riskLevel === 'high') headline = 'Kết quả ở mức cao: nên đặt lịch gặp chuyên gia tâm lý hoặc bác sĩ trong thời gian sớm.';
  else if (riskLevel === 'moderate') headline = 'Có dấu hiệu cần chú ý: nên theo dõi và tìm hỗ trợ chuyên môn nếu kéo dài.';
  else if (riskReasons.length) headline = 'Có vài dấu hiệu nhẹ cần theo dõi, nhưng chưa ở ngưỡng đáng lo.';
  else headline = 'Các thang đo chính nằm trong ngưỡng bình thường — nền tảng tâm lý đang ổn định.';

  const narrative = buildNarrative({ scales, riskLevel, riskReasons, concerns, buffers });
  const personalityNarrative = buildPersonalityNarrative(big5, rses, att);
  const recommendations = buildRecommendations(scales);
  const chartNote = chart ? buildChartBridge(chart, { scales, riskLevel }) : null;

  return {
    generatedAt: new Date().toISOString(),
    answeredTotal,
    completeScales,
    coreComplete,
    scales,
    risk: {
      level: riskLevel, ...RISK_LEVELS[riskLevel], headline,
      reasons: riskReasons,
      showHotlines: riskLevel === 'high' || riskLevel === 'crisis',
    },
    concerns,
    buffers,
    narrative,
    personalityNarrative,
    recommendations,
    chartNote,
  };
}

/* ── Diễn giải tổng hợp ─────────────────────────────────────────────── */

function buildNarrative({ scales, riskLevel, riskReasons, concerns, buffers }) {
  const paras = [];
  const phq = scales.phq9, gad = scales.gad7, pss = scales.pss10;
  const done = [];
  if (phq.complete) done.push(`PHQ-9 ${phq.score}/27 (${phq.band.label.toLowerCase()})`);
  if (gad.complete) done.push(`GAD-7 ${gad.score}/21 (${gad.band.label.toLowerCase()})`);
  if (pss.complete) done.push(`PSS-10 ${pss.score}/40 (${pss.band.label.toLowerCase()})`);
  if (scales.rses.complete) done.push(`RSES ${scales.rses.score}/40 (tự trọng ${scales.rses.band.label.toLowerCase()})`);

  if (done.length) {
    let first = `Trên các thang sàng lọc: ${done.join(', ')}. `;
    if (riskLevel === 'crisis') first += 'Có dấu hiệu ở ngưỡng cần được hỗ trợ ngay — hãy đọc khung cảnh báo phía trên và liên hệ chuyên gia hôm nay.';
    else if (riskLevel === 'high') first += 'Mức độ hiện tại đủ cao để nên gặp chuyên gia tâm lý hoặc bác sĩ trong vài tuần tới, đừng chờ thêm.';
    else if (riskLevel === 'moderate') first += 'Không phải bản án, nhưng đây là tín hiệu cơ thể–tâm trí đang quá tải và cần được chăm sóc nghiêm túc hơn.';
    else if (riskReasons.length) first += 'Phần lớn nằm trong ngưỡng bình thường; vài dấu hiệu nhẹ chỉ đáng theo dõi.';
    else first += 'Không có dấu hiệu lâm sàng nổi bật; nền tảng hiện tại là điểm tựa tốt.';
    paras.push(first);
  }
  if (concerns.length > 1) {
    paras.push(`Điểm cần để ý: ${concerns.map((c) => c.text.toLowerCase()).join('; ')}. Các yếu tố này thường cộng hưởng: căng thẳng kéo dài làm giấc ngủ kém, giấc ngủ kém làm lo âu và tâm trạng xấu đi, tự trọng thấp khiến bạn tự trách thay vì tìm giúp đỡ.`);
  } else if (concerns.length === 1) {
    paras.push(`Điểm cần để ý: ${concerns[0].text}. Còn lại các mặt khác tương đối ổn, nên đây là điểm có thể can thiệp sớm và thấy kết quả.`);
  }
  if (buffers.length) {
    paras.push(`Nguồn lực bảo vệ của bạn: ${buffers.slice(0, 4).map((b) => b.charAt(0).toLowerCase() + b.slice(1)).join('; ')}. Hãy cố ý dùng những nguồn lực này khi căng thẳng tăng, thay vì chỉ dựa vào ý chí.`);
  }
  return paras;
}

function buildPersonalityNarrative(big5, rses, att) {
  if (!big5.complete) return [];
  const t = big5.traitMap;
  const lines = [];
  const N = t.neuroticism, C = t.conscientiousness, E = t.extraversion, A = t.agreeableness, O = t.openness;

  if (N.levelKey === 'high' && C.levelKey === 'low') {
    lines.push('Nhạy cảm cảm xúc cao đi cùng kỷ luật thấp là tổ hợp dễ rơi vào trì hoãn rồi tự trách: khi lo, bạn khó bắt tay vào việc, rồi nỗi lo về việc chưa làm lại tăng thêm. Hãy hạ yêu cầu xuống một bước nhỏ đến mức không thể từ chối (5 phút) và bám vào khung giờ cố định.');
  } else if (N.levelKey === 'high' && C.levelKey === 'high') {
    lines.push('Nhạy cảm cảm xúc cao đi cùng tận tâm cao tạo nên người cầu toàn, trách nhiệm: bạn làm tốt nhưng tự ép mình rất mạnh và khó thừa nhận đã đủ. Hãy định nghĩa trước "mức đủ tốt" cho mỗi việc và cắt bớt việc không thuộc ưu tiên.');
  }
  if (N.levelKey === 'high' && E.levelKey === 'low') {
    lines.push('Bạn hướng nội và nhạy cảm: thế giới bên ngoài dễ gây quá tải, ' + 'nhưng bạn thường không nói ra cho đến khi đã mệt sâu. Giữ thời gian riêng mỗi ngày và chủ động hẹn một người đáng tin để nói 15–20 phút là hai liều bổ sung thiết yếu.');
  }
  if (A.levelKey === 'high' && N.levelKey !== 'low') {
    lines.push('Dễ chịu cao cộng với nhạy cảm cảm xúc dễ biến thành "nuốt giận cho yên chuyện": bạn thấy khó nói không và hay nhượng bộ xong rồi tự bực. Hãy tập nói yêu cầu bằng câu ngắn, cụ thể, nói sớm trước khi tủi thân tích tụ.');
  }
  if (A.levelKey === 'low') {
    lines.push('Mức dễ chịu thấp nghĩa là bạn thẳng thắn, cạnh tranh và ít nhượng bộ: lợi thế khi cần đàm phán, bất lợi trong quan hệ gần vì dễ bị thấy là lạnh. Hỏi "điều họ cần là gì" trước khi phản biện giúp giữ được cả sự thật lẫn mối quan hệ.');
  }
  if (E.levelKey === 'high') {
    lines.push('Hướng ngoại cao giúp bạn có mạng lưới xã hội và khởi xướng dễ dàng, nhưng lịch xã hội dày cũng là một dạng tiêu hao năng lượng: hãy giữ vài khoảng trống cố định trong tuần cho việc cần ngồi yên.');
  }
  if (O.levelKey === 'high') {
    lines.push('Cởi mở cao khiến bạn thích ý tưởng và trải nghiệm mới, nhưng công việc lặp lại dễ làm bạn chán. Gắn một dự án học hỏi nhỏ với công việc bắt buộc để nuôi sự tò mò mà không phải đổi hướng liên tục.');
  }
  if (!lines.length) {
    lines.push('Năm nét tính cách của bạn tương đối cân bằng, không có tổ hợp nào gây ma sát lớn. Điểm tựa của bạn là sự linh hoạt: hãy dùng nó để chọn môi trường và nhịp sống hợp với mình thay vì uốn mình theo kỳ vọng của người khác.');
  }
  const out = lines.slice(0, 3);

  if (rses.complete && rses.band) {
    if (rses.band.key === 'low') out.push('Lòng tự trọng thấp hiện là điểm dễ tổn thương nhất: nó làm lời phê bình bình thường nghe như phán xét con người. Bằng chứng cụ thể mỗi ngày (một việc làm được, một điều tử tế) là cách xây lại nền tảng.');
    else if (rses.band.key === 'high') out.push('Lòng tự trọng cao là bộ đệm quan trọng: bạn có thể dùng nó để đón phản hồi mà không sụp đổ, và để chọn quan hệ mà không hạ giá mình.');
  }
  return out;
}

function buildRecommendations(scales) {
  const recs = [];
  const phq = scales.phq9, gad = scales.gad7, pss = scales.pss10, rses = scales.rses;
  const big5 = scales.big5, att = scales.attachment;

  // Trầm cảm
  if (phq.complete) {
    if (phq.score >= 20 || phq.hasKeyItem) {
      recs.push({
        title: 'Ưu tiên số 1: nhờ người thật và chuyên gia ngay hôm nay',
        text: 'Gọi một trong các đường dây ở khung cảnh báo, hoặc nhắn một người thân đang ở gần: "Mình đang tệ, ở bên mình một lúc được không?". Không ở một mình cả ngày khi điểm trầm cảm đang ở mức nặng.',
      });
    }
    if (phq.score >= 10) {
      recs.push({
        title: 'Đặt lịch đánh giá với chuyên gia tâm lý hoặc bác sĩ',
        text: 'Phiếu điểm này có thể mang theo khi đi khám. Liệu pháp nhận thức–hành vi (CBT) và, nếu bác sĩ kê, điều trị bằng thuốc đều được chứng minh hiệu quả cho trầm cảm từ mức trung bình. Bạn không cần chờ đến lúc không chịu nổi mới đi.',
      });
    }
    if (phq.score >= 5) {
      recs.push({
        title: 'Kích hoạt hành vi: làm chút ít trước, cảm hứng đến sau',
        text: 'Mỗi ngày chọn một việc rất nhỏ (đi bộ 10 phút, tắm nước ấm, nhắn một người) và làm dù không muốn. Với trầm cảm, chờ có hứng rồi mới làm là bẫy; hành động trước thì tâm trạng theo sau.',
      });
    }
  }
  if (phq.complete && phq.raw && phq.raw.phq3 >= 2) {
    recs.push({
      title: 'Sửa giấc ngủ trước',
      text: 'Câu 3 của PHQ-9 cho thấy giấc ngủ đang là vấn đề. Giữ giờ thức dậy cố định (kể cả cuối tuần) 7 ngày liền; ra nắng buổi sáng 15 phút; ngừng cà phê sau 14:00; không nằm dùng điện thoại trên giường. Ngủ đủ làm giảm cả trầm cảm lẫn lo âu.',
    });
  }

  // Lo âu
  if (gad.complete) {
    if (gad.score >= 15) {
      recs.push({
        title: 'Lo âu nặng: tìm hỗ trợ chuyên môn và tránh chạy theo từng cơn',
        text: 'Khi cơn lo lên: thở chậm 4–6 (hít 4 giây, thở ra 6 giây) 3–5 phút, cảm nhận hai bàn chân chạm đất, gọi tên 5 thứ đang thấy. Nếu có cơn tim đập nhanh, khó thở, hãy đi khám để loại trừ nguyên nhân cơ thể trước.',
      });
    } else if (gad.score >= 10) {
      recs.push({
        title: 'Phân biệt nỗi lo kiểm soát được và không kiểm soát được',
        text: 'Mỗi ngày viết 2 cột trong 5 phút: điều lo – điều mình làm được một bước hôm nay. Với nỗi lo không kiểm soát được, ghi giờ "lo có chủ đích" 15 phút cố định; ngoài khung giờ đó chỉ ghi lại để xử lý sau. Nếu lo âu duy trì 6 tháng, CBT là lựa chọn đầu tay.',
      });
    } else if (gad.score >= 5) {
      recs.push({
        title: 'Giảm lo âu hằng ngày bằng thân thể và giới hạn',
        text: 'Vận động 20–30 phút/ngày (đi nhanh, chạy, bơi) làm dịu lo âu; giới hạn đọc tin tức/ mạng xã hội 30 phút/ngày; thở 4–6 khi căng. Tránh uống rượu bia để ngủ.',
      });
    }
  }

  // Căng thẳng
  if (pss.complete && pss.band) {
    if (pss.band.key === 'high') {
      recs.push({
        title: 'Cắt tải thật sự, không chỉ "cố thêm"',
        text: 'Mức căng thẳng cao cần thay đổi nguồn lực chứ không phải thêm nỗ lực. Liệt kê mọi việc đang gánh; chọn 1 việc để bỏ, hoãn hoặc giao lại trong tuần này; thương lượng lại một kỳ hạn; nói thật tình trạng quá tải với người có quyết định. Nói không với một yêu cầu không bắt buộc là bài tập cụ thể.',
      });
    } else if (pss.band.key === 'moderate') {
      recs.push({
        title: 'Dựng hàng rào quanh thời gian nghỉ',
        text: 'Chọn một khung 2 giờ trong ngày không nhận việc/không trả lời tin nhắn ngoài trừ người thân. Nghỉ ngắn 5 phút mỗi 45–50 phút làm việc; đặt giờ tắt máy. Giảm tải nhỏ đều đặn hiệu quả hơn một kỳ nghỉ dài sau khi đã kiệt sức.',
      });
    }
  }

  // Tự trọng
  if (rses.complete && rses.band && rses.band.key === 'low') {
    recs.push({
      title: 'Tái thiết lòng tự trọng bằng bằng chứng, không bằng khẩu hiệu',
      text: 'Mỗi tối ghi 1 việc mình đã làm được và 1 điều tử tế mình đã làm. Khi câu "mình vô dụng" xuất hiện, viết ra bằng chứng phía trước và sau câu đó — thường nó không chịu được kiểm chứng. Giảm dùng mạng xã hội để so sánh; so với chính mình 6 tháng trước.',
    });
  }
  if (rses.complete && rses.band && rses.band.key === 'high') {
    recs.push({
      title: 'Dùng tự trọng làm nền, không làm khiên',
      text: 'Giá trị bản thân đã vững thì hãy mời phản hồi thật từ người giỏi: nó không làm bạn nhỏ đi mà giúp bạn chính xác hơn. Chú ý không nhầm tự trọng với tự mãn.',
    });
  }

  // Big Five
  if (big5.complete) {
    const t = big5.traitMap;
    if (t.neuroticism.levelKey === 'high') {
      recs.push({
        title: 'Quản lý cường độ cảm xúc',
        text: 'Khi cảm xúc dâng cao: đặt tên điều đang cảm thấy, hít thở chậm 3 phút, vận động nhanh 10 phút hoặc rửa mặt nước mát trước khi quyết định bất cứ điều gì. Đừng tranh luận hay nhắn tin lúc đang quá tải — chờ 30 phút.',
      });
    }
    if (t.conscientiousness.levelKey === 'low') {
      recs.push({
        title: 'Kỷ luật tối thiểu thay vì ép bản thân hoàn hảo',
        text: 'Mỗi sáng chọn 3 việc quan trọng nhất; bắt đầu bằng 5 phút; dùng hẹn giờ 25 phút; đặt nhắc và cất điện thoại khỏi tầm mắt. Chia việc lớn thành bước nhỏ đến mức trông buồn cười. Thà duy trì một việc nhỏ 30 ngày còn hơn kế hoạch hoàn hảo 2 ngày.',
      });
    }
  }

  // Gắn bó
  if (att.complete && att.style) {
    if (att.style.key === 'anxious') {
      recs.push({
        title: 'Xin xác nhận thay vì thử lòng',
        text: 'Khi bất an, nói thẳng: "Mình đang thấy lo, cho mình xin một câu xác nhận nhé" thay vì im lặng, dò xét hoặc nhắn liên tiếp. Trước khi nhắn lúc đang lo, hẹn giờ 15 phút và hít thở 4–6. Chọn bạn đời/người thân nhất quán — người khiến bạn phải đoán nhiều lần sẽ làm lo âu lớn hơn.',
      });
    } else if (att.style.key === 'avoidant') {
      recs.push({
        title: 'Tiến ra khỏi tường một bước nhỏ mỗi tuần',
        text: 'Mỗi tuần chia sẻ một chuyện nhỏ về cảm xúc với một người tin cậy (không cần kể hết); nhận ra phản xạ rút lui khi ai đó muốn gần; thử nhờ một việc cụ thể dù có thể tự làm. Đó là bài tập, không phải mất tự lập.',
      });
    } else if (att.style.key === 'fearful') {
      recs.push({
        title: 'Với gắn bó sợ hãi: đi chậm và có người đồng hành',
        text: 'Bạn vừa muốn gần vừa muốn chạy — hãy chọn một người nhất quán, thống nhất nhịp chậm (không vội cam kết, không bốc đồng cắt đứt), viết ra khi cảm xúc lẫn lộn và nói với người đó rằng bạn cần không gian nhưng sẽ quay lại. Trị liệu tâm lý giúp xử lý gốc tổn thương gắn bó hiệu quả nhất ở kiểu này.',
      });
    } else if (att.style.key === 'secure') {
      recs.push({
        title: 'Giữ và lan tỏa sự an toàn',
        text: 'Bạn có thể là người cân bằng trong các mối quan hệ: hãy đặt ranh giới rõ với người hay đòi hỏi quá mức, và dùng khả năng giao tiếp của mình để giúp người khác nói ra nhu cầu thay vì đoán ý.',
      });
    }
  }

  // Nền tảng chung
  recs.push({
    title: 'Nền tảng hằng ngày (áp dụng cho mọi kết quả)',
    text: 'Ngủ đủ 7–9 giờ với giờ thức cố định; ra ngoài/ánh sáng sáng sớm 15 phút; vận động 150 phút/tuần chia đều; giới hạn rượu bia và cà phê muộn; giữ ít nhất một người có thể nói chuyện thật 20 phút mỗi tuần. Khi nào các triệu chứng kéo dài trên 2 tuần hoặc cản trở học tập/công việc, hãy đi khám chuyên khoa tâm thần kinh hoặc chuyên gia tâm lý.',
  });

  return recs;
}

/* ── Đối chiếu lá số (phần biểu tượng) ─────────────────────────────── */

function buildChartBridge(chart, { scales }) {
  if (!chart || !chart.points || !chart.points.moon) return null;
  const moon = chart.points.moon;
  const sun = chart.points.sun;
  const moonSign = SIGN_BY_KEY[moon.signKey];
  const chartElements = chart.stats && chart.stats.elements ? chart.stats.elements : null;
  const notes = [];

  if (moonSign) {
    const el = moonSign.element;
    const channel = el === 'water'
      ? 'cảm xúc cần được cảm nhận trọn rồi mới diễn giải — khi căng, phải cho phép mình cảm thấy trước thay vì vội phân tích'
      : el === 'air'
        ? 'cảm xúc được xử lý qua ngôn ngữ, phân tích và trò chuyện — khi lo, đừng để suy nghĩ quay vòng trong đầu, hãy viết ra hoặc nói với người tin cậy'
        : el === 'fire'
          ? 'cảm xúc chuyển hóa qua hành động — khi bức xúc, vận động hoặc làm một việc dứt khoát giúp giải tỏa nhanh hơn ngồi yên'
          : 'cảm xúc ổn định nhờ nhịp sinh hoạt và thân thể — khi căng, ưu tiên giấc ngủ, ăn uống, đi bộ và kiên nhẫn với chính mình';
    notes.push(`Mặt Trăng ${moon.signName} (${moonSign.name}) — phần cảm xúc của lá số: ${moonSign.texts.moon} Về mặt biểu tượng, đây là kênh xử lý cảm xúc chính của bạn: ${channel}.`);
  }
  const sunSign = sun ? SIGN_BY_KEY[sun.signKey] : null;
  if (sun && sunSign) {
    notes.push(`Mặt Trời ${sun.signName} (Nhà ${sun.house}) — bản ngã: ${sunSign.texts.sun}`);
  }
  if (chartElements) {
    const keys = ['fire', 'earth', 'air', 'water'];
    const names = { fire: 'Lửa', earth: 'Đất', air: 'Khí', water: 'Nước' };
    const sorted = keys.map((k) => ({ k, pct: chartElements[k] ? chartElements[k].pct : 0 })).sort((a, b) => b.pct - a.pct);
    const top = sorted[0], low = sorted[sorted.length - 1];
    if (top && low && low.pct <= 10) {
      notes.push(`Cân bằng nguyên tố trong lá số: ${names[top.k]} chiếm ưu thế ${top.pct}% còn ${names[low.k]} chỉ ${low.pct}% — phần thiếu hụt ${names[low.k].toLowerCase()} là vùng bạn phải chủ động bồi đắp có ý thức (${low.k === 'water' ? 'cảm xúc, nghỉ ngơi, kết nối mềm' : low.k === 'earth' ? 'thói quen, thân thể, kế hoạch' : low.k === 'air' ? 'viết lách, học hỏi, góc nhìn mới' : 'hành động, khởi xướng, vận động'}).`);
    }
  }
  const phq = scales.phq9, gad = scales.gad7, pss = scales.pss10;
  if (phq && phq.complete && gad && gad.complete) {
    if (gad.score >= 10 && moonSign && moonSign.element === 'air') {
      notes.push('Đối chiếu: Mặt Trăng Khí Song Tử hợp với điểm GAD-7 đang ở mức đáng chú ý — đầu bạn xử lý lo âu bằng cách suy nghĩ thêm; nhưng suy nghĩ thêm lại nuôi lo. Hãy dùng kênh này có kỷ luật: viết ra 10 phút rồi dừng, nói với người thật thay vì tự tranh luận trong đầu.');
    } else if (pss && pss.complete && pss.band && pss.band.key === 'high') {
      notes.push('Đối chiếu: điểm căng thẳng PSS-10 cao đang là chủ đề chính cần xử lý bằng thay đổi cấu trúc cuộc sống (bớt tải, ranh giới, giấc ngủ) — phần bản đồ sao chỉ là ngôn ngữ để hiểu mình, không thay được hành động đó.');
    } else {
      notes.push('Lưu ý: phần bản đồ sao ở trên là ngôn ngữ biểu tượng để tự soi chiếu, không dùng để chẩn đoán; các thang trắc nghiệm ở trên mới là căn cứ số liệu cho bức tranh tâm lý.');
    }
  }
  return notes;
}

/* ── Xuất kết quả dạng văn bản ──────────────────────────────────────── */

export function resultToText(result, chart) {
  const L = [];
  const name = chart && chart.input ? chart.input.name : 'Bạn';
  L.push(`KẾT QUẢ SÀNG LỌC TÂM LÝ — ${name}`);
  L.push(`Thời điểm: ${new Date(result.generatedAt || Date.now()).toLocaleString('vi-VN')}`);
  L.push(`Tổng quan: ${result.risk.headline} (mức: ${result.risk.label})`);
  L.push('');
  const sc = result.scales;
  for (const id of ['phq9', 'gad7', 'pss10', 'rses']) {
    const s = sc[id];
    if (!s || !s.complete) continue;
    L.push(`${s.code} — ${s.title}: ${s.score}/${s.max} (${s.band.label})`);
  }
  if (sc.big5.complete) {
    L.push('Mini-IPIP: ' + sc.big5.traits.map((t) => `${t.name} ${t.mean}/5 (${t.levelLabel})`).join(' · '));
  }
  if (sc.attachment.complete && sc.attachment.style) {
    L.push(`Gắn bó: ${sc.attachment.style.label} (lo âu ${sc.attachment.anxiety}/5, né tránh ${sc.attachment.avoidance}/5)`);
  }
  if (result.concerns.length) {
    L.push('');
    L.push('Điểm cần lưu ý:');
    for (const c of result.concerns) L.push(`- ${c.text}`);
  }
  if (result.buffers.length) {
    L.push('');
    L.push('Nguồn lực bảo vệ:');
    for (const b of result.buffers) L.push(`- ${b}`);
  }
  L.push('');
  L.push('Khuyến nghị:');
  result.recommendations.forEach((r, i) => {
    L.push(`${i + 1}. ${r.title}: ${r.text}`);
  });
  if (result.risk.showHotlines) {
    L.push('');
    L.push('Hỗ trợ khẩn cấp:');
    for (const h of HOTLINES) L.push(`- ${h.name}: ${h.phone} (${h.hours})`);
  }
  L.push('');
  L.push('Ghi chú: đây là kết quả sàng lọc tự đánh giá, không phải chẩn đoán y khoa.');
  return L.join('\n');
}
