// Các loại khía cạnh (aspect) — nhãn, màu vẽ nối, sắc thái tâm lý.

export const ASPECT_TYPES = {
  conjunction: {
    key: 'conjunction', name: 'Hợp', viShort: 'Hợp', glyph: '☌', angle: 0, color: '#e8c37a', polarity: 'fusion',
    lead: 'Hòa quyện', dynamic: 'Hai nguyên mẫu này hòa làm một: chúng thúc đẩy lẫn nhau, khuếch đại lẫn nhau và đôi khi khó tách bạch.',
  },
  opposition: {
    key: 'opposition', name: 'Xung đối', viShort: 'Xung đối', glyph: '☍', angle: 180, color: '#ffb86b', polarity: 'tension',
    lead: 'Căng thẳng đối cực', dynamic: 'Hai đầu của một trục: chúng soi chiếu và kéo bạn về hai phía, đòi hỏi sự cân bằng thay vì chọn một bên.',
  },
  trine: {
    key: 'trine', name: 'Tam hợp', viShort: 'Tam hợp', glyph: '△', angle: 120, color: '#6ee7c8', polarity: 'flow',
    lead: 'Dòng chảy tự nhiên', dynamic: 'Hai nguồn năng lượng cùng chất, nâng đỡ nhau dễ dàng; tài năng có sẵn, nhưng đôi khi bị xem là hiển nhiên mà không phát huy hết.',
  },
  square: {
    key: 'square', name: 'Vuông góc', viShort: 'Vuông góc', glyph: '□', angle: 90, color: '#ff7a90', polarity: 'tension',
    lead: 'Ma sát thúc đẩy', dynamic: 'Hai xung lực lệch pha, cọ xát nhau; sự khó chịu này chính là động cơ tạo ra hành động và trưởng thành.',
  },
  sextile: {
    key: 'sextile', name: 'Lục hợp', viShort: 'Lục hợp', glyph: '✶', angle: 60, color: '#8fe08f', polarity: 'flow',
    lead: 'Cơ hội hợp tác', dynamic: 'Hai phẩm chất bổ trợ nhau và mở ra cơ hội khi bạn chủ động nắm lấy; đây là tiềm năng cần được rèn thành kỹ năng.',
  },
  quincunx: {
    key: 'quincunx', name: 'Bất hài hòa', viShort: 'Bất hòa', glyph: '⚻', angle: 150, color: '#a78bfa', polarity: 'adjust',
    lead: 'Lệch pha cần điều chỉnh', dynamic: 'Hai phẩm chất không hiểu nhau theo bản năng; bạn phải chủ động điều chỉnh thói quen để chúng cùng tồn tại.',
  },
  semisextile: {
    key: 'semisextile', name: 'Bán lục hợp', viShort: 'Bán lục hợp', glyph: '⚺', angle: 30, color: '#9aa6c9', polarity: 'adjust',
    lead: 'Kề cận khác chất', dynamic: 'Hai năng lượng nằm cạnh nhau nhưng khác chất, tạo cảm giác gần mà chưa khớp; cần sự tinh chỉnh nhỏ và bền bỉ.',
  },
  semisquare: {
    key: 'semisquare', name: 'Bán vuông góc', viShort: 'Bán vuông', glyph: '∠', angle: 45, color: '#e09b9b', polarity: 'tension',
    lead: 'Cọ xát nhẹ', dynamic: 'Một ma sát thường trực nhưng ở mức đủ để thúc bạn hành động trước khi vấn đề phình to.',
  },
  sesquisquare: {
    key: 'sesquisquare', name: 'Vuông góc 135°', viShort: 'Vuông 135°', glyph: '⚼', angle: 135, color: '#e09b9b', polarity: 'tension',
    lead: 'Căng thẳng nội tại', dynamic: 'Căng thẳng âm thầm tích tụ đòi hỏi bạn điều chỉnh trước khi nó buộc bạn phải thay đổi.',
  },
};

export const ASPECT_ORDER = ['conjunction', 'opposition', 'trine', 'square', 'sextile', 'quincunx', 'semisextile', 'semisquare', 'sesquisquare'];

export const POLARITY_LABEL = {
  fusion: 'Hòa quyện',
  tension: 'Căng thẳng',
  flow: 'Hài hòa',
  adjust: 'Điều chỉnh',
};

export const POLARITY_COLOR = {
  fusion: '#e8c37a',
  tension: '#ff7a90',
  flow: '#6ee7c8',
  adjust: '#a78bfa',
};
