// Thiên Cơ — bộ sàng lọc tâm lý: câu hỏi, thang trả lời, ngưỡng điểm và nội dung diễn giải.
// Các thang đo dùng lại bộ câu hỏi/ngưỡng đã công bố (PHQ-9, GAD-7, PSS-10, Mini-IPIP, RSES);
// thang gắn bó 12 câu là bản tham khảo theo mô hình hai chiều lo âu – né tránh (ECR).

export const LIKERT = {
  freq4: [
    { value: 0, label: 'Không hề' },
    { value: 1, label: 'Vài ngày' },
    { value: 2, label: 'Hơn nửa số ngày' },
    { value: 3, label: 'Gần như mỗi ngày' },
  ],
  freq5: [
    { value: 0, label: 'Không bao giờ' },
    { value: 1, label: 'Hầu như không' },
    { value: 2, label: 'Thỉnh thoảng' },
    { value: 3, label: 'Khá thường xuyên' },
    { value: 4, label: 'Rất thường xuyên' },
  ],
  agree5: [
    { value: 1, label: 'Rất không đồng ý' },
    { value: 2, label: 'Không đồng ý' },
    { value: 3, label: 'Trung lập' },
    { value: 4, label: 'Đồng ý' },
    { value: 5, label: 'Rất đồng ý' },
  ],
  rses4: [
    { value: 1, label: 'Rất không đồng ý' },
    { value: 2, label: 'Không đồng ý' },
    { value: 3, label: 'Đồng ý' },
    { value: 4, label: 'Rất đồng ý' },
  ],
};

export const PHQ_ITEMS = [
  { id: 'phq1', text: 'Ít hứng thú hoặc niềm vui khi làm việc' },
  { id: 'phq2', text: 'Cảm thấy buồn chán, tuyệt vọng hoặc mất hy vọng' },
  { id: 'phq3', text: 'Khó ngủ, ngủ không ngon, hoặc ngủ quá nhiều' },
  { id: 'phq4', text: 'Cảm thấy mệt mỏi hoặc thiếu năng lượng' },
  { id: 'phq5', text: 'Ăn uống kém ngon miệng hoặc ăn quá nhiều' },
  { id: 'phq6', text: 'Cảm thấy tồi tệ về bản thân — rằng mình là người thất bại hoặc đã làm gia đình thất vọng' },
  { id: 'phq7', text: 'Khó tập trung vào công việc, đọc sách hoặc xem truyền hình' },
  { id: 'phq8', text: 'Cử động hoặc nói chậm đến mức người khác nhận ra; hoặc ngược lại bồn chồn, bứt rứt đến mức phải đi lại rất nhiều' },
  { id: 'phq9', text: 'Có ý nghĩ rằng mình nên chết đi hoặc làm đau chính mình bằng cách nào đó' },
];

export const GAD_ITEMS = [
  { id: 'gad1', text: 'Cảm thấy lo lắng, bồn chồn hoặc căng thẳng' },
  { id: 'gad2', text: 'Không thể ngừng hoặc kiểm soát được sự lo lắng' },
  { id: 'gad3', text: 'Lo lắng quá nhiều về những chuyện khác nhau' },
  { id: 'gad4', text: 'Khó thư giãn' },
  { id: 'gad5', text: 'Bồn chồn đến mức khó ngồi yên' },
  { id: 'gad6', text: 'Dễ bị cáu kỉnh hoặc khó chịu' },
  { id: 'gad7', text: 'Cảm thấy sợ hãi như thể sắp có điều gì rất xấu xảy ra' },
];

