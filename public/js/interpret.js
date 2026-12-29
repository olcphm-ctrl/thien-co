// Bộ tổng hợp diễn giải tâm lý từ dữ liệu bản đồ sao (chart JSON của /api/chart).
// Toàn bộ nội dung là diễn giải biểu tượng — không phải chẩn đoán tâm lý hay y khoa.

import { SIGN_BY_KEY, ELEMENTS, MODES } from './data/signs.js';
import { PLANETS, pointInfo } from './data/planets.js';
import { HOUSE_BY_NUMBER } from './data/houses.js';
import { ASPECT_TYPES } from './data/aspects.js';

const ELEMENT_KEYS = ['fire', 'earth', 'air', 'water'];
const MODE_KEYS = ['cardinal', 'fixed', 'mutable'];

function signOf(point) {
  return point && SIGN_BY_KEY[point.signKey] ? SIGN_BY_KEY[point.signKey] : null;
}

function houseOf(point) {
  const h = point && point.house;
  return h ? HOUSE_BY_NUMBER[h] || null : null;
}

function pctText(n) {
  return `${Math.round(n)}%`;
}

function degreeLabel(point) {
  return `${point.degInSign.toFixed(2)}° ${point.signName}`;
}

function retroText(point) {
  return point.retrograde ? ' nghịch hành' : '';
}

/* ── Ba trụ cột ─────────────────────────────────────────────────────── */

export function bigThree(chart) {
  const { sun, moon } = chart.points;
  const asc = chart.angles.asc;
  const sunSign = signOf(sun), moonSign = signOf(moon), ascSign = signOf(asc);
  return [
    {
      key: 'sun', label: 'Mặt Trời', title: 'Bản ngã & sức sống', glyph: '☉', color: '#ffd27a',
      headline: `Mặt Trời ${sun.signName} · Nhà ${sun.house}`,
      placement: sun.formatted + (sun.house ? ` · Nhà ${sun.house}` : ''),
      lead: sunSign ? sunSign.texts.sun : '',
      signKeywords: sunSign ? sunSign.keywords : [],
      house: houseOf(sun) ? `${houseOf(sun).name} — ${houseOf(sun).title}. ${houseOf(sun).psych}` : '',
      essence: sunSign ? sunSign.essence : '',
      point: sun,
    },
    {
      key: 'moon', label: 'Mặt Trăng', title: 'Cảm xúc & an toàn', glyph: '☽', color: '#cfd8ff',
      headline: `Mặt Trăng ${moon.signName} · Nhà ${moon.house}`,
      placement: moon.formatted + (moon.house ? ` · Nhà ${moon.house}` : ''),
      lead: moonSign ? moonSign.texts.moon : '',
      signKeywords: moonSign ? moonSign.keywords : [],
      house: houseOf(moon) ? `${houseOf(moon).name} — ${houseOf(moon).title}. ${houseOf(moon).psych}` : '',
      essence: moonSign ? moonSign.essence : '',
      point: moon,
    },
    {
      key: 'asc', label: 'Cung Mọc', title: 'Cổng vào thế giới', glyph: 'AC', color: '#e8c37a',
      headline: `Cung Mọc ${asc.signName}`,
      placement: asc.formatted,
      lead: ascSign ? ascSign.texts.asc : '',
      signKeywords: ascSign ? ascSign.keywords : [],
      house: 'Cung Mọc mở ra Nhà 1 — phong thái, ngoại hình và cách bạn bước vào một khởi đầu mới.',
      essence: ascSign ? ascSign.essence : '',
      point: asc,
    },
  ];
}

export function sunMoonSummary(chart) {
  const s = signOf(chart.points.sun), m = signOf(chart.points.moon), a = signOf(chart.angles.asc);
  if (!s || !m || !a) return '';
  let balance = '';
  if (s.element === m.element) {
    balance = `Cả Mặt Trời và Mặt Trăng đều thuộc nguyên tố ${ELEMENTS[s.element].name.toLowerCase()}, tạo sự đồng nhất hiếm có giữa ý thức và cảm xúc: con người bên ngoài và bên trong bạn kéo về cùng một hướng.`;
  } else {
    balance = `Mặt Trời thuộc ${ELEMENTS[s.element].name.toLowerCase()} nhưng Mặt Trăng lại thuộc ${ELEMENTS[m.element].name.toLowerCase()} — bên trong bạn có hai dòng chảy khác chất, vừa là mâu thuẫn sáng tạo vừa là lời mời cân bằng hai nhu cầu sâu nhất.`;
  }
  const ascNote = a.element === s.element
    ? `Cung Mọc ${a.name} cùng nguyên tố với Mặt Trời, nên vẻ ngoài của bạn phát ra đúng chất con người bên trong.`
    : `Cung Mọc ${a.name} mang chất ${ELEMENTS[a.element].name.toLowerCase()} khác Mặt Trời, khiến người mới gặp có thể thấy một phiên bản của bạn chưa trọn vẹn.`;
  return `Bản đồ của bạn xoay quanh Mặt Trời ${s.name}, Mặt Trăng ${m.name} và Cung Mọc ${a.name}. ${balance} ${ascNote}`;
}

