// Hành tinh & điểm chiêm tinh — vai trò tâm lý dùng cho phần tổng hợp diễn giải.

export const PLANETS = {
  sun: {
    name: 'Mặt Trời', glyph: '☉', title: 'Bản ngã & sức sống', color: '#ffd27a',
    role: 'đại diện cho ý chí, bản sắc và điều bạn muốn trở thành',
    need: 'được sống thật với chính mình', gift: 'sức sống và định hướng',
    urge: 'khẳng định bản thân', quality: 'ý chí rạng rỡ',
    inHouse: 'cách bạn khẳng định bản ngã và tỏa sáng',
  },
  moon: {
    name: 'Mặt Trăng', glyph: '☽', title: 'Cảm xúc & an toàn', color: '#cfd8ff',
    role: 'phản ánh đời sống cảm xúc, bản năng và điều khiến bạn thấy an toàn',
    need: 'được yêu thương và che chở', gift: 'sự nhạy cảm và trí nhớ cảm xúc',
    urge: 'tìm kiếm sự an toàn', quality: 'cảm xúc chân thật',
    inHouse: 'nơi cảm xúc và nhu cầu an toàn của bạn tìm chỗ dừng',
  },
  mercury: {
    name: 'Sao Thủy', glyph: '☿', title: 'Tư duy & giao tiếp', color: '#a8e6cf',
    role: 'mô tả cách bạn suy nghĩ, học hỏi, nói và kết nối ý tưởng',
    need: 'được lắng nghe và thấu hiểu', gift: 'trí tuệ và khả năng diễn đạt',
    urge: 'hiểu và diễn đạt', quality: 'tư duy sắc bén',
    inHouse: 'cách bạn tư duy, học hỏi và giao tiếp',
  },
  venus: {
    name: 'Sao Kim', glyph: '♀', title: 'Tình yêu & giá trị', color: '#ffb3d1',
    role: 'cho biết bạn yêu như thế nào, điều gì làm bạn hài lòng và giá trị bạn trân trọng',
    need: 'được yêu và tận hưởng cái đẹp', gift: 'sức hút, gu thẩm mỹ và sự dịu dàng',
    urge: 'kết nối và tận hưởng', quality: 'sự quyến rũ',
    inHouse: 'cách bạn yêu, hưởng thụ và tạo dựng giá trị',
  },
  mars: {
    name: 'Sao Hỏa', glyph: '♂', title: 'Động lực & hành động', color: '#ff8a7a',
    role: 'thể hiện ý chí, bản năng chiến đấu, ham muốn và cách bạn ra tay',
    need: 'được hành động và khẳng định ý chí', gift: 'năng lượng và lòng can đảm',
    urge: 'chinh phục và bảo vệ', quality: 'nhiệt huyết',
    inHouse: 'cách bạn hành động, chiến đấu và theo đuổi ham muốn',
  },
  jupiter: {
    name: 'Sao Mộc', glyph: '♃', title: 'Niềm tin & mở rộng', color: '#c9a7ff',
    role: 'chỉ ra nơi bạn lạc quan, may mắn và học hỏi điều lớn hơn chính mình',
    need: 'được phát triển và tin vào ý nghĩa', gift: 'tầm nhìn và sự hào phóng',
    urge: 'mở rộng và vươn cao', quality: 'tầm nhìn',
    inHouse: 'lĩnh vực bạn mở rộng, thu hoạch may mắn và học hỏi',
  },
  saturn: {
    name: 'Sao Thổ', glyph: '♄', title: 'Cấu trúc & bài học', color: '#c8c2b6',
    role: 'đại diện cho kỷ luật, giới hạn, trách nhiệm và nơi bạn phải trưởng thành',
    need: 'được tôn trọng và xây dựng vững chắc', gift: 'kỷ luật và sự chín chắn',
    urge: 'xây dựng và làm chủ', quality: 'sự nghiêm cẩn',
    inHouse: 'lĩnh vực bạn phải nỗ lực, chịu trách nhiệm và gặt hái thành tựu bền vững',
  },
  uranus: {
    name: 'Sao Thiên Vương', glyph: '♅', title: 'Đổi mới & tự do', color: '#7fe0d4',
    role: 'tia chớp cá tính, nhu cầu tự do và khả năng phá vỡ lối mòn',
    need: 'được tự do là chính mình', gift: 'tầm nhìn mới và sự độc đáo',
    urge: 'giải phóng', quality: 'sự đột phá',
    inHouse: 'lĩnh vực bạn muốn đổi mới và phá vỡ khuôn mẫu',
  },
  neptune: {
    name: 'Sao Hải Vương', glyph: '♆', title: 'Trực giác & hòa tan', color: '#8fb8ff',
    role: 'trí tưởng tượng, tâm linh, lòng trắc ẩn và những vùng mơ hồ của tâm trí',
    need: 'được kết nối với điều lớn hơn', gift: 'trực giác và sức sáng tạo',
    urge: 'hòa mình', quality: 'giấc mơ',
    inHouse: 'lĩnh vực bạn dễ lý tưởng hóa, hòa tan hoặc tìm thấy cảm hứng',
  },
  pluto: {
    name: 'Sao Diêm Vương', glyph: '♇', title: 'Chuyển hóa & quyền lực', color: '#b48cff',
    role: 'bản năng sâu, khát vọng quyền lực, nỗi sợ và khả năng tái sinh',
    need: 'được làm chủ cuộc đời mình', gift: 'chiều sâu và sức mạnh chuyển hóa',
    urge: 'lột xác', quality: 'cường độ',
    inHouse: 'lĩnh vực bạn trải qua chuyển hóa sâu sắc và học về quyền lực',
  },
  chiron: {
    name: 'Chiron', glyph: '⚷', title: 'Vết thương & chữa lành', color: '#f0b98d',
    role: 'vết thương sâu kín mà cũng là năng khiếu chữa lành',
    need: 'được thừa nhận và hàn gắn', gift: 'sự đồng cảm từng trải',
    urge: 'chữa lành', quality: 'vết thương – cứu rỗi',
    inHouse: 'lĩnh vực bạn mang vết thương và cũng là nơi bạn có thể chữa lành',
  },
  northNode: {
    name: 'Bắc Giao Điểm', glyph: '☊', title: 'Linh hồn & trưởng thành', color: '#e8c37a',
    role: 'hướng phát triển của linh hồn trong kiếp này',
    need: 'bước ra khỏi vùng quen thuộc', gift: 'hướng tiến hóa',
    urge: 'trưởng thành', quality: 'tiếng gọi phía trước',
    inHouse: 'lĩnh vực bạn được kêu gọi trưởng thành',
  },
  southNode: {
    name: 'Nam Giao Điểm', glyph: '☋', title: 'Gốc rễ & thói quen cũ', color: '#b6a98f',
    role: 'vùng quen thuộc, tài năng bẩm sinh nhưng cũng là nơi dễ mắc kẹt',
    need: 'được giải phóng khỏi quán tính cũ', gift: 'kỹ năng đã có sẵn',
    urge: 'trở về điều dễ dàng', quality: 'quán tính',
    inHouse: 'lĩnh vực bạn dễ dựa vào thói quen cũ',
  },
  lilith: {
    name: 'Lilith', glyph: '⚸', title: 'Bản năng bị che giấu', color: '#d78cff',
    role: 'phần hoang dã, khát khao và cơn giận bị kìm nén của bạn',
    need: 'được sống thật với bản năng', gift: 'sức mạnh không thể thuần hóa',
    urge: 'giải phóng phần bị che giấu', quality: 'sự hoang dã',
    inHouse: 'lĩnh vực bạn dễ kìm nén rồi bùng nổ',
  },
  partOfFortune: {
    name: 'Điểm Phúc', glyph: '⊗', title: 'Điểm Phúc', color: '#ffe2a8',
    role: 'nơi dễ cảm thấy thịnh vượng và may mắn',
    need: 'sự hài hòa giữa bản ngã và cảm xúc', gift: 'may mắn tự nhiên',
    urge: 'hưởng thụ và phát triển', quality: 'sự hanh thông',
    inHouse: 'lĩnh vực dễ đem lại cảm giác thịnh vượng',
  },
};

export const POINT_ORDER = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron', 'northNode', 'southNode', 'lilith', 'partOfFortune'];

export const ANGLE_INFO = {
  asc: { name: 'Cung Mọc', short: 'AC', glyph: 'AC', title: 'Cổng vào thế giới' },
  mc: { name: 'Thiên Đỉnh', short: 'MC', glyph: 'MC', title: 'Đỉnh sự nghiệp & danh tiếng' },
  dsc: { name: 'Cung Lặn', short: 'DC', glyph: 'DC', title: 'Quan hệ đối tác' },
  ic: { name: 'Đáy Trời', short: 'IC', glyph: 'IC', title: 'Gốc rễ & mái nhà' },
};

export function pointInfo(key) {
  if (PLANETS[key]) return PLANETS[key];
  if (ANGLE_INFO[key]) return ANGLE_INFO[key];
  return { name: key, glyph: '•', title: '', color: '#e8c37a' };
}