export const PSS_ITEMS = [
  { id: 'pss1', text: 'Cảm thấy bực bội vì có chuyện bất ngờ xảy ra' },
  { id: 'pss2', text: 'Cảm thấy không thể kiểm soát được những việc quan trọng trong đời' },
  { id: 'pss3', text: 'Cảm thấy căng thẳng và lo lắng' },
  { id: 'pss4', text: 'Cảm thấy tự tin về khả năng xử lý các vấn đề cá nhân', reverse: true },
  { id: 'pss5', text: 'Cảm thấy mọi chuyện đang diễn ra theo ý mình', reverse: true },
  { id: 'pss6', text: 'Cảm thấy không thể xoay xở hết những việc phải làm' },
  { id: 'pss7', text: 'Có thể kiểm soát được những điều làm mình khó chịu trong đời', reverse: true },
  { id: 'pss8', text: 'Cảm thấy mình làm chủ được mọi việc', reverse: true },
  { id: 'pss9', text: 'Cảm thấy tức giận vì những chuyện nằm ngoài tầm kiểm soát' },
  { id: 'pss10', text: 'Cảm thấy khó khăn chồng chất đến mức không thể vượt qua' },
];

// Mini-IPIP (Donnellan et al., 2006) — 20 câu, 4 câu cho mỗi nét, thuộc public domain (IPIP).
export const BIG5_ITEMS = [
  { id: 'o1', trait: 'openness', text: 'Tôi có trí tưởng tượng sống động.' },
  { id: 'o2', trait: 'openness', text: 'Tôi không hứng thú với những ý tưởng trừu tượng.', reverse: true },
  { id: 'o3', trait: 'openness', text: 'Tôi gặp khó khăn khi hiểu những ý tưởng trừu tượng.', reverse: true },
  { id: 'o4', trait: 'openness', text: 'Tôi không có trí tưởng tượng tốt.', reverse: true },

  { id: 'c1', trait: 'conscientiousness', text: 'Tôi nhanh chóng hoàn tất việc nhà hoặc việc được giao.' },
  { id: 'c2', trait: 'conscientiousness', text: 'Tôi thường quên cất đồ đạc về đúng chỗ.', reverse: true },
  { id: 'c3', trait: 'conscientiousness', text: 'Tôi thích mọi thứ có trật tự.' },
  { id: 'c4', trait: 'conscientiousness', text: 'Tôi hay bỏ dở việc mình phải làm.', reverse: true },

  { id: 'e1', trait: 'extraversion', text: 'Tôi là người khuấy động không khí trong các buổi tiệc.' },
  { id: 'e2', trait: 'extraversion', text: 'Tôi không nói nhiều.', reverse: true },
  { id: 'e3', trait: 'extraversion', text: 'Tôi nói chuyện với nhiều người khác nhau ở các buổi tiệc.' },
  { id: 'e4', trait: 'extraversion', text: 'Tôi thường đứng ở rìa, ít nổi bật trong đám đông.', reverse: true },

  { id: 'a1', trait: 'agreeableness', text: 'Tôi đồng cảm với cảm xúc của người khác.' },
  { id: 'a2', trait: 'agreeableness', text: 'Tôi không quan tâm đến vấn đề của người khác.', reverse: true },
  { id: 'a3', trait: 'agreeableness', text: 'Tôi cảm nhận được cảm xúc của người khác.' },
  { id: 'a4', trait: 'agreeableness', text: 'Tôi thật sự không để ý đến người khác.', reverse: true },

  { id: 'n1', trait: 'neuroticism', text: 'Tâm trạng của tôi thay đổi thất thường.' },
  { id: 'n2', trait: 'neuroticism', text: 'Tôi thường thấy thư giãn.', reverse: true },
  { id: 'n3', trait: 'neuroticism', text: 'Tôi dễ bị làm cho khó chịu.' },
  { id: 'n4', trait: 'neuroticism', text: 'Hầu như tôi không thấy buồn rầu.', reverse: true },
];

export const RSES_ITEMS = [
  { id: 'rs1', text: 'Tôi cảm thấy mình là một người có giá trị, ít nhất ngang bằng với những người khác.' },
  { id: 'rs2', text: 'Tôi cảm thấy mình có những phẩm chất tốt.' },
  { id: 'rs3', text: 'Nhìn chung, tôi có xu hướng cảm thấy mình là kẻ thất bại.', reverse: true },
  { id: 'rs4', text: 'Tôi có thể làm mọi việc tốt như những người khác.' },
  { id: 'rs5', text: 'Tôi cảm thấy mình không có nhiều điều để tự hào.', reverse: true },
  { id: 'rs6', text: 'Tôi cảm thấy tích cực về bản thân.' },
  { id: 'rs7', text: 'Nhìn chung, tôi hài lòng với bản thân.' },
  { id: 'rs8', text: 'Tôi ước mình có thể tự trọng hơn.', reverse: true },
  { id: 'rs9', text: 'Nhìn chung, tôi có xu hướng cảm thấy mình là người vô dụng.', reverse: true },
  { id: 'rs10', text: 'Đôi khi tôi nghĩ mình chẳng là gì cả.', reverse: true },
];