/* ── Cân bằng nguyên tố & chế độ ────────────────────────────────────── */

export function elementBalance(chart) {
  const el = chart.stats.elements;
  const rows = ELEMENT_KEYS.map((k) => ({
    key: k, ...ELEMENTS[k], count: el[k].count, pct: el[k].pct,
  }));
  const present = rows.filter((r) => r.count > 0).sort((a, b) => b.count - a.count);
  const strongest = present[0] || rows[0];
  const weakest = [...rows].sort((a, b) => a.count - b.count)[0];
  const missing = rows.filter((r) => r.count === 0).map((r) => r.name);

  let narrative;
  if (strongest.count === 0) {
    narrative = 'Bản đồ không có hành tinh nào trong bốn nguyên tố — hiếm gặp ở dữ liệu hành tinh chuẩn.';
  } else if (strongest.pct >= 50) {
    narrative = `Nguyên tố ${strongest.name} chiếm ưu thế tuyệt đối (${pctText(strongest.pct)} số điểm hành tinh) — ${strongest.text} Bạn nhìn thế giới qua lăng kính này gần như mặc định, và đó vừa là sức mạnh vừa là điểm cần bổ sung chất của các nguyên tố còn lại.`;
  } else if (present.length === 1) {
    narrative = `Toàn bộ hành tinh tập trung vào nguyên tố ${strongest.name}: bản đồ cực kỳ thuần nhất về chất, điều hiếm thấy. ${strongest.text}`;
  } else if (present.length >= 3) {
    narrative = `Bạn có sự cân bằng phong phú giữa nhiều nguyên tố, dẫn đầu là ${strongest.name} (${pctText(strongest.pct)}); sự đa dạng này giúp bạn linh hoạt trong nhiều hoàn cảnh, với điểm tựa là ${strongest.title.split('—')[0].trim()}.`;
  } else {
    narrative = `Hai nguyên tố nổi trội là ${present.map((p) => `${p.name} (${pctText(p.pct)})`).join(' và ')} — một cặp đối trọng vừa bù vừa thách thức nhau.`;
  }

  if (weakest.count === 0) {
    narrative += ` Nguyên tố ${weakest.name} vắng mặt hoàn toàn: đây là vùng bạn phải học có ý thức, ${weakest.need}.`;
  } else if (weakest.count < 2) {
    narrative += ` Nguyên tố ${weakest.name} mỏng nhất (${pctText(weakest.pct)}): bạn cần chủ động nuôi nó — ${weakest.need}.`;
  }
  if (missing.length && weakest.count > 0) {
    narrative += ` Nguyên tố vắng mặt: ${missing.join(', ')}.`;
  }

  return { rows, strongest, weakest, missing, narrative };
}

export function modeBalance(chart) {
  const md = chart.stats.modes;
  const rows = MODE_KEYS.map((k) => ({ key: k, ...MODES[k], count: md[k].count, pct: md[k].pct }));
  const sorted = [...rows].sort((a, b) => b.count - a.count);
  const strongest = sorted[0], weakest = sorted[sorted.length - 1];
  let narrative;
  if (strongest.count === 0) narrative = 'Không có chế độ nào chiếm ưu thế.';
  else {
    narrative = `${strongest.title}: ${pctText(strongest.pct)} hành tinh thuộc nhóm ${strongest.name.toLowerCase()}. ${strongest.text}`;
    if (weakest.count === 0) narrative += ` Nhóm ${weakest.name.toLowerCase()} vắng mặt — ${weakest.text}`;
    else if (weakest.pct < 10) narrative += ` Nhóm ${weakest.name.toLowerCase()} chỉ chiếm ${pctText(weakest.pct)} — bạn cần chủ động rèn phẩm chất này. ${weakest.text}`;
  }
  return { rows, strongest, weakest, narrative };
}

