// Giao diện Tarot: chọn kiểu trải, xào & rút bằng crypto.getRandomValues, hiển thị lá + luận giải.

import { TAROT, SPREADS, SUITS, RANKS } from './data/tarot.js';
import { h, svgEl, roman, glyphSpan } from './ui.js';

function randomInt(max) {
  if (max <= 0) return 0;
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  let x;
  do { crypto.getRandomValues(buf); x = buf[0]; } while (x >= limit);
  return x % max;
}

function shuffledIndices(n) {
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const REVERSED_CHANCE = 32; // % — xác suất lá ngược

export function drawSpread(spreadKey) {
  const spread = SPREADS[spreadKey] || SPREADS.one;
  const idx = shuffledIndices(TAROT.length);
  return spread.positions.map((position, i) => {
    const card = TAROT[idx[i]];
    return { card, reversed: randomInt(100) < REVERSED_CHANCE, position, index: idx[i] };
  });
}

function suitArt(suit) {
  const color = SUITS[suit].color;
  let svg;
  if (suit === 'wands') {
    svg = `<svg viewBox="0 0 64 64" width="72" height="72" aria-hidden="true"><g fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M17 48 L45 15"/><path d="M34 26 q-1-9 8-12 q2 8-8 12z" fill="${color}" fill-opacity="0.35"/><path d="M41 18 q7-5 12-1 q-5 5-12 1z" fill="${color}" fill-opacity="0.35"/></g></svg>`;
  } else if (suit === 'cups') {
    svg = `<svg viewBox="0 0 64 64" width="72" height="72" aria-hidden="true"><g fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M17 13 h30 v9 a15 15 0 0 1-30 0z"/><path d="M32 37 v14M22 51 h20"/><path d="M25 13 q7 8 14 0" stroke-opacity="0.5"/></g></svg>`;
  } else if (suit === 'swords') {
    svg = `<svg viewBox="0 0 64 64" width="72" height="72" aria-hidden="true"><g fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M32 5 l7 10 v23 h-14 v-23z"/><path d="M20 38 h24M32 38 v18M27 56 h10"/></g></svg>`;
  } else {
    svg = `<svg viewBox="0 0 64 64" width="72" height="72" aria-hidden="true"><path d="M32 6 L38.5 23.5 L57 24.5 L42.5 36 L47.5 55 L32 45 L16.5 55 L21.5 36 L7 24.5 L25.5 23.5 Z" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="3" stroke-linejoin="round"/></svg>`;
  }
  return svg;
}

function majorArt(card) {
  const color = '#e8c37a';
  const rays = [];
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const long = i % 3 === 0;
    const r1 = 17, r2 = long ? 28 : 23;
    rays.push(`<line x1="${32 + r1 * Math.cos(a)}" y1="${32 + r1 * Math.sin(a)}" x2="${32 + r2 * Math.cos(a)}" y2="${32 + r2 * Math.sin(a)}"/>`);
  }
  const glyphMap = {
    0: '✦', 1: '☿', 2: '☽', 3: '♀', 4: '♂', 5: '♃', 6: '♄', 7: '♅', 8: '♆', 9: '♇',
    10: '⚙', 11: '⚖', 12: '⇅', 13: '☠', 14: '⚗', 15: '⛓', 16: '⚡', 17: '✧', 18: '☾', 19: '☀',
    20: '⚖', 21: '◎',
  };
  const g = glyphMap[card.num] || '✦';
  return `<svg viewBox="0 0 64 64" width="88" height="88" aria-hidden="true">
    <g stroke="${color}" stroke-width="1.6" stroke-linecap="round" opacity="0.85">${rays.join('')}</g>
    <circle cx="32" cy="32" r="14" fill="rgba(232,195,122,0.08)" stroke="${color}" stroke-width="2"/>
    <text x="32" y="33" text-anchor="middle" dominant-baseline="central" font-size="17" fill="${color}" font-family="'Segoe UI Symbol','Apple Symbols',sans-serif">${g}</text>
  </svg>`;
}