export const ATTACHMENT_ITEMS = [
  { id: 'anx1', dim: 'anxiety', text: 'Tôi thường cần người thân nói rõ rằng họ vẫn quan tâm đến tôi.' },
  { id: 'anx2', dim: 'anxiety', text: 'Tôi lo mất đi người mình quan trọng ngay cả khi mọi chuyện vẫn bình thường.' },
  { id: 'anx3', dim: 'anxiety', text: 'Khi người thân không trả lời tin nhắn, tôi lập tức nghĩ đến chuyện xấu.' },
  { id: 'anx4', dim: 'anxiety', text: 'Tôi dễ tổn thương nếu người khác tỏ ra xa cách hoặc lạnh nhạt.' },
  { id: 'anx5', dim: 'anxiety', text: 'Tôi thấy bất an khi không có người để chia sẻ ngay lập tức.' },
  { id: 'anx6', dim: 'anxiety', text: 'Tôi hay kiểm tra xem người khác còn quan tâm đến mình không.' },

  { id: 'avo1', dim: 'avoidance', text: 'Tôi thấy khó mở lòng về cảm xúc thật với người thân.' },
  { id: 'avo2', dim: 'avoidance', text: 'Khi gần gũi quá mức, tôi muốn lùi lại để giữ khoảng cách.' },
  { id: 'avo3', dim: 'avoidance', text: 'Tôi thường tự xoay xở một mình thay vì tìm người giúp đỡ.' },
  { id: 'avo4', dim: 'avoidance', text: 'Tôi không thích dựa vào ai, kể cả người mình thương.' },
  { id: 'avo5', dim: 'avoidance', text: 'Tôi tránh nói về những chuyện khiến mình tổn thương.' },
  { id: 'avo6', dim: 'avoidance', text: 'Khi có chuyện buồn, tôi thu mình lại chứ không tìm đến ai.' },
];