export function polarityBalance(chart) {
  const { yang, yin } = chart.stats.polarities;
  const total = yang.count + yin.count || 1;
  let text;
  if (yang.pct > 65) text = 'Năng lượng chủ động (Dương) áp đảo: bạn hành động, khởi xướng và hướng ra ngoài — bài học là mở lòng đón nhận và kiên nhẫn.';
  else if (yin.pct > 65) text = 'Năng lượng tiếp nhận (Âm) áp đảo: bạn quan sát, nuôi dưỡng và xử lý bên trong — bài học là dám thể hiện và tiến ra tuyến đầu khi cần.';
  else text = 'Hai cực Âm – Dương gần cân bằng: bạn có thể vừa chủ động lẫn thụ động đúng lúc.';
  return { yang, yin, total, text };
}

export function hemisphereBalance(chart) {
  const h = chart.stats.hemispheres;
  const out = [];
  out.push(h.above >= h.below
    ? `Phần lớn hành tinh nằm trên đường chân trời (${h.above}/${h.above + h.below}): bạn hướng ra công chúng, dễ bị thế giới bên ngoài chi phối và nổi bật trong tập thể.`
    : `Phần lớn hành tinh nằm dưới đường chân trời (${h.below}/${h.above + h.below}): bạn sống chiều sâu, phát triển nội tâm trước khi bước ra ánh sáng, và cần thời gian riêng để nạp năng lượng.`);
  out.push(h.east >= h.west
    ? `Bán cầu Đông chiếm ưu thế (${h.east}/${h.east + h.west}): bạn tự dẫn đường, chủ động tạo hoàn cảnh bằng ý chí cá nhân.`
    : `Bán cầu Tây chiếm ưu thế (${h.west}/${h.east + h.west}): bạn định hình bản thân qua quan hệ và được người khác phản chiếu rõ nhất.`);
  return { ...h, lines: out };
}

/* ── Hành tinh ──────────────────────────────────────────────────────── */

function buildPlanetBlock(point, kind) {
  const sign = signOf(point);
  const house = houseOf(point);
  const info = PLANETS[point.key] || pointInfo(point.key);
  if (!sign) return null;
  const paragraphs = [];
  let leadText = '';
  if (kind === 'luminary') leadText = sign.texts[point.key] || '';
  else if (['mercury', 'venus', 'mars', 'jupiter', 'saturn'].includes(point.key)) leadText = sign.texts[point.key] || '';
  else leadText = sign.outer || '';
  if (leadText) paragraphs.push(leadText);

  paragraphs.push(
    `${info.name} trong ${sign.name} cho thấy ${info.role}. Bạn ${info.need.replace(/^được /, 'cần được ')}, và món quà lớn nhất ở đây là ${info.gift}.`
  );
  if (house) {
    paragraphs.push(
      `Rơi vào ${house.name} — ${house.title}. ${info.name} ở đây phô bày ${info.inHouse}. ${house.psych}`
    );
  }
  const extra = [];
  if (point.retrograde) {
    extra.push(`${info.name} nghịch hành khi sinh: ${info.urge} vận hành hướng vào bên trong, bạn xử lý nội tâm trước khi thể hiện ra ngoài, và thường cảm thấy chậm hơn người khác ở lĩnh vực này cho đến khi rút ra được chiều sâu riêng.`);
  }
  if (point.dignity && point.dignityKey && point.dignityKey !== 'peregrine') {
    extra.push(`Trạng thái bản chất: ${point.dignity}. ${dignityNote(point.dignityKey, info.name)}`);
  }
  if (sign.strengths && sign.shadows) {
    extra.push(`Khi ở trạng thái cân bằng: ${sign.strengths.slice(0, 2).join(', ').toLowerCase()}. Khi lệch khỏi cân bằng: ${sign.shadows.slice(0, 2).join(', ').toLowerCase()}.`);
  }
  return {
    key: point.key,
    name: info.name, glyph: info.glyph, color: info.color, title: info.title,
    placement: `${point.formatted} · Nhà ${point.house}`,
    signName: point.signName, signGlyph: point.signGlyph, house: point.house, houseTitle: house ? house.title : '',
    purity: (kind === 'outer' ? 'outer' : point.key),
    keywords: [info.quality, ...sign.keywords.slice(0, 2)],
    paragraphs,
    extra,
    dignity: point.dignity || null,
    retrograde: !!point.retrograde,
    applied: point.applied || null,
  };
}

