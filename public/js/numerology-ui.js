// Giao diện Nhân số học: nhập họ tên + ngày sinh → 6 con số cốt lõi + giải nghĩa + bảng chữ cái.

import { numerologyOf, NUMBER_MEANINGS, NUMBER_LABEL, CORE_KEYS, LETTER_VALUE, VOWELS, MASTER_NUMBERS, normalizeName } from './data/numerology.js';
import { h } from './ui.js';

function meaningOf(value) {
  return NUMBER_MEANINGS[value] || NUMBER_MEANINGS[1];
}

function numberCard(key, label, desc, numObj, extra) {
  if (!numObj) return null;
  const v = numObj.value;
  const m = meaningOf(v);
  const master = MASTER_NUMBERS.has(v);
  return h('div', { class: `num-card${master ? ' master' : ''}` },
    h('div', { class: 'num-top' },
      h('div', { class: 'num-big' }, String(v)),
      h('div', { class: 'num-title-wrap' },
        h('div', { class: 'num-label' }, label),
        h('div', { class: 'num-en' }, CORE_KEYS.find((c) => c.key === key)?.en || ''),
        master ? h('span', { class: 'badge badge-gold' }, 'Số Bậc Thầy') : null
      )
    ),
    h('div', { class: 'num-archetype' }, `${m.title} · ${m.archetype}`),
    h('p', { class: 'num-desc small muted' }, desc),
    h('p', { class: 'num-essence' }, m.essence),
    extra ? h('div', { class: 'num-extra small muted' }, extra) : null
  );
}