export const BIG5_TRAITS = {
  openness: {
    name: 'Cởi mở', short: 'O', glyph: '◈', color: '#b9a7ff',
    desc: 'Mức tò mò trí tuệ, trí tưởng tượng và sẵn lòng với trải nghiệm mới.',
    levels: {
      low: { label: 'Thấp', text: 'Bạn thiên về thực tế, ưa điều quen thuộc và giải pháp cụ thể hơn là ý tưởng trừu tượng. Điểm mạnh: nhất quán, không bị cuốn theo trào lưu. Cần lưu ý: dễ bỏ qua góc nhìn mới khi mọi thứ đã thành nếp.' },
      mid: { label: 'Trung bình', text: 'Bạn cân bằng giữa thực tế và trí tưởng tượng: mở với cái mới khi thấy có ích, nhưng vẫn cần nền tảng chắc chắn. Học hỏi điều mới theo nhịp của mình là cách giữ sự tươi mới.' },
      high: { label: 'Cao', text: 'Bạn tò mò, giàu liên tưởng, thích ý tưởng và trải nghiệm mới. Điểm mạnh: sáng tạo, học nhanh. Cần lưu ý: dễ chán khi công việc lặp lại; hãy gắn sự tò mò với một cam kết dài hơi.' },
    },
  },
  conscientiousness: {
    name: 'Tận tâm', short: 'C', glyph: '◇', color: '#6ee7c8',
    desc: 'Mức kỷ luật, ngăn nắp và kiên trì hoàn tất việc đã bắt đầu.',
    levels: {
      low: { label: 'Thấp', text: 'Bạn linh hoạt, ứng biến nhanh nhưng dễ bỏ dở kế hoạch hoặc trì hoãn. Điểm mạnh: không cứng nhắc. Cần lưu ý: hạ ngưỡng kỳ vọng xuống mức “làm được 5 phút” và dùng cấu trúc ngoài (danh sách 3 việc/ngày, hẹn giờ) thay vì chờ động lực.' },
      mid: { label: 'Trung bình', text: 'Bạn có thể có kỷ luật khi việc đủ quan trọng, nhưng dễ buông khi mệt hoặc chán. Điểm mạnh: linh hoạt mà vẫn hoàn tất được việc. Cần lưu ý: cố định thời gian cho 1–2 ưu tiên thay vì dựa vào cảm hứng.' },
      high: { label: 'Cao', text: 'Bạn ngăn nắp, có trách nhiệm, làm việc có kế hoạch và đáng tin. Điểm mạnh: hoàn tất xuất sắc. Cần lưu ý: dễ cầu toàn, tự ép và khó nghỉ ngơi — hãy phân biệt “đủ tốt” với “hoàn hảo”.' },
    },
  },
  extraversion: {
    name: 'Hướng ngoại', short: 'E', glyph: '☀', color: '#ffd27a',
    desc: 'Mức năng lượng xã hội, sự cởi mở với đám đông và nhu cầu kích thích.',
    levels: {
      low: { label: 'Thấp', text: 'Bạn hướng nội: nạp năng lượng khi ở một mình, thích tương tác ít nhưng sâu. Điểm mạnh: suy nghĩ kỹ, lắng nghe tốt. Cần lưu ý: đừng lấy chuẩn “luôn vui vẻ, nói nhiều” để đánh giá mình; giữ thời gian riêng mỗi ngày và chủ động hẹn 1–2 người thân thiết.' },
      mid: { label: 'Trung bình', text: 'Bạn là người hướng ngoại vừa phải: tận hưởng các buổi gặp gỡ nhưng vẫn cần thời gian một mình để hồi sức. Cân bằng giữa ra ngoài và ở nhà là liều thuốc của bạn.' },
      high: { label: 'Cao', text: 'Bạn năng động, dễ bắt chuyện, thích đông vui và được chú ý. Điểm mạnh: khởi xướng, kết nối. Cần lưu ý: dễ quá tải lịch xã hội và trì hoãn việc cần ngồi yên — hãy giữ khoảng trống trong tuần.' },
    },
  },
  agreeableness: {
    name: 'Dễ chịu', short: 'A', glyph: '♡', color: '#ff9ab5',
    desc: 'Mức đồng cảm, nhường nhịn và quan tâm đến người khác.',
    levels: {
      low: { label: 'Thấp', text: 'Bạn thẳng thắn, cạnh tranh và đặt quyền lợi của mình lên trước. Điểm mạnh: dám nói thật, không bị lợi dụng. Cần lưu ý: dễ xung đột không đáng có — thử hỏi “điều họ cần là gì?” trước khi phản biện.' },
      mid: { label: 'Trung bình', text: 'Bạn hợp tác được nhưng vẫn giữ được lập trường khi cần. Điểm mạnh: cân bằng giữa hòa khí và tính chính trực.' },
      high: { label: 'Cao', text: 'Bạn đồng cảm, biết lắng nghe, sẵn lòng nhường nhịn để giữ hòa khí. Điểm mạnh: dễ được yêu mến. Cần lưu ý: dễ nuốt giận, khó nói “không” — hãy tập nói yêu cầu của mình bằng câu ngắn, không viện lý do.' },
    },
  },
  neuroticism: {
    name: 'Nhạy cảm cảm xúc', short: 'N', glyph: '≋', color: '#8fb8ff',
    desc: 'Mức dao động cảm xúc và khuynh hướng lo lắng, căng thẳng trước áp lực.',
    levels: {
      low: { label: 'Thấp', text: 'Bạn khá bình thản, ít lo lắng, cảm xúc ổn định trước áp lực. Điểm mạnh: vững vàng. Cần lưu ý: đôi khi có thể xem nhẹ cảm xúc của người khác nhạy hơn mình — lắng nghe thay vì vội khuyên “đừng lo”.' },
      mid: { label: 'Trung bình', text: 'Bạn có những đợt căng thẳng, lo lắng vừa phải, thường qua sau khi tình huống lắng xuống. Hãy chú ý nhịp ngủ và ghi lại khi nào căng thẳng tăng để nhận ra khuôn mẫu.' },
      high: { label: 'Cao', text: 'Bạn nhạy cảm, dễ lo và dễ dao động cảm xúc trước áp lực hoặc bất định. Điểm mạnh: nhận ra nguy cơ sớm, giàu đồng cảm. Cần lưu ý: khi cảm xúc lên đỉnh, đừng ra quyết định lớn và đừng tin tuyệt đối suy nghĩ “mọi chuyện sẽ tệ”; hít thở chậm rồi kiểm tra bằng chứng.' },
    },
  },
};