function dignityNote(key, name) {
  switch (key) {
    case 'domicile': return `${name} ở nhà của chính mình, diễn đạt tự nhiên và vững vàng nhất.`;
    case 'exaltation': return `${name} được nâng đỡ, phẩm chất của nó tỏa sáng dễ dàng trong cung này.`;
    case 'detriment': return `${name} đối mặt với môi trường không thuận — năng lượng phải học cách điều chỉnh mới vận hành trơn tru.`;
    case 'fall': return `${name} gặp thử thách lớn nhưng cũng chính nơi đây quá trình trưởng thành sâu nhất diễn ra.`;
    case 'triplicity': return `${name} được hỗ trợ bởi nguyên tố cùng nhóm.`;
    case 'term': return `${name} nằm trong miền từ tính thuận lợi của cung.`;
    case 'face': return `${name} mang sắc thái phụ của một decan.`;
    default: return '';
  }
}

export function planetBlocks(chart) {
  const personal = [];
  for (const key of ['sun', 'moon', 'mercury', 'venus', 'mars']) {
    const b = buildPlanetBlock(chart.points[key], key === 'sun' || key === 'moon' ? 'luminary' : 'planet');
    if (b) personal.push(b);
  }
  const social = [];
  for (const key of ['jupiter', 'saturn']) {
    const b = buildPlanetBlock(chart.points[key], 'planet');
    if (b) social.push(b);
  }
  const outer = [];
  for (const key of ['uranus', 'neptune', 'pluto']) {
    const b = buildPlanetBlock(chart.points[key], 'outer');
    if (b) outer.push(b);
  }
  return [
    { id: 'personal', title: 'Hành tinh cá nhân', subtitle: 'Mặt Trời, Mặt Trăng, Thủy, Kim, Hỏa — nhịp sống mỗi ngày', blocks: personal },
    { id: 'social', title: 'Hành tinh xã hội', subtitle: 'Mộc & Thổ — cách bạn mở rộng và chịu trách nhiệm', blocks: social },
    { id: 'outer', title: 'Hành tinh ngoài', subtitle: 'Thiên Vương, Hải Vương, Diêm Vương — thế hệ và chuyển hóa', blocks: outer },
  ];
}

export function deepBlocks(chart) {
  const blocks = [];
  const ch = chart.points.chiron;
  if (ch) {
    const sign = signOf(ch), house = houseOf(ch);
    blocks.push({
      key: 'chiron', name: 'Chiron', glyph: '⚷', color: '#f0b98d', title: 'Vết thương & chữa lành',
      placement: `${ch.formatted} · Nhà ${ch.house}`,
      signName: ch.signName, signGlyph: ch.signGlyph, house: ch.house, houseTitle: house ? house.title : '',
      keywords: ['chữa lành', 'vết thương', 'sức mạnh từng trải'],
      paragraphs: [
        `Chiron trong ${sign ? sign.name : ch.signName} cho thấy vết thương gốc và cũng là món quà chữa lành: ${ch.signName} mang ${sign ? sign.need : ''}.`,
        `Vết thương Chiron nằm ở ${ch.signName} thường biểu hiện như một điểm nhạy cảm mà bạn cảm thấy mình khác biệt hoặc thiếu điều gì đó, nhưng chính nơi đây bạn có thể trở thành người dẫn đường cho kẻ khác.`,
        house ? `Chiron rơi vào ${house.name} — ${house.title}: vết thương và năng lực chữa lành của bạn liên quan trực tiếp đến lĩnh vực này. ${house.psych}` : '',
      ].filter(Boolean),
      retrograde: !!ch.retrograde,
    });
  }
  const nn = chart.points.northNode;
  if (nn) {
    const sign = signOf(nn), house = houseOf(nn);
    const sn = chart.points.southNode;
    const snSign = sn ? signOf(sn) : null;
    blocks.push({
      key: 'northNode', name: 'Bắc Giao Điểm', glyph: '☊', color: '#e8c37a', title: 'Hướng trưởng thành của linh hồn',
      placement: `${nn.formatted} · Nhà ${nn.house}`,
      signName: nn.signName, signGlyph: nn.signGlyph, house: nn.house, houseTitle: house ? house.title : '',
      keywords: ['trưởng thành', 'tiếng gọi', 'hướng tiến hóa'],
      paragraphs: [
        `Bắc Giao Điểm trong ${nn.signName} là hướng tiến hóa bạn được kêu gọi bước tới: ${sign ? sign.node : ''}`,
        `Nam Giao Điểm đối diện trong ${sn ? sn.signName : ''} là vùng quen thuộc, thoải mái nhưng dễ thành bẫy — những tài năng bẩm sinh ở đây chỉ thực sự tỏa sáng khi bạn dám tiến về phía Bắc Giao Điểm.`,
        house ? `Bắc Giao Điểm nằm ở ${house.name} — ${house.title}: con đường trưởng thành đi qua lĩnh vực này. ${house.psych}` : '',
        snSign ? `Bài học cũ từ ${snSign.name} cần được buông dần: ${snSign.shadows ? snSign.shadows.join(', ').toLowerCase() : ''}.` : '',
      ].filter(Boolean),
      retrograde: false,
    });
  }
  const lil = chart.points.lilith;
  if (lil) {
    const sign = signOf(lil), house = houseOf(lil);
    blocks.push({
      key: 'lilith', name: 'Lilith', glyph: '⚸', color: '#d78cff', title: 'Bản năng bị che giấu',
      placement: `${lil.formatted} · Nhà ${lil.house}`,
      signName: lil.signName, signGlyph: lil.signGlyph, house: lil.house, houseTitle: house ? house.title : '',
      keywords: ['hoang dã', 'kìm nén', 'bản năng'],
      paragraphs: [
        `Lilith trong ${lil.signName} chỉ phần bản năng bạn từng bị dạy phải giấu đi: ${sign ? sign.essence : ''}`,
        `Ở đây thường có một cơn giận hoặc khát khao âm thầm — càng kìm nén càng lớn. Chấp nhận nó như một phần sức mạnh sẽ giải phóng năng lượng sáng tạo.`,
        house ? `Lilith ở ${house.name} — ${house.title}. ${house.psych}` : '',
      ].filter(Boolean),
      retrograde: false,
    });
  }
  const pof = chart.points.partOfFortune;
  if (pof) {
    blocks.push({
      key: 'partOfFortune', name: 'Điểm Phúc', glyph: '⊗', color: '#ffe2a8', title: 'Nơi may mắn hội tụ',
      placement: `${pof.formatted} · Nhà ${pof.house}`,
      signName: pof.signName, signGlyph: pof.signGlyph, house: pof.house, houseTitle: houseOf(pof) ? houseOf(pof).title : '',
      keywords: ['may mắn', 'thịnh vượng', 'hài hòa'],
      paragraphs: [
        `Điểm Phúc trong ${pof.signName} gợi ý rằng sự hanh thông tự nhiên của bạn đến khi hài hòa được mặt trời và mặt trăng bên trong — khi bạn hành động đúng với cả lý trí lẫn cảm xúc.`,
        houseOf(pof) ? `${houseOf(pof).name} — ${houseOf(pof).title}: lĩnh vực dễ đem lại cảm giác thịnh vượng và thuận lợi. ${houseOf(pof).psych}` : '',
      ].filter(Boolean),
    });
  }
  return blocks;
}

