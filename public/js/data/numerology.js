// Nhân số học (Numerology) — hệ Pythagoras.
// Quy ước: bảng chữ cái Latin A=1..I=9, J=1..R=9, S=1..Z=8 (chuẩn Pythagoras).
// Tiếng Việt: chuẩn hóa NFD, bỏ dấu, đ→d, Đ→D trước khi quy đổi.
// Nguyên âm: A, E, I, O, U, Y (Y được tính là nguyên âm theo truyền thống nhân số học).

export const LETTER_VALUE = (() => {
  const map = {};
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((ch, i) => {
    map[ch] = (i % 9) + 1;
  });
  return map;
})();

export const VOWELS = new Set(['A', 'E', 'I', 'O', 'U', 'Y']);

export function normalizeName(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
}

export function reduceNumber(n, { keepMaster = true } = {}) {
  let x = Math.abs(Math.trunc(n));
  while (x > 9) {
    if (keepMaster && (x === 11 || x === 22 || x === 33)) return x;
    x = String(x).split('').reduce((s, d) => s + Number(d), 0);
  }
  return x;
}

export const MASTER_NUMBERS = new Set([11, 22, 33]);

export const NUMBER_MEANINGS = {
  1: {
    title: 'Người khởi đầu', archetype: 'Tiên phong', keywords: ['độc lập', 'bản lĩnh', 'sáng tạo', 'ý chí'],
    essence: 'Số 1 mang năng lượng khởi nguyên: ý chí độc lập, bản năng dẫn đường và khát khao tạo ra dấu ấn riêng. Bạn sinh ra để bắt đầu, không phải để đứng chờ.',
    strengths: ['Quyết đoán, dám nghĩ dám làm', 'Tinh thần tiên phong, tự chủ cao', 'Truyền cảm hứng bằng hành động'],
    shadows: ['Bướng bỉnh, khó tiếp thu ý kiến', 'Dễ cô lập khi ôm việc một mình', 'Thiếu kiên nhẫn với người chậm hơn'],
    love: 'Bạn yêu mãnh liệt và cần được tôn trọng tự do; đối tác phù hợp là người ngưỡng mộ chí hướng của bạn mà không cạnh tranh quyền lãnh đạo.',
    career: 'Phù hợp vai trò mở đường: khởi nghiệp, quản lý, sáng tạo độc lập, chuyên môn tiên phong. Làm việc dưới quyền kẻ yếu kém sẽ khiến bạn ngột ngạt.',
    advice: 'Học cách lắng nghe và chia sẻ công lao; sức mạnh thật nằm ở khả năng dẫn dắt người khác cùng tiến, không phải làm tất cả một mình.',
  },
  2: {
    title: 'Người kết nối', archetype: 'Hòa giải', keywords: ['nhạy cảm', 'hợp tác', 'cân bằng', 'đồng cảm'],
    essence: 'Số 2 là năng lượng của sự lắng nghe và kết nối: bạn cảm nhận tinh tế những gì người khác chưa nói ra và có tài xoa dịu xung đột.',
    strengths: ['Đồng cảm sâu sắc, đáng tin cậy', 'Ngoại giao khéo léo, biết lắng nghe', 'Kiên nhẫn với tiến trình chậm'],
    shadows: ['Dễ phụ thuộc vào sự công nhận', 'Né tránh xung đột rồi tích tụ uất ức', 'Quá nhạy cảm với lời phê bình'],
    love: 'Bạn là người yêu tận tụy, tìm kiếm sự đồng điệu tâm hồn; điều bạn cần nhất là một mối quan hệ an toàn, công bằng và được đáp lại.',
    career: 'Tỏa sáng trong vai trò hợp tác: tư vấn, nhân sự, ngoại giao, chăm sóc, nghệ thuật, trợ lý chiến lược — nơi sự tinh tế được ghi nhận.',
    advice: 'Học cách nói “không” và đặt ranh giới; sự hòa hợp lành mạnh bắt đầu từ việc bạn không bỏ mặc nhu cầu của chính mình.',
  },
  3: {
    title: 'Người biểu đạt', archetype: 'Sáng tạo', keywords: ['biểu đạt', 'lạc quan', 'giao tiếp', 'nghệ thuật'],
    essence: 'Số 3 mang năng lượng biểu đạt và niềm vui: bạn sinh ra để kể câu chuyện, làm đẹp thế giới và lan tỏa sự sống động qua lời nói, hình ảnh hoặc bản trình diễn.',
    strengths: ['Sáng tạo, giàu cảm hứng', 'Giao tiếp cuốn hút, hài hước', 'Dễ kết thân và tạo cảm giác thoải mái'],
    shadows: ['Phân tán, bỏ giữa đường', 'Tránh né cảm xúc khó bằng cách vui vẻ', 'Đôi khi nói nhiều hơn làm'],
    love: 'Bạn yêu lãng mạn, thích chia sẻ niềm vui và cần được tán thưởng; đối tác làm bạn cười sẽ giữ bạn ở lại lâu nhất.',
    career: 'Nổi bật ở lĩnh vực sáng tạo và truyền thông: viết, thiết kế, giảng dạy, marketing, nghệ thuật trình diễn, truyền hình.',
    advice: 'Chọn một hướng và đi đến cùng một giai đoạn trước khi mở hướng mới; kỷ luật sẽ biến tài năng thành di sản.',
  },
  4: {
    title: 'Người kiến tạo', archetype: 'Xây dựng', keywords: ['kỷ luật', 'ổn định', 'thực tế', 'tin cậy'],
    essence: 'Số 4 là nền móng: bạn tin vào quy trình, sự chăm chỉ và những kết quả có thể chạm vào. Nơi bạn đi qua thường trở nên vững chãi hơn.',
    strengths: ['Đáng tin cậy, giữ chữ tín', 'Tư duy hệ thống, chú ý chi tiết', 'Bền bỉ, kỷ luật tự giác'],
    shadows: ['Cứng nhắc, khó thích nghi khi thay đổi', 'Lo lắng thái quá về kiểm soát', 'Dễ quên chăm sóc bản thân vì công việc'],
    love: 'Bạn yêu bằng hành động chăm sóc và cam kết dài lâu; đối tác cần hiểu rằng sự ổn định chính là ngôn ngữ tình yêu của bạn.',
    career: 'Phù hợp công việc đòi hỏi cấu trúc: kỹ thuật, tài chính, quản lý dự án, xây dựng, vận hành, luật và hệ thống.',
    advice: 'Cho phép mình thử nghiệm và thư giãn; không phải mọi thứ đều cần nằm trong kế hoạch hoàn hảo.',
  },
  5: {
    title: 'Nhà phiêu lưu', archetype: 'Tự do', keywords: ['tự do', 'trải nghiệm', 'linh hoạt', 'thay đổi'],
    essence: 'Số 5 là năng lượng chuyển động: bạn bị thúc đẩy bởi trải nghiệm mới, du lịch, ý tưởng và những khung cảnh không lặp lại.',
    strengths: ['Thích nghi nhanh, lanh lợi', 'Tò mò, ham học điều mới', 'Truyền năng lượng dám sống'],
    shadows: ['Thiếu kiên định, dễ chán', 'Sợ ràng buộc quá mức', 'Đôi khi tìm kiếm kích thích để trốn tránh chính mình'],
    love: 'Bạn cần một tình yêu vừa là cuộc phiêu lưu vừa là chỗ neo; người kiểm soát bạn sẽ đẩy bạn xa hơn bất cứ điều gì.',
    career: 'Hợp với môi trường biến động: kinh doanh, du lịch, truyền thông, công nghệ, tiêu thụ nội dung, công việc tự do.',
    advice: 'Tự do bền vững cần gốc rễ: chọn vài cam kết thực sự và đi cùng chúng qua các chu kỳ thay đổi.',
  },
  6: {
    title: 'Người chăm sóc', archetype: 'Trách nhiệm', keywords: ['yêu thương', 'gia đình', 'trách nhiệm', 'thẩm mỹ'],
    essence: 'Số 6 mang năng lượng nuôi dưỡng và hoàn thiện: bạn quan tâm đến vẻ đẹp, sự hài hòa và trách nhiệm với những người mình thương.',
    strengths: ['Ấm áp, biết quan tâm', 'Gu thẩm mỹ và tinh thần trách nhiệm cao', 'Biết tổ chức tổ ấm, cộng đồng'],
    shadows: ['Hy sinh quá mức rồi trách móc', 'Cầu toàn với bản thân và người khác', 'Khó buông bỏ vai trò người giải quyết'],
    love: 'Bạn yêu hết lòng và kiến tạo mái ấm; cần đối tác trân trọng sự chăm sóc của bạn và đáp lại bằng sự hiện diện thật sự.',
    career: 'Phù hợp nghề chăm sóc và phụng sự: giáo dục, y tế, tư vấn tâm lý, thiết kế nội thất, ngoại giao cộng đồng, quản trị gia đình.',
    advice: 'Chăm sóc người khác bắt đầu từ việc chăm sóc bản thân; đừng biến yêu thương thành kèo trao đổi.',
  },
  7: {
    title: 'Người khám phá', archetype: 'Nội quan', keywords: ['chiều sâu', 'phân tích', 'tâm linh', 'độc lập trí tuệ'],
    essence: 'Số 7 là năng lượng tìm kiếm chân lý: bạn cần chiều sâu, tĩnh lặng và những câu hỏi lớn, thường cảm thấy mình đứng cạnh bên thế giới ồn ào.',
    strengths: ['Trí tuệ sắc bén, phân tích sâu', 'Trực giác và đời sống nội tâm phong phú', 'Độc lập, không dễ bị dắt mũi'],
    shadows: ['Thu mình, khó mở lòng', 'Hoài nghi và phán xét', 'Trì hoãn hành động vì suy xét quá nhiều'],
    love: 'Bạn yêu chậm nhưng sâu, cần không gian riêng và một người bạn tinh thần hiểu được sự im lặng của bạn.',
    career: 'Tỏa sáng ở lĩnh vực nghiên cứu, công nghệ, triết học, dữ liệu, tâm lý học, giảng dạy chuyên sâu, phản biện chuyên môn.',
    advice: 'Tin và chia sẻ trước khi đòi hỏi bằng chứng tuyệt đối; thế giới cần bản phân tích của bạn, không chỉ để trong đầu.',
  },
  8: {
    title: 'Người dẫn dắt', archetype: 'Thành quả', keywords: ['quyền lực', 'thành công', 'tài chính', 'quản trị'],
    essence: 'Số 8 mang năng lượng của sự lưu thông quyền lực và thịnh vượng: bạn nhìn thấy luật chơi của hệ thống và có khả năng xây dựng tài nguyên lớn.',
    strengths: ['Bản lĩnh lãnh đạo, tầm nhìn chiến lược', 'Giỏi quản trị tiền bạc và nguồn lực', 'Kiên cường trước sóng gió'],
    shadows: ['Ám ảnh kiểm soát và thành tích', 'Đánh đồng giá trị bản thân với tài sản', 'Có thể lạnh lùng khi cảm thấy bị đe dọa'],
    love: 'Bạn yêu bằng cách bảo bọc và tạo nền tảng vững chắc; cần học rằng sự dịu dàng không làm bạn yếu đi.',
    career: 'Phù hợp quản trị cấp cao, kinh doanh, tài chính, bất động sản, luật, khởi nghiệp quy mô và điều hành tổ chức.',
    advice: 'Thành công bền vững đi kèm liêm chính và sự cân bằng: quyền lực chỉ có ý nghĩa khi bạn dùng nó nâng người khác lên.',
  },
  9: {
    title: 'Người phụng sự', archetype: 'Nhân ái', keywords: ['nhân đạo', 'lý tưởng', 'hoàn tất', 'hòa giải'],
    essence: 'Số 9 là năng lượng hoàn tất và phụng sự: bạn nhìn thấy bức tranh lớn, đồng cảm với tập thể và thường mang lý tưởng muốn làm thế giới tốt đẹp hơn.',
    strengths: ['Vị tha, giàu lòng trắc ẩn', 'Tầm nhìn bao quát, tư duy nghệ thuật', 'Khả năng truyền cảm hứng và chữa lành'],
    shadows: ['Lý tưởng hóa rồi thất vọng', 'Khó nói lời từ biệt và giữ liên kết không lành mạnh', 'Quên đi nhu cầu cụ thể của chính mình'],
    love: 'Bạn yêu bằng sự bao dung và đồng cảm lớn lao; cần phân biệt tình yêu với lòng thương hại để không đánh mất mình.',
    career: 'Phù hợp công việc có ý nghĩa xã hội: nghệ thuật, giáo dục, y tế, từ thiện, môi trường, truyền thông vì cộng đồng.',
    advice: 'Hoàn tất chu kỳ cũ và buông bỏ những gì đã xong; sự phụng sự lành mạnh bắt đầu từ một đời sống cá nhân được nuôi dưỡng.',
  },
  11: {
    master: true,
    title: 'Người truyền cảm hứng', archetype: 'Trực giác cao', keywords: ['trực giác', 'tầm nhìn', 'tâm linh', 'truyền cảm hứng'],
    essence: 'Số Bậc Thầy 11 là phiên bản cường độ của số 2: trực giác sắc như tia chớp, năng lượng lý tưởng hóa và nhu cầu đánh thức điều lớn hơn ở người khác.',
    strengths: ['Trực giác mạnh mẽ, nhạy với năng lượng', 'Tầm nhìn truyền cảm hứng', 'Sáng tạo và giàu lòng trắc ẩn'],
    shadows: ['Nhạy cảm quá mức, dễ quá tải cảm xúc', 'Lo âu vì khoảng cách giữa lý tưởng và thực tế', 'Trì hoãn vì tự nghi ngờ'],
    love: 'Bạn tìm một kết nối tâm hồn sâu sắc; nền tảng vững chắc và sự bình ổn từ đối tác giúp bạn hiện thực hóa tầm nhìn.',
    career: 'Tỏa sáng ở vai trò truyền cảm hứng, tâm linh, nghệ thuật, tư vấn, giảng dạy, sáng tạo nội dung có chiều sâu.',
    advice: 'Hạ tầm nhìn xuống hành động từng ngày; năng lượng 11 cần được nối đất bằng thói quen và kỷ luật.',
  },
  22: {
    master: true,
    title: 'Người kiến tạo bậc thầy', archetype: 'Tầm nhìn thực thi', keywords: ['xây dựng', 'di sản', 'tầm nhìn lớn', 'hiện thực hóa'],
    essence: 'Số Bậc Thầy 22 kết hợp tầm nhìn của 11 với năng lực thực thi của 4: bạn được kêu gọi để biến giấc mơ lớn thành hệ thống bền vững.',
    strengths: ['Tư duy hệ thống tầm cỡ', 'Kiên định hoàn thành mục tiêu dài hạn', 'Lãnh đạo bằng năng lực thực tế'],
    shadows: ['Áp lực tự đặt quá lớn', 'Khó ủy quyền, dễ kiệt sức', 'Sợ thất bại trước kỳ vọng của chính mình'],
    love: 'Bạn yêu có trách nhiệm và xây dựng lâu dài; cần học cách tận hưởng hiện tại thay vì chỉ chuẩn bị cho tương lai.',
    career: 'Phù hợp quy mô lớn: kiến trúc, điều hành tổ chức, dự án cộng đồng, công nghệ – xã hội, giáo dục đại học, kinh doanh có sứ mệnh.',
    advice: 'Chia sẻ tầm nhìn và giao quyền; bạn không cần gánh cả thế giới một mình để chứng minh năng lực.',
  },
  33: {
    master: true,
    title: 'Người thầy của lòng trắc ẩn', archetype: 'Chữa lành & dẫn dắt', keywords: ['chữa lành', 'giảng dạy', 'yêu thương vô điều kiện', 'cộng đồng'],
    essence: 'Số Bậc Thầy 33 là phiên bản cường độ của số 6: năng lượng yêu thương, giảng dạy và chữa lành mang trách nhiệm với cộng đồng lớn hơn.',
    strengths: ['Lòng trắc ẩn lớn, khả năng truyền cảm hứng', 'Tài năng giảng dạy và nâng đỡ người khác', 'Năng lượng chữa lành tự nhiên'],
    shadows: ['Gánh vác quá nhiều, kiệt sức', 'Kỳ vọng hoàn hảo ở bản thân', 'Dễ cho đi quá mức rồi cạn nguồn'],
    love: 'Bạn yêu thương rộng khắp và sâu đậm; cần một mối quan hệ nuôi dưỡng bạn, không chỉ để bạn chăm sóc.',
    career: 'Phù hợp nghề chữa lành, giáo dục, tâm linh, nghệ thuật chữa lành, hoạt động cộng đồng và truyền cảm hứng.',
    advice: 'Tự chăm sóc là một phần của sứ mệnh; bạn không thể cho đi từ một chiếc ly rỗng.',
  },
};

