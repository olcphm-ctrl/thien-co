'use strict';

/**
 * Shared astronomical / astrological constants for the backend.
 * Frontend keeps its own copy of glyphs and VI labels in public/js/astro-constants.js.
 */

const SIGNS = [
  { key: 'aries',       vi: 'Bạch Dương', en: 'Aries',       glyph: '♈', element: 'fire',  mode: 'cardinal', polarity: 'yang', ruler: 'mars',    coRuler: null },
  { key: 'taurus',      vi: 'Kim Ngưu',   en: 'Taurus',      glyph: '♉', element: 'earth', mode: 'fixed',    polarity: 'yin',  ruler: 'venus',   coRuler: null },
  { key: 'gemini',      vi: 'Song Tử',    en: 'Gemini',      glyph: '♊', element: 'air',   mode: 'mutable',  polarity: 'yang', ruler: 'mercury', coRuler: null },
  { key: 'cancer',      vi: 'Cự Giải',    en: 'Cancer',      glyph: '♋', element: 'water', mode: 'cardinal', polarity: 'yin',  ruler: 'moon',    coRuler: null },
  { key: 'leo',         vi: 'Sư Tử',      en: 'Leo',         glyph: '♌', element: 'fire',  mode: 'fixed',    polarity: 'yang', ruler: 'sun',     coRuler: null },
  { key: 'virgo',       vi: 'Xử Nữ',      en: 'Virgo',       glyph: '♍', element: 'earth', mode: 'mutable',  polarity: 'yin',  ruler: 'mercury', coRuler: null },
  { key: 'libra',       vi: 'Thiên Bình', en: 'Libra',       glyph: '♎', element: 'air',   mode: 'cardinal', polarity: 'yang', ruler: 'venus',   coRuler: null },
  { key: 'scorpio',     vi: 'Bọ Cạp',     en: 'Scorpio',     glyph: '♏', element: 'water', mode: 'fixed',    polarity: 'yin',  ruler: 'pluto',   coRuler: 'mars' },
  { key: 'sagittarius', vi: 'Nhân Mã',    en: 'Sagittarius', glyph: '♐', element: 'fire',  mode: 'mutable',  polarity: 'yang', ruler: 'jupiter', coRuler: null },
  { key: 'capricorn',   vi: 'Ma Kết',     en: 'Capricorn',   glyph: '♑', element: 'earth', mode: 'cardinal', polarity: 'yin',  ruler: 'saturn',  coRuler: null },
  { key: 'aquarius',    vi: 'Bảo Bình',   en: 'Aquarius',    glyph: '♒', element: 'air',   mode: 'fixed',    polarity: 'yang', ruler: 'uranus',  coRuler: 'saturn' },
  { key: 'pisces',      vi: 'Song Ngư',   en: 'Pisces',      glyph: '♓', element: 'water', mode: 'mutable',  polarity: 'yin',  ruler: 'neptune', coRuler: 'jupiter' },
];

/** Essential dignity tables (traditional rulership/exaltation + triplicity not used). */
const DIGNITY = {
  domicile: {
    sun: ['leo'], moon: ['cancer'], mercury: ['gemini', 'virgo'], venus: ['taurus', 'libra'],
    mars: ['aries', 'scorpio'], jupiter: ['sagittarius', 'pisces'], saturn: ['capricorn', 'aquarius'],
    uranus: ['aquarius'], neptune: ['pisces'], pluto: ['scorpio'],
  },
  exaltation: {
    sun: ['aries'], moon: ['taurus'], mercury: ['virgo'], venus: ['pisces'],
    mars: ['capricorn'], jupiter: ['cancer'], saturn: ['libra'],
    uranus: [], neptune: [], pluto: [],
  },
  detriment: {
    sun: ['aquarius'], moon: ['capricorn'], mercury: ['sagittarius', 'pisces'], venus: ['scorpio', 'aries'],
    mars: ['taurus', 'libra'], jupiter: ['gemini', 'virgo'], saturn: ['cancer', 'leo'],
    uranus: ['leo'], neptune: ['virgo'], pluto: ['taurus'],
  },
  fall: {
    sun: ['libra'], moon: ['scorpio'], mercury: ['pisces'], venus: ['virgo'],
    mars: ['cancer'], jupiter: ['capricorn'], saturn: ['aries'],
    uranus: [], neptune: [], pluto: [],
  },
};