/* ── Hành tinh chủ đạo & chủ tinh bản đồ ───────────────────────────── */

export function dominantSection(chart) {
  const doms = (chart.dominants || []).map((d) => {
    const info = PLANETS[d.key] || pointInfo(d.key);
    const sign = SIGN_BY_KEY[chart.points[d.key]?.signKey];
    return {
      ...d,
      title: info.title || '',
      color: info.color || '#e8c37a',
      role: info.role || '',
      signEssence: sign ? sign.essence : '',
    };
  });
  const ruler = chart.chartRuler;
  let rulerBlock = null;
  if (ruler) {
    const info = PLANETS[ruler.key] || pointInfo(ruler.key);
    const sign = SIGN_BY_KEY[ruler.signKey];
    const house = ruler.placement ? HOUSE_BY_NUMBER[ruler.placement.house] : null;
    const co = ruler.coRuler ? (PLANETS[ruler.coRuler] || pointInfo(ruler.coRuler)) : null;
    rulerBlock = {
      key: ruler.key, name: info.name || ruler.name, glyph: info.glyph || ruler.glyph, color: info.color || '#e8c37a',
      title: 'Chủ tinh bản đồ (Chart Ruler)',
      signName: ruler.signName, houseName: house ? house.name : '',
      paragraphs: [
        `Cung Mọc của bạn là ${sign ? sign.name : ruler.signName}, vì vậy chủ tinh bản đồ là ${info.name || ruler.name}${co ? ` (đồng chủ tinh ${co.name})` : ''}. Đây là "thuyền trưởng" của cả lá số — hành tinh quyết định cách bạn dẫn dắt đời mình và là chìa khóa để hiểu toàn bộ bản đồ.`,
        ruler.placement ? `${info.name || ruler.name} đặt tại ${ruler.placement.signName}${house ? `, ${house.name} — ${house.title}` : ''}${ruler.placement.retrograde ? ', nghịch hành' : ''}. ${house ? house.psych : ''}` : '',
        sign ? `Đọc kỹ ${info.name || ruler.name} trong ${sign.name}: ${sign.essence}` : '',
      ].filter(Boolean),
    };
  }
  return { dominants: doms, ruler: rulerBlock };
}