export const NUMBER_LABEL = {
  1: 'Số 1', 2: 'Số 2', 3: 'Số 3', 4: 'Số 4', 5: 'Số 5', 6: 'Số 6', 7: 'Số 7', 8: 'Số 8', 9: 'Số 9',
  11: 'Số 11 · Bậc Thầy', 22: 'Số 22 · Bậc Thầy', 33: 'Số 33 · Bậc Thầy',
};

export function numerologyOf(name, birthDate, referenceYear) {
  const clean = normalizeName(name);
  const letters = clean.split('');
  const values = letters.map((ch) => LETTER_VALUE[ch] || 0);
  const sum = (arr) => arr.reduce((s, v) => s + v, 0);

  const expressionSum = sum(values);
  const vowelSum = sum(letters.filter((ch) => VOWELS.has(ch)).map((ch) => LETTER_VALUE[ch]));
  const consonantSum = sum(letters.filter((ch) => !VOWELS.has(ch)).map((ch) => LETTER_VALUE[ch]));

  let day = 0, month = 0, year = 0, yearStr = '';
  if (birthDate) {
    const [y, m, d] = String(birthDate).split('-').map(Number);
    day = d; month = m; year = y; yearStr = String(y);
    const reduced = [reduceNumber(day || 0), reduceNumber(month || 0), reduceNumber(year || 0)];
    const lifePath = reduceNumber(sum(reduced));
    return {
      name: name || '', clean, letterCount: letters.length,
      expression: { value: reduceNumber(expressionSum), raw: expressionSum },
      soulUrge: { value: reduceNumber(vowelSum), raw: vowelSum },
      personality: { value: reduceNumber(consonantSum), raw: consonantSum },
      birthday: { value: reduceNumber(day || 0) },
      lifePath: { value: lifePath, parts: { day: reduced[0], month: reduced[1], year: reduced[2] } },
      personalYear: referenceYear ? { value: reduceNumber(day + month + Number(referenceYear), { keepMaster: false }), year: Number(referenceYear) } : null,
      letters: letters.map((ch, i) => ({ ch, value: values[i], vowel: VOWELS.has(ch) })),
    };
  }
  return {
    name: name || '', clean, letterCount: letters.length,
    expression: { value: reduceNumber(expressionSum), raw: expressionSum },
    soulUrge: { value: reduceNumber(vowelSum), raw: vowelSum },
    personality: { value: reduceNumber(consonantSum), raw: consonantSum },
    birthday: null, lifePath: null, personalYear: null,
    letters: letters.map((ch, i) => ({ ch, value: values[i], vowel: VOWELS.has(ch) })),
  };
}

export const CORE_KEYS = [
  { key: 'lifePath', label: 'Đường Đời', en: 'Life Path', desc: 'Con số chủ đạo từ ngày sinh — bài học lớn và hướng đi cả đời.' },
  { key: 'expression', label: 'Sứ Mệnh', en: 'Expression', desc: 'Tổng giá trị chữ cái họ tên — tài năng và cách bạn thể hiện ra thế giới.' },
  { key: 'soulUrge', label: 'Linh Hồn', en: 'Soul Urge', desc: 'Giá trị các nguyên âm — điều trái tim bạn thật sự khao khát.' },
  { key: 'personality', label: 'Nhân Cách', en: 'Personality', desc: 'Giá trị các phụ âm — ấn tượng đầu tiên bạn để lại.' },
  { key: 'birthday', label: 'Ngày Sinh', en: 'Birthday', desc: 'Ngày sinh rút gọn — món quà thiên bẩm bạn mang theo.' },
  { key: 'personalYear', label: 'Năm Cá Nhân', en: 'Personal Year', desc: 'Chu kỳ 9 năm — chủ đề năng lượng của năm hiện tại.' },
];