export function createNumerologyUI() {
  let defaults = { name: '', date: '' };
  let result = null;
  const root = h('div', { class: 'numerology-ui' });

  function compute() {
    const nameInput = root.querySelector('#num-name');
    const dateInput = root.querySelector('#num-date');
    const yearInput = root.querySelector('#num-year');
    const name = nameInput.value.trim();
    const date = dateInput.value;
    const year = Number(yearInput.value) || new Date().getFullYear();
    const clean = normalizeName(name);
    if (!clean) {
      root.querySelector('.num-error').textContent = 'Nhập họ tên (có dấu hoặc không dấu đều được) để quy đổi chữ cái.';
      return;
    }
    result = { numerology: numerologyOf(name, date || null, year), name, date, year, clean };
    root.querySelector('.num-error').textContent = '';
    renderResult();
  }

  function renderResult() {
    const holder = root.querySelector('.num-result');
    holder.innerHTML = '';
    if (!result) return;
    const { numerology: n, name, date, year, clean } = result;
    const coreCards = [
      numberCard('lifePath', 'Đường Đời', CORE_KEYS[0].desc, n.lifePath, n.lifePath ? `Ngày ${n.lifePath.parts.day} + Tháng ${n.lifePath.parts.month} + Năm ${n.lifePath.parts.year} → ${n.lifePath.value}` : null),
      numberCard('expression', 'Sứ Mệnh', CORE_KEYS[1].desc, n.expression, `Tổng ${n.expression.raw} → ${n.expression.value}`),
      numberCard('soulUrge', 'Linh Hồn', CORE_KEYS[2].desc, n.soulUrge, `Tổng nguyên âm ${n.soulUrge.raw} → ${n.soulUrge.value}`),
      numberCard('personality', 'Nhân Cách', CORE_KEYS[3].desc, n.personality, `Tổng phụ âm ${n.personality.raw} → ${n.personality.value}`),
      n.birthday ? numberCard('birthday', 'Ngày Sinh', CORE_KEYS[4].desc, n.birthday) : null,
      n.personalYear ? numberCard('personalYear', 'Năm Cá Nhân', CORE_KEYS[5].desc, n.personalYear, `Năm ${year} · ngày + tháng + ${year}`) : null,
    ].filter(Boolean);

    holder.appendChild(h('div', { class: 'section-head sm' },
      h('h4', {}, 'Sáu con số cốt lõi'),
      h('p', { class: 'muted small' }, `Họ tên chuẩn hóa: “${clean || '—'}” (${n.letterCount} chữ cái)${date ? ` · Ngày sinh ${date.split('-').reverse().join('/')}` : ' · chưa nhập ngày sinh — bỏ trống Đường Đời, Ngày Sinh, Năm Cá Nhân'}`)
    ));
    holder.appendChild(h('div', { class: 'num-grid' }, coreCards));

    // Chi tiết từng con số (bỏ trùng lặp giá trị)
    const seen = new Set();
    const details = [];
    const entries = [
      ['lifePath', n.lifePath], ['expression', n.expression], ['soulUrge', n.soulUrge],
      ['personality', n.personality], ['birthday', n.birthday], ['personalYear', n.personalYear],
    ];
    for (const [key, obj] of entries) {
      if (!obj || seen.has(obj.value)) continue;
      seen.add(obj.value);
      const m = meaningOf(obj.value);
      const label = CORE_KEYS.find((c) => c.key === key).label;
      details.push(h('details', { class: 'acc', open: key === 'lifePath' || key === 'expression' },
        h('summary', {},
          h('span', { class: 'acc-num' }, String(obj.value)),
          h('span', { class: 'acc-title' }, `${label} — ${m.title}`),
          h('span', { class: 'acc-tag' }, m.archetype)
        ),
        h('div', { class: 'acc-body' },
          h('p', {}, m.essence),
          h('div', { class: 'trip' },
            h('div', { class: 'trip-col good' }, h('h5', {}, 'Điểm mạnh'), h('ul', {}, m.strengths.map((s) => h('li', {}, s)))),
            h('div', { class: 'trip-col shadow' }, h('h5', {}, 'Bóng tối cần thấy'), h('ul', {}, m.shadows.map((s) => h('li', {}, s)))),
            h('div', { class: 'trip-col' }, h('h5', {}, 'Tình yêu & sự nghiệp'), h('p', {}, m.love), h('p', {}, m.career))
          ),
          h('div', { class: 'advice-line' }, h('span', { class: 'glyph gold' }, '✦'), ' ', m.advice)
        )
      ));
    }
    holder.appendChild(h('div', { class: 'section-head sm' }, h('h4', {}, 'Giải nghĩa chi tiết')));
    holder.appendChild(h('div', { class: 'acc-list' }, details));

    // Bảng chữ cái
    const letterRow = n.letters.map((l) => h('span', {
      class: `letter-cell${l.vowel ? ' vowel' : ''}`,
      title: `${l.ch} = ${l.value}${l.vowel ? ' (nguyên âm)' : ' (phụ âm)'}`,
    }, h('span', { class: 'lc-ch' }, l.ch), h('span', { class: 'lc-val' }, String(l.value))));
    holder.appendChild(h('div', { class: 'letter-panel card' },
      h('div', { class: 'section-head sm' }, h('h4', {}, 'Bảng quy đổi chữ cái'),
        h('p', { class: 'muted small' }, 'Pythagoras: A=1 … I=9, J=1 … R=9, S=1 … Z=8. Nguyên âm A, E, I, O, U, Y (Y tính là nguyên âm). Dấu tiếng Việt được bỏ trước khi quy đổi (đ → d).')),
      h('div', { class: 'letter-grid' }, letterRow)
    ));
  }

  function render() {
    root.innerHTML = '';
    root.appendChild(h('div', { class: 'card panel-head' },
      h('h3', { class: 'panel-title' }, 'Nhân số học — Pythagoras'),
      h('p', { class: 'panel-sub' }, 'Sáu con số cốt lõi từ họ tên và ngày sinh, diễn giải như một tấm gương về tính cách, động lực và chu kỳ. Con số là biểu tượng tham khảo, không phải định mệnh cố định.')
    ));

    const nameInput = h('input', { id: 'num-name', type: 'text', class: 'input', placeholder: 'VD: Nguyễn Minh Anh', autocomplete: 'name', value: defaults.name || '' });
    const dateInput = h('input', { id: 'num-date', type: 'date', class: 'input', value: defaults.date || '' });
    const yearInput = h('input', { id: 'num-year', type: 'number', class: 'input', min: 1900, max: 2200, value: String(new Date().getFullYear()) });

    const form = h('form', { class: 'num-form card', onSubmit: (e) => { e.preventDefault(); compute(); } },
      h('div', { class: 'form-row three' },
        h('label', { class: 'field grow' }, h('span', { class: 'field-label' }, 'Họ và tên'), nameInput),
        h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Ngày sinh'), dateInput),
        h('label', { class: 'field narrow' }, h('span', { class: 'field-label' }, 'Năm tham chiếu'), yearInput)
      ),
      h('div', { class: 'form-actions' },
        h('button', { type: 'submit', class: 'btn btn-primary' }, 'Tính nhân số'),
        h('span', { class: 'num-error form-error', role: 'alert' }, '')
      )
    );
    root.appendChild(form);
    const holder = h('div', { class: 'num-result' });
    root.appendChild(holder);
    renderResult();
  }

  render();
  return {
    el: root,
    setDefaults({ name, date }) {
      defaults = { name: name || '', date: date || '' };
      const ni = root.querySelector('#num-name');
      const di = root.querySelector('#num-date');
      if (ni && !ni.value) ni.value = defaults.name;
      if (di && !di.value) di.value = defaults.date;
    },
    prefill({ name, date }) {
      defaults = { name: name || '', date: date || '' };
      const ni = root.querySelector('#num-name');
      const di = root.querySelector('#num-date');
      if (ni) ni.value = defaults.name;
      if (di) di.value = defaults.date;
      if (ni && ni.value) compute();
    },
  };
}