/* ── Khía cạnh (aspects) ────────────────────────────────────────────── */

function aspectPhrase(a, ta, b, tb) {
  const pa = PLANETS[a] || pointInfo(a);
  const pb = PLANETS[b] || pointInfo(b);
  const na = pa.name || a, nb = pb.name || b;
  const lead = ta.lead;
  const dynamic = ta.dynamic;
  let synthesis = '';
  if (ta.polarity === 'tension') {
    synthesis = `Năng lượng ${pa.quality || 'của bạn'} va vào nhu cầu ${pb.need || 'khác biệt của bạn'}: đây là nơi bạn dễ phản ứng mạnh nhất, nhưng cũng là động cơ thúc bạn rèn ${pb.quality || 'sự trưởng thành'}.`;
  } else if (ta.polarity === 'flow') {
    synthesis = `Bạn dễ dàng kết hợp ${pa.gift || 'thế mạnh của bạn'} với ${pb.gift || 'thế mạnh kia'}; hãy chủ động đưa tài năng này ra ánh sáng thay vì coi nó là hiển nhiên.`;
  } else if (ta.polarity === 'fusion') {
    synthesis = `${pa.name} và ${pb.name} hòa quyện: ${pa.role || ''} lẫn với ${pb.role || ''}, khiến hai điều này khó tách rời trong tính cách bạn.`;
  } else {
    synthesis = `${pa.name} và ${pb.name} buộc bạn tinh chỉnh: ${pa.need || ''} cần được điều hòa với ${pb.need || ''} bằng ý thức.`;
  }
  return {
    a: a, b: b, aName: na, bName: nb, aGlyph: pa.glyph, bGlyph: pb.glyph,
    type: ta.key, typeName: ta.name, glyph: ta.glyph, color: ta.color, polarity: ta.polarity,
    lead, dynamic, synthesis,
  };
}

export function aspectSection(chart) {
  const aspects = chart.aspects || [];
  const major = aspects.filter((x) => x.major);
  const minor = aspects.filter((x) => !x.major);
  const flows = [], tensions = [], fusions = [], adjusts = [];
  for (const asp of major) {
    const ta = ASPECT_TYPES[asp.type];
    if (!ta) continue;
    const phrase = {
      ...aspectPhrase(asp.a, ta, asp.b, ta),
      orb: asp.orb, applying: asp.applying, orbAllowed: asp.orbAllowed,
      orbLabel: `${asp.orb.toFixed(2)}° (tối đa ${asp.orbAllowed}°)`,
      applyingLabel: asp.applying ? 'đang tụ (applying) — năng lượng còn tăng' : 'đang tán (separating) — năng lượng đã đạt đỉnh',
    };
    if (ta.polarity === 'flow') flows.push(phrase);
    else if (ta.polarity === 'tension') tensions.push(phrase);
    else if (ta.polarity === 'fusion') fusions.push(phrase);
    else adjusts.push(phrase);
  }
  const all = major.map((asp) => {
    const ta = ASPECT_TYPES[asp.type];
    const pa = PLANETS[asp.a] || pointInfo(asp.a);
    const pb = PLANETS[asp.b] || pointInfo(asp.b);
    return {
      ...asp, aName: pa.name || asp.a, bName: pb.name || asp.b, aGlyph: pa.glyph, bGlyph: pb.glyph,
      color: ta ? ta.color : '#aaa', polarity: ta ? ta.polarity : 'adjust',
    };
  });
  return { flows, tensions, fusions, adjusts, all, majorCount: major.length, minorCount: minor.length, minor };
}

/* ── Hình mẫu (patterns) ────────────────────────────────────────────── */