export const ATTACHMENT_STYLES = {
  secure: {
    key: 'secure', label: 'Gắn bó an toàn', tone: 'ok',
    text: 'Bạn tin rằng mình đáng được yêu và người quan trọng sẽ còn ở đó khi cần. Bạn có thể gần gũi mà không mất mình, cũng có thể ở một mình mà không thấy bị bỏ rơi. Đây là nền tảng quan hệ tốt — hãy dùng nó để chọn người xứng đáng và giữ ranh giới lành mạnh.',
  },
  anxious: {
    key: 'anxious', label: 'Lo âu – bám đuổi', tone: 'watch',
    text: 'Bạn khao khát gần gũi nhưng dễ bất an về việc mình có được yêu hay không; hay dò xét, kiểm tra, hoặc thu mình để “thử” người kia còn quan tâm không. Thường có nguồn từ việc người lớn xưa kia lúc nóng lúc lạnh. Cách giảm: nói thẳng nhu cầu (“mình cần cậu xác nhận một câu”) thay vì thử lòng, hẹn giờ hoãn 15 phút trước khi nhắn khi đang lo, và chọn một người thật sự nhất quán.',
  },
  avoidant: {
    key: 'avoidant', label: 'Né tránh – xa cách', tone: 'watch',
    text: 'Bạn đề cao tự lập, thấy khó mở lòng và thường lùi ra khi quan hệ trở nên quá thân thiết. Thường có nguồn từ việc kỷ luật/đối đầu hoặc bị tổn thương khi dựa vào ai đó. Cách giảm: mỗi tuần chia sẻ một chuyện nhỏ (không cần kể hết), để ý phản xạ “tự xoay xở một mình” và thử nhờ giúp đỡ một việc cụ thể.',
  },
  fearful: {
    key: 'fearful', label: 'Sợ hãi – né tránh', tone: 'warn',
    text: 'Bạn vừa khao khát vừa sợ sự gần gũi: muốn được yêu nhưng cũng sợ bị làm tổn thương nên vừa tiến vừa lùi. Đây thường là hệ quả của những quan hệ không an toàn kéo dài. Cách giảm: đi chậm với một người nhất quán, đặt ngôn ngữ cho cảm giác lẫn lộn, và cân nhắc trị liệu tâm lý để làm việc với tổn thương gắn bó gốc.',
  },
};