function cardFace(draw) {
  const { card, reversed } = draw;
  const color = card.arcana === 'major' ? '#e8c37a' : SUITS[card.suit].color;
  const topLabel = card.arcana === 'major' ? roman(card.num) || '0' : card.rankName;
  const bottomGlyph = card.arcana === 'major' ? '✦' : ({ wands: '🜍', cups: '♁', swords: '⚔', pentacles: '✪' }[card.suit] || '✦');
  const art = card.arcana === 'major'
    ? majorArt(card)
    : `<div class="tarot-pips" data-n="${Math.min(card.num, 10)}">${Array.from({ length: Math.min(card.num, 10) }, () => `<span class="pip">${suitArt(card.suit)}</span>`).join('')}</div>`;
  const face = h('div', { class: 'tarot-face', 'aria-hidden': 'true' },
    h('div', { class: 'tarot-frame', style: { '--card-color': color } },
      h('div', { class: 'tarot-corner top' }, topLabel),
      h('div', { class: 'tarot-corner bottom' }, bottomGlyph),
      h('div', { class: card.arcana === 'major' ? 'tarot-art major' : 'tarot-art minor' }, h('div', { class: 'art-inner', html: art })),
      h('div', { class: 'tarot-caption' }, card.name.toUpperCase()),
    )
  );
  return h('div', {
    class: `tarot-card${reversed ? ' reversed' : ''}`,
    style: { '--card-color': color },
    role: 'img',
    'aria-label': `${card.name}${reversed ? ' (ngược)' : ' (xuôi)'}`,
  }, face);
}

function interpretDraw(draw) {
  const { card, reversed } = draw;
  const meaning = reversed ? card.reversed : card.upright;
  const keys = meaning.keys || [];
  return {
    keys: Array.isArray(keys) ? keys : String(keys).split(/[,·]/).map((s) => s.trim()).filter(Boolean),
    text: meaning.text || '',
  };
}

function synthesize(draws) {
  const n = draws.length;
  const majors = draws.filter((d) => d.card.arcana === 'major');
  const rev = draws.filter((d) => d.reversed);
  const suitCount = {};
  for (const d of draws) if (d.card.suit) suitCount[d.card.suit] = (suitCount[d.card.suit] || 0) + 1;
  const dominantSuit = Object.entries(suitCount).sort((a, b) => b[1] - a[1])[0];
  const parts = [];
  if (n === 1) {
    const d = draws[0];
    parts.push(`Lá ${d.card.name}${d.reversed ? ' (ngược)' : ''} là thông điệp trọng tâm cho lúc này: ${interpretDraw(d).text.split('.')[0]}.`);
  } else {
    if (majors.length > n / 2) {
      parts.push(`${majors.length}/${n} lá thuộc Ẩn chính — câu hỏi của bạn đang chạm vào một bước ngoặt lớn của đời sống, không chỉ là chuyện vụn vặt thường ngày.`);
    } else if (majors.length === 0) {
      parts.push(`Không có lá Ẩn chính nào: câu trả lời nằm ở những hành động cụ thể hằng ngày hơn là biến cố định mệnh.`);
    } else {
      parts.push(`${majors.length}/${n} lá Ẩn chính: vừa có lớp nghĩa lớn (định hướng dài hạn) vừa có lớp nghĩa thực hành (việc cần làm ngay).`);
    }
    if (dominantSuit) {
      const s = SUITS[dominantSuit[0]];
      parts.push(`Chất ${s.name} (${s.element}) nổi trội với ${dominantSuit[1]} lá — năng lượng chủ đạo: ${s.theme}.`);
    }
    if (rev.length === n) {
      parts.push(`Toàn bộ lá đều ngược: năng lượng đang bị kẹt hoặc hướng vào bên trong — đây là lời mời nhìn lại chỗ bạn đang tự chặn mình.`);
    } else if (rev.length > n / 2) {
      parts.push(`${rev.length}/${n} lá ngược: nhiều năng lượng đang bị trì hoãn hoặc xử lý ngầm; tiến trình thật có thể diễn ra trong nội tâm trước khi lộ ra bên ngoài.`);
    } else if (rev.length === 0) {
      parts.push(`Tất cả lá xuôi: dòng chảy tương đối thông suốt, bạn đang thuận với hướng phát triển hiện tại.`);
    }
  }
  return parts.join(' ');
}