const PATTERN_TEXT = {
  stellium: 'Stellium là một cụm hành tinh cùng cung hoặc cùng nhà: năng lượng bị dồn nén thành cường độ cao, tạo tài năng chuyên sâu nhưng cũng dễ mất cân bằng nếu không có lối thoát khác.',
  grandTrine: 'Đại tam giác là một vòng năng lượng khép kín cực kỳ thuận lợi: tài năng đến tự nhiên, nhưng điều dễ xảy ra là bạn xem nhẹ nó và không phát huy hết tiềm năng vì thiếu ma sát thúc đẩy.',
  tSquare: 'T-square là cấu hình căng thẳng tạo động lực mạnh: một hành tinh đỉnh hứng trọn áp lực của hai đầu đối lập — đây thường là nơi bạn hành động nhiều nhất và cũng là điểm dễ bùng nổ nhất.',
  grandCross: 'Đại Thập Tự là cấu hình hiếm và dữ dội: bốn hành tinh chia thành hai trục đối lập, đòi hỏi bạn liên tục cân bằng nhiều sức ép cùng lúc. Ai mang cấu hình này thường trưởng thành qua khủng hoảng và có sức bền phi thường.',
  yod: 'Yod là "ngón tay của Chúa" trong chiêm tinh: hai hành tinh lục hợp cùng trỏ về một đỉnh bất hài hòa — một sứ mệnh đặc biệt, thường đi kèm cảm giác mình phải làm điều gì đó rất cụ thể trong đời.',
};
const PATTERN_LABEL = {
  stellium: 'Stellium — cụm năng lượng tập trung',
  grandTrine: 'Đại tam giác — dòng chảy tự nhiên',
  tSquare: 'T-square — cấu hình thúc đẩy',
  grandCross: 'Đại Thập Tự — bốn trục căng thẳng',
  yod: 'Yod — sứ mệnh đặc biệt',
};

export function patternSection(chart) {
  return (chart.patterns || []).map((p) => ({
    ...p,
    typeLabel: PATTERN_LABEL[p.type] || p.type,
    text: PATTERN_TEXT[p.type] || '',
    pointInfos: (p.points || []).map((k) => {
      const info = PLANETS[k] || pointInfo(k);
      return { key: k, name: info.name || k, glyph: info.glyph || '•', color: info.color || '#e8c37a' };
    }),
  }));
}

/* ── Điểm mạnh, thách thức & lời khuyên ────────────────────────────── */

export function strengthsAndChallenges(chart, aspect) {
  const strengths = [];
  const challenges = [];

  for (const f of aspect.flows.slice(0, 4)) {
    const ta = ASPECT_TYPES[f.type];
    strengths.push({
      title: `${f.aName} ${ta.glyph} ${f.bName} — ${ta.lead}`,
      text: f.synthesis,
    });
  }
  for (const f of aspect.fusions.slice(0, 3)) {
    const ta = ASPECT_TYPES[f.type];
    strengths.push({
      title: `${f.aName} ${ta.glyph} ${f.bName} — ${ta.lead}`,
      text: f.synthesis,
    });
  }
  for (const d of (chart.dominants || []).slice(0, 3)) {
    const info = PLANETS[d.key] || pointInfo(d.key);
    const sign = chart.points[d.key] ? SIGN_BY_KEY[chart.points[d.key].signKey] : null;
    strengths.push({
      title: `${info.name} là hành tinh chủ đạo (điểm ${d.score})`,
      text: `Lý do: ${d.reasons.join(', ')}. ${sign ? sign.essence : ''} Đây là nguồn năng lượng bạn có thể gọi ra bất cứ lúc nào.`,
    });
  }

  for (const f of aspect.tensions.slice(0, 5)) {
    const ta = ASPECT_TYPES[f.type];
    challenges.push({
      title: `${f.aName} ${ta.glyph} ${f.bName} — ${ta.lead}`,
      text: f.synthesis,
    });
  }
  for (const f of aspect.adjusts.slice(0, 2)) {
    const ta = ASPECT_TYPES[f.type];
    challenges.push({
      title: `${f.aName} ${ta.glyph} ${f.bName} — ${ta.lead}`,
      text: f.synthesis,
    });
  }
  const sat = chart.points.saturn;
  if (sat) {
    const sign = SIGN_BY_KEY[sat.signKey];
    challenges.push({
      title: `Sao Thổ trong ${sat.signName} · Nhà ${sat.house} — bài học lớn`,
      text: `Sao Thổ chỉ nơi bạn phải trưởng thành qua thử thách: ${sign ? sign.texts.saturn : ''} Khi bản đồ có Sao Thổ nổi bật, sự chậm rãi ban đầu không phải bất lợi — đó là cách bạn xây nền móng không ai lay chuyển được.`,
    });
  }
  return { strengths, challenges };
}