export const SCALES = [
  {
    id: 'phq9', code: 'PHQ-9', scoring: 'sum',
    title: 'Sàng lọc trầm cảm',
    instrument: 'Patient Health Questionnaire-9',
    period: '2 tuần qua',
    core: true,
    intro: 'Trong 2 tuần qua, bạn bị làm phiền bởi những vấn đề sau bao nhiêu ngày?',
    options: LIKERT.freq4,
    items: PHQ_ITEMS,
    max: 27,
    bands: [
      { max: 4, key: 'minimal', label: 'Tối thiểu', tone: 'ok', text: 'Không có dấu hiệu trầm cảm đáng kể trong 2 tuần qua. Tâm trạng dao động nhẹ là bình thường — chỉ cần giữ nếp ngủ, vận động và kết nối.' },
      { max: 9, key: 'mild', label: 'Nhẹ', tone: 'watch', text: 'Có vài triệu chứng mức nhẹ. Chưa phải trầm cảm lâm sàng nhưng là tín hiệu nên nghiêm túc lắng nghe: ưu tiên giấc ngủ, vận động và nói chuyện với một người tin cậy; đánh giá lại sau 2 tuần.' },
      { max: 14, key: 'moderate', label: 'Trung bình', tone: 'warn', text: 'Triệu chứng mức trung bình, đủ để ảnh hưởng đến học tập/công việc và quan hệ. Khuyến nghị gặp chuyên gia tâm lý hoặc bác sĩ để đánh giá đầy đủ; liệu pháp hành vi-nhận thức (CBT) có bằng chứng mạnh cho mức này.' },
      { max: 19, key: 'moderately-severe', label: 'Trung bình nặng', tone: 'high', text: 'Triệu chứng nặng rõ rệt. Bạn nên đặt lịch đánh giá chuyên môn sớm (trong 1–2 tuần) và nói thật với một người thân để được đồng hành; đừng tự xoay xở một mình.' },
      { max: 27, key: 'severe', label: 'Nặng', tone: 'danger', text: 'Mức rất nặng, cần được chuyên gia tâm lý/bác sĩ tâm thần đánh giá sớm. Hãy gọi một trong các đường dây hỗ trợ ở trên hoặc đến phòng khám tâm thần gần nhất; nếu có ý nghĩ tự làm hại, hãy gọi 115 ngay.' },
    ],
  },
  {
    id: 'gad7', code: 'GAD-7', scoring: 'sum',
    title: 'Sàng lọc lo âu',
    instrument: 'Generalized Anxiety Disorder-7',
    period: '2 tuần qua',
    core: true,
    intro: 'Trong 2 tuần qua, bạn bị làm phiền bởi những vấn đề sau bao nhiêu ngày?',
    options: LIKERT.freq4,
    items: GAD_ITEMS,
    max: 21,
    bands: [
      { max: 4, key: 'minimal', label: 'Tối thiểu', tone: 'ok', text: 'Mức lo âu thấp, trong ngưỡng bình thường. Vẫn có ích khi nhận ra những lúc lo lắng thoáng qua và gọi tên nó.' },
      { max: 9, key: 'mild', label: 'Nhẹ', tone: 'watch', text: 'Lo âu mức nhẹ — có thể là phản ứng với áp lực hiện tại. Hãy giới hạn thời gian “lo có chủ đích” (10 phút/ngày), viết ra điều lo, và thử thở 4–6 (hít 4 giây, thở 6 giây) khi căng.' },
      { max: 14, key: 'moderate', label: 'Trung bình', tone: 'warn', text: 'Lo âu mức trung bình, bắt đầu ảnh hưởng đến sinh hoạt. Nên gặp chuyên gia tâm lý để đánh giá; các can thiệp CBT cho lo âu và kỹ thuật phơi nhiễm có bằng chứng tốt. Tránh để lo âu quyết định việc bạn né tránh.' },
      { max: 21, key: 'severe', label: 'Nặng', tone: 'high', text: 'Lo âu mức nặng, gần như hằng ngày. Bạn nên liên hệ chuyên gia tâm lý/bác sĩ tâm thần sớm; nếu cơn lo âu kèm tim đập nhanh, khó thở hoặc hoảng loạn, hãy đi khám để loại trừ nguyên nhân cơ thể và được hỗ trợ phù hợp.' },
    ],
  },
  {
    id: 'pss10', code: 'PSS-10', scoring: 'sum',
    title: 'Căng thẳng cảm nhận',
    instrument: 'Perceived Stress Scale-10',
    period: '1 tháng qua',
    core: true,
    intro: 'Trong 1 tháng qua, bạn có những suy nghĩ và cảm xúc này thường xuyên đến mức nào?',
    options: LIKERT.freq5,
    items: PSS_ITEMS,
    max: 40,
    bands: [
      { max: 13, key: 'low', label: 'Thấp', tone: 'ok', text: 'Mức căng thẳng cảm nhận thấp: bạn thấy mình kiểm soát được cuộc sống và ít bị áp lực đè nặng. Hãy giữ những thói quen đang giúp bạn ổn định.' },
      { max: 26, key: 'moderate', label: 'Trung bình', tone: 'watch', text: 'Mức căng thẳng trung bình — phổ biến ở người đang học/làm dưới nhiều kỳ hạn. Hãy rà soát danh sách việc: bớt một việc không cần, đặt ranh giới giờ làm, và bảo vệ giấc ngủ trước khi thêm việc mới.' },
      { max: 40, key: 'high', label: 'Cao', tone: 'warn', text: 'Mức căng thẳng cao, cảm giác quá tải và mất kiểm soát khá thường xuyên. Cơ thể lâu dài dễ mất ngủ, đau đầu, giảm miễn dịch. Cần chủ động giảm tải thật sự (thương lượng kỳ hạn, nói không, nhờ giúp đỡ) và cân nhắc trao đổi với chuyên gia nếu kéo dài trên 4 tuần.' },
    ],
  },
  {
    id: 'big5', code: 'Mini-IPIP', scoring: 'big5',
    title: 'Năm nét tính cách lớn',
    instrument: 'Mini-IPIP (Donnellan et al., 2006)',
    period: 'nhìn chung về bạn',
    core: false,
    intro: 'Với mỗi câu, chọn mức độ bạn đồng ý khi nói về bản thân nói chung.',
    options: LIKERT.agree5,
    items: BIG5_ITEMS,
    max: 5,
  },
  {
    id: 'rses', code: 'RSES', scoring: 'sum',
    title: 'Lòng tự trọng',
    instrument: 'Rosenberg Self-Esteem Scale',
    period: 'nhìn chung về bạn',
    core: false,
    intro: 'Dưới đây là những cảm nhận về chính bạn. Chọn mức độ đồng ý với từng câu.',
    options: LIKERT.rses4,
    items: RSES_ITEMS,
    max: 40,
    bands: [
      { max: 15, key: 'low', label: 'Thấp', tone: 'watch', text: 'Lòng tự trọng thấp: bạn có xu hướng đánh giá mình khắt khe và xem nhẹ giá trị bản thân. Đây không phải “tính cách cố định”. Hãy ghi lại mỗi ngày 1 việc mình làm được hoặc 1 điều tử tế mình đã làm; thử thách câu “mình vô dụng” bằng bằng chứng cụ thể; cân nhắc trị liệu nếu đi kèm trầm cảm.' },
      { max: 25, key: 'mid', label: 'Trung bình', tone: 'ok', text: 'Lòng tự trọng ở mức trung bình: bạn chấp nhận mình được phần lớn thời gian nhưng vẫn dao động trước lời phê bình hoặc thất bại. Chú ý tách “việc mình làm sai” khỏi “con người mình”.' },
      { max: 40, key: 'high', label: 'Cao', tone: 'ok', text: 'Lòng tự trọng cao: bạn nhìn mình bằng con mắt tương đối công bằng và tin vào giá trị bản thân. Hãy giữ sự khiêm tốn để điểm này không chuyển thành tự mãn hoặc phòng vệ trước phản hồi.' },
    ],
  },
  {
    id: 'attachment', code: 'Gắn bó', scoring: 'attachment',
    title: 'Kiểu gắn bó trong quan hệ',
    instrument: 'Bản tham khảo 12 câu theo mô hình hai chiều lo âu – né tránh (ECR)',
    period: 'các mối quan hệ thân thiết',
    core: false,
    intro: 'Nghĩ về người thân hoặc đối phương gần đây nhất, chọn mức độ đồng ý với từng câu.',
    options: LIKERT.agree5,
    items: ATTACHMENT_ITEMS,
    max: 5,
  },
];

export const SCALE_BY_ID = Object.fromEntries(SCALES.map((s) => [s.id, s]));

export function allItems() {
  return SCALES.flatMap((s) => s.items.map((it) => ({ ...it, scaleId: s.id })));
}

export const TOTAL_ITEMS = allItems().length;