export function createTarotUI() {
  const state = { spread: 'three', draws: null };
  const root = h('div', { class: 'tarot-ui' });

  function render() {
        root.innerHTML = '';
    const spread = SPREADS[state.spread];

    root.appendChild(h('div', { class: 'card panel-head' },
      h('h3', { class: 'panel-title' }, 'Tarot — 78 lá theo truyền thống Rider–Waite–Smith'),
      h('p', { class: 'panel-sub' }, 'Rút bài bằng bộ sinh số ngẫu nhiên mật mã (crypto.getRandomValues), không lưu ván trước. Giải nghĩa là biểu tượng tham khảo để tự soi chiếu — không phải lời tiên tri tuyệt đối.')
    ));

    // Chọn kiểu trải
    const pills = h('div', { class: 'pill-row', role: 'tablist', 'aria-label': 'Kiểu trải bài' });
    for (const s of Object.values(SPREADS)) {
      const btn = h('button', {
        type: 'button',
        class: `pill${state.spread === s.key ? ' active' : ''}`,
        role: 'tab', 'aria-selected': String(state.spread === s.key),
        onClick: () => { state.spread = s.key; state.draws = null; render(); },
      }, `${s.name}`, h('span', { class: 'pill-count' }, `${s.count} lá`));
      pills.appendChild(btn);
    }
    root.appendChild(pills);

    const drawBtn = h('button', {
      type: 'button', class: 'btn btn-primary btn-draw',
      onClick: () => {
        state.draws = drawSpread(state.spread);
        render();
        const el = root.querySelector('.tarot-result');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
    }, state.draws ? 'Xào lại & rút bộ mới' : `Xào bài & rút ${spread.count} lá`);
    root.appendChild(h('div', { class: 'draw-bar' }, drawBtn,
      h('span', { class: 'muted small' }, `Xác suất lá ngược ${REVERSED_CHANCE}% · bộ bài ${TAROT.length} lá`)
    ));

    const result = h('div', { class: 'tarot-result' });
    if (!state.draws) {
      const backs = spread.count;
      const backRow = h('div', { class: `tarot-grid grid-${Math.min(backs, 5)}` });
      for (let i = 0; i < backs; i++) {
        backRow.appendChild(h('div', { class: 'tarot-card back', 'aria-hidden': 'true' },
          h('div', { class: 'tarot-face' }, h('div', { class: 'tarot-frame back-frame' },
            h('div', { class: 'back-star' }, '✦'),
            h('div', { class: 'back-ring' }),
            h('div', { class: 'back-label' }, 'THIÊN CƠ')
          ))
        ));
      }
      result.appendChild(h('div', { class: 'tarot-placeholder' },
        backRow,
        h('p', { class: 'muted center' }, `Sẵn sàng trải ${spread.count} lá: ${spread.positions.join(' · ')}`)
      ));
    } else {
      // Bố cục: hàng lá bài + bảng giải nghĩa
      const cardsRow = h('div', { class: `tarot-grid grid-${Math.min(state.draws.length, 5)}` });
      const readingsRow = h('div', { class: `tarot-read-grid cols-${Math.min(state.draws.length, 5)}` });
      state.draws.forEach((d, i) => {
        const meaning = interpretDraw(d);
        const slot = h('div', { class: 'tarot-slot' },
          cardFace(d),
          h('div', { class: 'tarot-slot-label' },
            h('span', { class: 'pos-num' }, String(i + 1)),
            d.position
          ),
          h('div', { class: `orient-tag ${d.reversed ? 'rev' : 'up'}` }, d.reversed ? 'Ngược ↺' : 'Xuôi ↑'),
          h('div', { class: 'tarot-name' }, d.card.name),
          h('div', { class: 'tarot-name-en' }, d.card.nameEn + (d.card.arcana === 'major' ? ' · Ẩn chính' : ` · ${SUITS[d.card.suit].name}`))
        );
        cardsRow.appendChild(slot);

        readingsRow.appendChild(h('article', { class: `tarot-reading${d.reversed ? ' is-reversed' : ''}`, style: { '--card-color': d.reversed ? '#ff9ab5' : (d.card.arcana === 'major' ? '#e8c37a' : SUITS[d.card.suit].color) } },
          h('div', { class: 'tr-pos' }, `${i + 1}. ${d.position}`),
          h('h4', { class: 'tr-name' }, `${d.card.name}${d.reversed ? ' — ngược' : ''}`),
          h('div', { class: 'chip-row' }, meaning.keys.map((k) => h('span', { class: 'chip' }, k))),
          h('p', { class: 'tr-text' }, meaning.text)
        ));
      });
      result.appendChild(cardsRow);
      result.appendChild(h('div', { class: 'synthesis card' },
        h('div', { class: 'synthesis-head' }, h('span', { class: 'glyph gold' }, '✧'), ' Tổng hợp ván bài'),
        h('p', {}, synthesize(state.draws))
      ));
      result.appendChild(readingsRow);
    }
    root.appendChild(result);
  }

  render();
  return { el: root };
}