export function growthAdvice(chart, elements, modes, aspect) {
  const advice = [];
  const weakestEl = elements.weakest;
  if (weakestEl) {
    advice.push({
      title: `Nuôi dưỡng nguyên tố ${weakestEl.name} (${pctText(weakestEl.pct)})`,
      text: `${weakestEl.title}. Bạn cần ${weakestEl.need}. Cách thực hành: chủ động đưa vào lịch sống những hoạt động mang chất ${weakestEl.name.toLowerCase()} — ${elementPractice(weakestEl.key)}.`,
    });
  }
  const weakestMode = modes.weakest;
  if (weakestMode && weakestMode.pct < 25) {
    advice.push({
      title: `Rèn phẩm chất ${weakestMode.name.toLowerCase()} (${pctText(weakestMode.pct)})`,
      text: weakestMode.text,
    });
  }
  const nn = chart.points.northNode;
  if (nn) {
    const sign = SIGN_BY_KEY[nn.signKey];
    const house = HOUSE_BY_NUMBER[nn.house];
    advice.push({
      title: `Bước theo Bắc Giao Điểm: ${nn.signName} · Nhà ${nn.house}`,
      text: `${sign ? sign.node : ''}${house ? ` Lĩnh vực hành động: ${house.title.toLowerCase()} — ${house.keywords.join(', ')}.` : ''} Mỗi khi bạn chọn hướng này thay vì quán tính cũ, bạn đang đi đúng con đường trưởng thành.`,
    });
  }
  const sat = chart.points.saturn;
  if (sat) {
    const house = HOUSE_BY_NUMBER[sat.house];
    advice.push({
      title: `Bài học Sao Thổ: kiên nhẫn với ${house ? house.title.toLowerCase() : 'cấu trúc'}`,
      text: `${sat.signName} · Nhà ${sat.house}${house ? ` (${house.title})` : ''}: ${house ? house.psych : ''} Thành tựu bền vững ở lĩnh vực này đến sau tuổi 29–30, khi bạn đã học xong những bài học nền tảng.`,
    });
  }
  const moon = chart.points.moon;
  if (moon) {
    const sign = SIGN_BY_KEY[moon.signKey];
    advice.push({
      title: `Chăm sóc nội tâm theo Mặt Trăng ${moon.signName}`,
      text: `${sign ? sign.texts.moon : ''} Khi căng thẳng, hãy quay về nhu cầu an toàn này thay vì chống lại nó.`,
    });
  }
  if (aspect.flows.length + aspect.fusions.length >= 6) {
    advice.push({
      title: 'Đưa tài năng ra ánh sáng',
      text: `Bản đồ có ${aspect.flows.length + aspect.fusions.length} khía cạnh hài hòa/hòa quyện — nguồn tài năng dồi dào. Rủi ro là bạn xem chúng là hiển nhiên. Hãy chọn một khía cạnh mạnh nhất và biến nó thành kỹ năng có kỷ luật, thay vì rải mỏng.`,
    });
  }
  return advice;
}

function elementPractice(key) {
  switch (key) {
    case 'fire': return 'vận động thể chất cường độ cao, dám khởi xướng, nói to điều mình muốn, đặt mục tiêu ngắn hạn có hành động ngay';
    case 'earth': return 'kỷ luật thói quen hằng ngày, quản lý tiền rõ ràng, làm việc với vật chất (nấu ăn, trồng cây, thể hình), hoàn tất việc đã bắt đầu';
    case 'air': return 'viết nhật ký, đọc sách, tranh luận lành mạnh, học ngoại ngữ, mở rộng mạng lưới quan hệ, nhìn sự việc từ góc của người khác';
    case 'water': return 'thiền, viết cảm xúc, âm nhạc, ở gần nước, trò chuyện sâu với người tin cậy, cho phép mình cảm nhận trước khi phân tích';
    default: return '';
  }
}

/* ── Tổng hợp toàn bộ ───────────────────────────────────────────────── */

export function buildInterpretation(chart) {
  const elements = elementBalance(chart);
  const modes = modeBalance(chart);
  const polarities = polarityBalance(chart);
  const hemispheres = hemisphereBalance(chart);
  const planets = planetBlocks(chart);
  const deep = deepBlocks(chart);
  const dom = dominantSection(chart);
  const aspect = aspectSection(chart);
  const patterns = patternSection(chart);
  const sc = strengthsAndChallenges(chart, aspect);
  const advice = growthAdvice(chart, elements, modes, aspect);

  return {
    summary: sunMoonSummary(chart),
    bigThree: bigThree(chart),
    elements, modes, polarities, hemispheres,
    planets, deep, dominants: dom.dominants, ruler: dom.ruler,
    aspect, patterns, strengths: sc.strengths, challenges: sc.challenges, advice,
    meta: chart.meta,
  };
}

export function aspectLabel(asp) {
  const pa = PLANETS[asp.a] || pointInfo(asp.a);
  const pb = PLANETS[asp.b] || pointInfo(asp.b);
  const ta = ASPECT_TYPES[asp.type];
  return `${pa.name || asp.a} ${ta ? ta.name.toLowerCase() : asp.type} ${pb.name || asp.b}`;
}