/** Point definitions: Swiss Ephemeris body ids are resolved in astro.js from sweph.constants. */
const POINT_DEFS = [
  { key: 'sun',       constName: 'SE_SUN',        vi: 'Mặt Trời',      glyph: '☉', group: 'luminary' },
  { key: 'moon',      constName: 'SE_MOON',       vi: 'Mặt Trăng',     glyph: '☽', group: 'luminary' },
  { key: 'mercury',   constName: 'SE_MERCURY',    vi: 'Sao Thủy',      glyph: '☿', group: 'personal' },
  { key: 'venus',     constName: 'SE_VENUS',      vi: 'Sao Kim',       glyph: '♀', group: 'personal' },
  { key: 'mars',      constName: 'SE_MARS',       vi: 'Sao Hỏa',       glyph: '♂', group: 'personal' },
  { key: 'jupiter',   constName: 'SE_JUPITER',    vi: 'Sao Mộc',       glyph: '♃', group: 'social' },
  { key: 'saturn',    constName: 'SE_SATURN',     vi: 'Sao Thổ',       glyph: '♄', group: 'social' },
  { key: 'uranus',    constName: 'SE_URANUS',     vi: 'Sao Thiên Vương', glyph: '♅', group: 'outer' },
  { key: 'neptune',   constName: 'SE_NEPTUNE',    vi: 'Sao Hải Vương', glyph: '♆', group: 'outer' },
  { key: 'pluto',     constName: 'SE_PLUTO',      vi: 'Sao Diêm Vương', glyph: '♇', group: 'outer' },
  { key: 'chiron',    constName: 'SE_CHIRON',     vi: 'Chiron',        glyph: '⚷', group: 'asteroid' },
  { key: 'northNode', constName: 'SE_TRUE_NODE',  vi: 'Bắc Giao Điểm', glyph: '☊', group: 'node' },
  { key: 'lilith',    constName: 'SE_MEAN_APOG',  vi: 'Lilith',        glyph: '⚸', group: 'point' },
];

const HOUSE_SYSTEMS = {
  P: 'Placidus',
  K: 'Koch',
  W: 'Whole Sign',
  E: 'Equal',
  R: 'Regiomontanus',
  C: 'Campanus',
  O: 'Porphyry',
};

/** Aspect table. `orb` is the base orb in degrees for two planets; see orbFor(). */
const ASPECTS = [
  { key: 'conjunction',    vi: 'Hợp',              glyph: '☌', angle: 0,   orb: 8,   major: true  },
  { key: 'opposition',     vi: 'Xung đối',          glyph: '☍', angle: 180, orb: 8,   major: true  },
  { key: 'trine',          vi: 'Tam hợp',           glyph: '△', angle: 120, orb: 7,   major: true  },
  { key: 'square',         vi: 'Vuông góc',         glyph: '□', angle: 90,  orb: 7,   major: true  },
  { key: 'sextile',        vi: 'Lục hợp',           glyph: '✶', angle: 60,  orb: 5,   major: true  },
  { key: 'quincunx',       vi: 'Bất hài hòa',       glyph: '⚻', angle: 150, orb: 3,   major: false },
  { key: 'semisextile',    vi: 'Bán lục hợp',       glyph: '⚺', angle: 30,  orb: 2.5, major: false },
  { key: 'semisquare',     vi: 'Bán vuông góc',     glyph: '∠', angle: 45,  orb: 2,   major: false },
  { key: 'sesquisquare',   vi: 'Vuông góc 135°',    glyph: '⚼', angle: 135, orb: 2,   major: false },
];

const ELEMENT_VI = { fire: 'Lửa', earth: 'Đất', air: 'Khí', water: 'Nước' };
const MODE_VI = { cardinal: 'Khởi tạo', fixed: 'Cố định', mutable: 'Linh hoạt' };

module.exports = { SIGNS, DIGNITY, POINT_DEFS, HOUSE_SYSTEMS, ASPECTS, ELEMENT_VI, MODE_VI };
