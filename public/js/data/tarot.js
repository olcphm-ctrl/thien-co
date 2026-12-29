// Bộ 78 lá Tarot — 22 Ẩn chính + 56 Ẩn phụ (4 chất × 14 hạng), nghĩa xuôi / ngược.
// Hệ biểu tượng tham khảo theo truyền thống Rider–Waite–Smith, diễn đạt lại bằng tiếng Việt.

export const SUITS = {
  wands: { key: 'wands', name: 'Gậy', en: 'Wands', element: 'Lửa', color: '#ff9a6b', theme: 'hành động, đam mê, sáng tạo, ý chí' },
  cups: { key: 'cups', name: 'Cốc', en: 'Cups', element: 'Nước', color: '#8fb8ff', theme: 'cảm xúc, quan hệ, trực giác, chữa lành' },
  swords: { key: 'swords', name: 'Kiếm', en: 'Swords', element: 'Khí', color: '#c7d2ea', theme: 'tư duy, sự thật, xung đột, quyết định' },
  pentacles: { key: 'pentacles', name: 'Đồng Xu', en: 'Pentacles', element: 'Đất', color: '#a8d08c', theme: 'tiền bạc, công việc, sức khỏe, hiện thực' },
};

export const RANKS = {
  1: 'Át', 2: 'Hai', 3: 'Ba', 4: 'Bốn', 5: 'Năm', 6: 'Sáu', 7: 'Bảy', 8: 'Tám', 9: 'Chín', 10: 'Mười',
  11: 'Tiểu Đồng', 12: 'Kỵ Sĩ', 13: 'Hoàng Hậu', 14: 'Vua',
};

export const RANK_EN = {
  1: 'Ace', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine', 10: 'Ten',
  11: 'Page', 12: 'Knight', 13: 'Queen', 14: 'King',
};

const MAJOR = [
  [0, 'Kẻ Khờ', 'The Fool', ['khởi đầu', 'hồn nhiên', 'niềm tin', 'tự do'], 'Một khởi đầu tươi mới đang mở ra; hãy bước đi với lòng tin và sự tò mò của kẻ chưa biết sợ.', ['liều lĩnh', 'thiếu chuẩn bị', 'sợ bước đi'], 'Bạn đang lao vào mà không nhìn đường, hoặc ngược lại, do dự quá lâu trước một cánh cửa mới.'],
  [1, 'Nhà Ảo Thuật', 'The Magician', ['ý chí', 'năng lực', 'hiện thực hóa'], 'Bạn đã có đủ công cụ trong tay; lúc này là lúc tập trung ý chí và biến ý tưởng thành hành động.', ['thao túng', 'phân tán', 'tự nghi ngờ'], 'Năng lực bị dùng sai chỗ, hoặc bạn đang nghi ngờ chính khả năng của mình.'],
  [2, 'Nữ Tư Tế', 'The High Priestess', ['trực giác', 'bí mật', 'nội tâm'], 'Câu trả lời nằm bên trong; hãy lắng nghe trực giác và tôn trọng những gì chưa sẵn sàng lộ diện.', ['bỏ qua trực giác', 'che giấu', 'mất kết nối nội tâm'], 'Bạn đang phớt lờ tiếng nói bên trong hoặc giữ kín cảm xúc đến mức tự cô lập.'],
  [3, 'Nữ Hoàng', 'The Empress', ['sinh sản', 'nuôi dưỡng', 'sắc đẹp', 'thịnh vượng'], 'Một giai đoạn nở hoa: sự sáng tạo, chăm sóc và thịnh vượng đang được nuôi dưỡng.', ['bỏ bê bản thân', 'phụ thuộc', 'cạn sáng tạo'], 'Bạn đang cho đi quá nhiều mà quên chăm sóc chính mình, hoặc sợ sự nở rộ của mình.'],
  [4, 'Hoàng Đế', 'The Emperor', ['trật tự', 'quyền lực', 'kỷ luật', 'nền tảng'], 'Hãy dựng cấu trúc, đặt ra luật chơi rõ ràng và chịu trách nhiệm như người đứng đầu.', ['độc đoán', 'cứng nhắc', 'mất kiểm soát'], 'Quyền lực đang bị dùng để khống chế, hoặc bạn đang thiếu một khung kỷ luật đủ vững.'],
  [5, 'Giáo Hoàng', 'The Hierophant', ['truyền thống', 'niềm tin', 'học hỏi', 'cộng đồng'], 'Bạn học được điều gì đó từ truyền thống, từ một người thầy hoặc một cộng đồng có nền tảng chung.', ['giáo điều', 'nổi loạn', 'khác biệt'], 'Bạn thấy cần thoát khỏi khuôn mẫu cũ hoặc tự tìm con đường tâm linh riêng.'],
  [6, 'Đôi Tình Nhân', 'The Lovers', ['tình yêu', 'lựa chọn', 'hòa hợp', 'giá trị'], 'Một mối kết nối hoặc một lựa chọn quan trọng đòi hỏi bạn phải trung thực với điều mình thật sự coi trọng.', ['bất hòa', 'lựa chọn lệch lạc', 'phân vân'], 'Sự mâu thuẫn giữa trái tim và lý trí đang khiến bạn chưa thể cam kết.'],
  [7, 'Cỗ Xe Chiến Thắng', 'The Chariot', ['ý chí', 'tiến tới', 'chiến thắng', 'kiểm soát'], 'Hãy nắm dây cương, giữ mục tiêu và tiến về phía trước dù có lực kéo ngược chiều.', ['mất phương hướng', 'mất kiểm soát', 'chững lại'], 'Bạn đang cố đi khi chưa thống nhất được các phần bên trong, hoặc sợ phải tiến lên.'],
  [8, 'Sức Mạnh', 'Strength', ['can đảm', 'dịu dàng', 'bản lĩnh', 'kiên nhẫn'], 'Sức mạnh thật sự là thuần phục bản năng bằng lòng trắc ẩn và sự điềm tĩnh.', ['bất an', 'mất tự chủ', 'tự nghi ngờ'], 'Bạn đang để nỗi sợ hoặc cơn nóng giận điều khiển thay vì đối thoại với chúng.'],
  [9, 'Ẩn Sĩ', 'The Hermit', ['chiêm nghiệm', 'cô tịch', 'minh triết'], 'Hãy tạm rút lui khỏi ồn ào để tự tìm câu trả lời; ánh sáng của bạn nằm ở bên trong.', ['cô lập', 'sợ một mình', 'từ chối lời khuyên'], 'Sự tách biệt đã thành trốn tránh; bạn cần một người đồng hành hoặc một góc nhìn mới.'],
  [10, 'Bánh Xe Số Phận', 'Wheel of Fortune', ['chu kỳ', 'may mắn', 'biến chuyển', 'định mệnh'], 'Một chu kỳ mới đang xoay; hãy đón nhận thay đổi và nắm lấy thời điểm thuận lợi.', ['vận xấu', 'lặp lại vòng cũ', 'chống lại thay đổi'], 'Bạn đang cố giữ thứ đã hết chu kỳ; hãy xem lại bài học đang lặp lại.'],
  [11, 'Công Lý', 'Justice', ['công bằng', 'sự thật', 'nhân quả', 'quyết định'], 'Một quyết định cần được đưa ra dựa trên sự thật, công bằng và trách nhiệm với hậu quả.', ['thiên vị', 'né tránh sự thật', 'nhân quả chưa đến'], 'Bạn đang tránh né trách nhiệm hoặc tự xử nặng mình quá mức.'],
  [12, 'Người Treo', 'The Hanged Man', ['buông bỏ', 'góc nhìn mới', 'chờ đợi', 'hy sinh có ý nghĩa'], 'Hãy dừng lại và nhìn vấn đề từ chiều ngược lại; sự chờ đợi này có chủ đích.', ['trì hoãn vô nghĩa', 'chần chừ', 'mất phương hướng'], 'Bạn đang mắc kẹt trong sự chờ đợi mà không rút ra được bài học nào.'],
  [13, 'Tử Thần', 'Death', ['kết thúc', 'chuyển hóa', 'tái sinh', 'buông bỏ'], 'Một giai đoạn đã đến hồi kết; hãy để nó kết thúc sạch sẽ để cái mới có chỗ sinh ra.', ['chống lại kết thúc', 'sợ thay đổi', 'kéo dài quá hạn'], 'Bạn đang cố giữ một thứ đã chết về mặt năng lượng; buông ra là điều cần thiết.'],
  [14, 'Tiết Chế', 'Temperance', ['cân bằng', 'điều độ', 'hòa giải', 'chữa lành'], 'Hãy pha trộn các mặt đối lập với liều lượng vừa phải; sự chữa lành đến từ nhịp điệu, không phải cực đoan.', ['mất cân bằng', 'thái quá', 'nóng vội'], 'Bạn đang đẩy mọi thứ tới cực đoan; hãy trở lại nhịp chậm và lắng nghe cơ thể.'],
  [15, 'Ác Quỷ', 'The Devil', ['ràng buộc', 'ham muốn', 'bóng tối', 'phụ thuộc'], 'Một sự trói buộc — thói quen, mối quan hệ hoặc ham muốn — đang chi phối bạn; xiềng xích thường lỏng hơn bạn tưởng.', ['giải thoát', 'rũ bỏ', 'nhìn rõ bóng tối'], 'Bạn bắt đầu nhìn rõ điều đang giam mình và đủ sức để tháo bỏ nó.'],
  [16, 'Tòa Tháp', 'The Tower', ['đổ vỡ', 'biến cố', 'sự thật phơi bày', 'thức tỉnh'], 'Một cấu trúc giả tạo có thể sụp đổ; cú sốc này dọn chỗ cho sự thật.', ['trì hoãn đổ vỡ', 'sợ biến cố', 'thay đổi nhỏ'], 'Bạn đang chống lại sự thay đổi đã đến lúc phải xảy ra, hoặc đổ vỡ đang diễn ra âm thầm bên trong.'],
  [17, 'Vì Sao', 'The Star', ['hy vọng', 'chữa lành', 'cảm hứng', 'niềm tin'], 'Sau cơn bão là bầu trời yên; hãy tin vào tương lai và để mình được chữa lành.', ['mất niềm tin', 'bi quan', 'tuyệt vọng'], 'Bạn đang khép lòng với hy vọng; hãy để ai đó giữ ngọn lửa ấy giùm bạn một lúc.'],
  [18, 'Mặt Trăng', 'The Moon', ['bất an', 'ảo giác', 'vô thức', 'trực giác'], 'Mọi thứ chưa rõ ràng như trong sương; đừng vội tin mọi nỗi sợ, hãy lắng nghe trực giác.', ['sáng tỏ', 'giải tỏa lo âu', 'sự thật lộ ra'], 'Sương đang tan dần; những điều bị che giấu bắt đầu hiện rõ.'],
  [19, 'Mặt Trời', 'The Sun', ['niềm vui', 'thành công', 'sức sống', 'sự thật'], 'Ánh sáng đang chiếu rọi mọi thứ; hãy cho phép mình vui, tỏa sáng và được công nhận.', ['u ám tạm thời', 'trì hoãn niềm vui', 'thiếu tự tin'], 'Niềm vui vẫn ở đó nhưng đang bị mây che; hãy tìm lại điều làm bạn thật sự rạng rỡ.'],
  [20, 'Phán Xét', 'Judgement', ['thức tỉnh', 'tiếng gọi', 'tái sinh', 'tha thứ'], 'Một tiếng gọi bên trong đang mời bạn nhìn lại quá khứ, tha thứ và bước sang chương mới.', ['tự trách', 'sợ phán xét', 'bỏ lỡ tiếng gọi'], 'Bạn đang bắt mình phải chịu phán quyết thay vì lắng nghe điều mình cần học.'],
  [21, 'Thế Giới', 'The World', ['hoàn tất', 'viên mãn', 'tổng kết', 'thành tựu'], 'Một chu kỳ đã hoàn thành trọn vẹn; hãy đón nhận thành quả và chuẩn bị cho vòng xoay tiếp theo.', ['dang dở', 'thiếu chốt', 'sợ kết thúc'], 'Bạn còn một bước nữa mới khép lại được chu kỳ; đừng bỏ dở trước vạch đích.'],
];

// [suit, num, keysUp, textUp, keysRev, textRev]
const MINOR = [
  // ---------- GẬY (Wands) ----------
  ['wands', 1, ['khởi đầu', 'cảm hứng', 'ý tưởng mới'], 'Một tia lửa sáng tạo vừa lóe lên; đây là lúc bắt tay vào việc trước khi cảm hứng nguội.', ['chần chừ', 'ý tưởng bị dập tắt', 'thiếu động lực'], 'Bạn có ý tưởng nhưng đang trì hoãn hoặc để người khác dội nước lạnh.'],
  ['wands', 2, ['kế hoạch', 'lựa chọn hướng đi', 'tầm nhìn'], 'Bạn đang đứng trước hai hướng và có đủ tầm nhìn để chọn; hãy lập kế hoạch rồi bước ra khỏi cửa.', ['sợ bước đi', 'kế hoạch dang dở', 'do dự'], 'Bạn đã vạch ra đường nhưng vẫn đứng yên vì sợ chọn sai.'],
  ['wands', 3, ['mở rộng', 'tầm nhìn xa', 'chờ kết quả'], 'Những gì bạn gieo đang đơm hoa; hãy mở rộng chân trời và kiên nhẫn chờ con tàu về.', ['trì hoãn', 'thiếu tầm nhìn', 'chuyện xa trục trặc'], 'Kế hoạch dài hạn gặp vật cản; hãy xem lại bạn đang hướng tới điều gì.'],
  ['wands', 4, ['lễ hội', 'thành quả', 'an cư'], 'Một cột mốc đáng mừng đang đến; hãy cho phép mình tận hưởng thành quả cùng người thân.', ['mừng vội', 'bất hòa nhỏ', 'thiếu ổn định'], 'Niềm vui chưa trọn vẹn hoặc bạn chưa cho phép mình thư giãn sau nỗ lực.'],
  ['wands', 5, ['cạnh tranh', 'xung đột', 'đối kháng'], 'Một cuộc tranh đua đang diễn ra; hãy dùng nó để rèn kỹ năng thay vì chỉ để thắng.', ['né xung đột', 'căng thẳng ngầm', 'hòa giải'], 'Bạn tránh va chạm, nhưng căng thẳng vẫn âm ỉ và cần được nói ra.'],
  ['wands', 6, ['chiến thắng', 'được ghi nhận', 'tự hào'], 'Nỗ lực của bạn được nhìn thấy; hãy đón nhận lời khen mà không thu nhỏ mình.', ['chậm được ghi nhận', 'sợ thất bại', 'thiếu tự tin'], 'Bạn đang làm tốt nhưng chưa được công nhận, hoặc không dám nhận phần thắng của mình.'],
  ['wands', 7, ['bảo vệ quan điểm', 'kiên định', 'áp lực'], 'Bạn phải đứng vững để bảo vệ điều mình đã xây; hãy chọn trận chiến đáng đánh.', ['quá phòng thủ', 'kiệt sức', 'bỏ cuộc'], 'Bạn đang chống đỡ mọi phía và kiệt sức vì không biết lúc nào nên buông.'],
  ['wands', 8, ['tin nhắn', 'chuyển động nhanh', 'tin tức'], 'Một tin tức hoặc sự thay đổi đang đến rất nhanh; hãy chuẩn bị đón nhận.', ['trì hoãn', 'hiểu lầm', 'chậm chạp'], 'Thông tin bị tắc nghẽn hoặc bạn đang chần chừ trước một bước tiến đã sẵn sàng.'],
  ['wands', 9, ['bền bỉ', 'phòng bị', 'gần đích'], 'Bạn đã gần đích dù đã mệt; hãy giữ vững vài bước cuối và tin vào những gì đã tích lũy.', ['kiệt sức', 'đa nghi', 'cố chấp'], 'Bạn đang cố giữ một thứ đã không còn xứng đáng với sức mình.'],
  ['wands', 10, ['gánh nặng', 'quá tải', 'trách nhiệm'], 'Bạn đang gánh quá nhiều trên một đôi vai; hãy nhận diện phần việc có thể chia sẻ hoặc bỏ xuống.', ['buông bớt', 'từ chối', 'giải tỏa'], 'Bạn học cách đặt xuống điều không thuộc về mình; nhẹ đi là được phép.'],
  ['wands', 11, ['tin nhắn sáng tạo', 'nhiệt huyết mới', 'tò mò'], 'Một thông điệp đầy năng lượng mới đang đến; hãy để sự tò mò dẫn bạn thử điều mới.', ['thiếu định hướng', 'hời hợt', 'thất vọng'], 'Nhiệt huyết đến nhanh mà đi cũng nhanh vì thiếu mục tiêu cụ thể.'],
  ['wands', 12, ['phiêu lưu', 'bốc đồng', 'quyến rũ'], 'Một lực đẩy táo bạo thúc bạn lên đường; hãy tận dụng sự liều lĩnh có tính toán.', ['hấp tấp', 'nóng nảy', 'thay đổi thất thường'], 'Bạn đang hành động theo bốc đồng và bỏ dở việc mình đã bắt đầu.'],
  ['wands', 13, ['tự tin', 'sáng tạo', 'sức thu hút'], 'Bạn tỏa sáng bằng sự tự tin và năng lượng sáng tạo; hãy để cá tính dẫn đường.', ['ghen tị', 'cầu toàn', 'kiệt sức vì chứng minh'], 'Bạn đang đòi hỏi bản thân quá mức để giữ hình ảnh rạng rỡ.'],
  ['wands', 14, ['lãnh đạo', 'tầm nhìn', 'dám nghĩ dám làm'], 'Hãy hành xử như người cầm ngọn lửa: nhìn xa, quyết đoán và truyền lửa cho người khác.', ['độc đoán', 'nóng nảy', 'tự cao'], 'Bạn đang áp đặt ý chí của mình lên người khác thay vì dẫn dắt bằng tầm nhìn.'],

  // ---------- CỐC (Cups) ----------
  ['cups', 1, ['tình cảm mới', 'lòng trắc ẩn', 'mở lòng'], 'Một dòng cảm xúc mới đang khởi lên; hãy đón nhận nó mà không vội phán xét.', ['bế tắc cảm xúc', 'tự ti', 'kìm nén'], 'Bạn đang đóng cốc của mình lại vì sợ bị tổn thương; mở lòng cần thời gian.'],
  ['cups', 2, ['kết nối', 'hòa hợp', 'tình yêu đôi lứa'], 'Hai người đang gặp nhau ở tầng cảm xúc thật; hãy trân trọng và vun đắp sự đồng điệu này.', ['mất cân bằng', 'bất hòa', 'sợ gắn kết'], 'Mối quan hệ đang lệch nhịp hoặc một trong hai bên sợ phải thân mật hơn.'],
  ['cups', 3, ['tình bạn', 'cộng đồng', 'ăn mừng'], 'Tình bạn và sự sẻ chia đang nâng đỡ bạn; hãy cho mình được vui cùng người khác.', ['cô lập', 'tin đồn', 'chọn bạn sai'], 'Bạn đang rút khỏi đám đông hoặc ở trong một nhóm khiến bạn không được là chính mình.'],
  ['cups', 4, ['chán nản', 'bỏ lỡ cơ hội', 'thu mình'], 'Bạn đang nhìn vào cái đã mất đến mức không thấy cơ hội mới đang đưa tới trước mặt.', ['tỉnh lại', 'đón nhận', 'buông bực bội'], 'Bạn bắt đầu để ý những gì còn lại và cho phép mình đón nhận điều mới.'],
  ['cups', 5, ['mất mát', 'tiếc nuối', 'đau buồn'], 'Một mất mát đang cần được thương tiếc; hãy nhìn quanh — vẫn còn những gì chưa mất.', ['chấp nhận', 'hồi phục', 'hướng về phía trước'], 'Nỗi buồn đang nguôi dần; bạn bắt đầu nâng mình lên sau đổ vỡ.'],
  ['cups', 6, ['hoài niệm', 'quà tặng', 'sự ngọt ngào'], 'Một kỷ niệm, người cũ hoặc món quà ngọt ngào đang ghé lại; hãy đón nhận mà không mắc kẹt.', ['mắc kẹt quá khứ', 'trưởng thành', 'rời tổ'], 'Bạn cần lớn lên khỏi ký ức cũ, dù nó từng là nơi an toàn của mình.'],
  ['cups', 7, ['lựa chọn', 'ảo tưởng', 'nhiều lời mời'], 'Có nhiều lựa chọn hấp dẫn xuất hiện; hãy tỉnh táo phân biệt giấc mơ với khả năng thật.', ['sáng tỏ', 'thực tế', 'tỉnh mộng'], 'Sương ảo đang tan; bạn nhìn lại và chọn được điều thực sự khả thi.'],
  ['cups', 8, ['rời đi', 'tìm ý nghĩa sâu hơn', 'bỏ lại an toàn'], 'Bạn đang rời điều đủ tốt nhưng không còn nuôi dưỡng mình; hãy đi tìm ý nghĩa lớn hơn.', ['sợ bước đi', 'quay lại', 'lạc lối'], 'Bạn vẫn chưa dám rời hoặc đã quay lại vì sợ điều chưa biết.'],
  ['cups', 9, ['ước nguyện thành hiện thực', 'hài lòng', 'sung túc'], 'Một điều bạn ao ước đang thành hình; hãy tận hưởng sự đủ đầy mà không xấu hổ.', ['tham lam', 'thất vọng', 'tìm kiếm bên ngoài'], 'Bạn đã đạt được điều mong muốn nhưng vẫn thấy trống rỗng; hãy nhìn lại điều mình thật sự cần.'],
  ['cups', 10, ['hạnh phúc gia đình', 'hòa thuận', 'trọn vẹn'], 'Sự hòa thuận và tình thân đang chở che bạn; hãy vun đắp mái ấm này.', ['bất hòa', 'vẻ ngoài hạnh phúc', 'xa cách'], 'Bức tranh gia đình trông êm ấm từ bên ngoài nhưng có khoảng cách chưa được nói ra.'],
  ['cups', 11, ['tin nhắn cảm xúc', 'trực giác', 'ngây thơ'], 'Một lời nhắn từ trái tim hoặc trực giác đang gõ cửa; hãy lắng nghe bằng sự hồn nhiên.', ['bất an', 'mơ mộng quá mức', 'nhạy cảm quá đà'], 'Cảm xúc dễ vỡ và bạn dễ hiểu lầm ý người khác vì quá nhạy.'],
  ['cups', 12, ['lời cầu hôn', 'lãng mạn', 'theo trái tim'], 'Một lời mời lãng mạn hoặc một lý tưởng đẩy bạn theo tiếng gọi của con tim.', ['hão huyền', 'thất thường', 'lời hứa suông'], 'Bạn đang yêu một ý tưởng nhiều hơn một con người, hoặc hứa nhiều hơn làm.'],
  ['cups', 13, ['đồng cảm', 'chăm sóc', 'trực giác'], 'Bạn đủ điềm tĩnh để cảm nhận và chữa lành cho người khác; hãy bắt đầu từ chính mình.', ['hy sinh quá mức', 'phụ thuộc', 'lậm cảm xúc'], 'Bạn đang hòa tan vào cảm xúc của người khác đến mức quên mất ranh giới của mình.'],
  ['cups', 14, ['điềm tĩnh', 'từ bi', 'chín chắn'], 'Một người giữ được sự bình tĩnh giữa sóng gió; hãy là chỗ dựa ấy cho người mình yêu.', ['lạnh lùng', 'thao túng cảm xúc', 'giữ kín'], 'Bạn đang dùng sự điềm tĩnh như lớp giáp để không phải đối diện cảm xúc thật.'],

  // ---------- KIẾM (Swords) ----------
  ['swords', 1, ['sự thật', 'sáng tỏ', 'quyết định'], 'Một lát cắt sắc sảo mở ra sự thật; hãy dùng nó để cắt đứt điều mơ hồ.', ['hỗn loạn', 'dối trá', 'mù mờ'], 'Bạn đang bị quá nhiều thông tin đánh lạc hướng hoặc không dám đối diện sự thật.'],
  ['swords', 2, ['bế tắc', 'cân nhắc', 'né tránh'], 'Bạn đang đứng giữa hai lựa chọn và cố bịt mắt để không phải quyết; hãy tháo băng.', ['phá vỡ lưỡng nan', 'sự thật lộ diện', 'quyết định muộn'], 'Thế cân bằng giả đang vỡ; sự thật sẽ buộc bạn phải chọn.'],
  ['swords', 3, ['nỗi đau', 'chia ly', 'sự thật đau'], 'Một sự thật gây đau đang được nói ra; hãy để nó đau rồi lành, đừng kéo dài.', ['hàn gắn', 'tha thứ', 'nguôi ngoai'], 'Vết thương đang khép lại; bạn bắt đầu tha thứ cho người hoặc cho chính mình.'],
  ['swords', 4, ['nghỉ ngơi', 'tĩnh dưỡng', 'hồi phục'], 'Hãy dừng lại và cho tâm trí được nghỉ; sức mạnh sẽ trở lại sau giấc ngủ.', ['kiệt sức', 'bất an', 'thức dậy muộn'], 'Bạn cần nghỉ nhưng vẫn chưa cho phép mình dừng lại.'],
  ['swords', 5, ['xung đột', 'thắng thua trống rỗng', 'thể diện'], 'Bạn có thể thắng một cuộc cãi vã nhưng lại thua một mối quan hệ; hãy cân nhắc cái giá.', ['hòa giải', 'buông cái tôi', 'rút lui'], 'Bạn chọn hạ cái tôi xuống để giữ điều lớn hơn là thắng một cuộc tranh luận.'],
  ['swords', 6, ['chuyển đến chỗ lặng', 'hành trình chữa lành'], 'Bạn đang rời vùng nước động để tìm sự bình yên; hãy cho phép mình đi tiếp.', ['chưa thoát được', 'trì hoãn chuyển đổi'], 'Bạn muốn đi nhưng vẫn còn neo ở chỗ cũ; cắt dây cần thời gian.'],
  ['swords', 7, ['chiến lược', 'lén lút', 'tính toán'], 'Một kế hoạch khéo léo hoặc một sự thật bị giấu; hãy tự hỏi mình đang trốn điều gì.', ['lộ liễu', 'tự thú', 'đổi cách làm'], 'Điều bị giấu đang lộ ra; hãy thành thật trước khi bị buộc phải thành thật.'],
  ['swords', 8, ['giới hạn tự áp', 'cảm giác bị kẹt'], 'Những sợi dây trói bạn phần lớn nằm trong đầu; hãy nhìn kỹ — chúng lỏng hơn bạn tưởng.', ['giải phóng', 'thấy lối ra', 'tự giải thoát'], 'Bạn bắt đầu nhận ra mình không hề bất lực như đã nghĩ.'],
  ['swords', 9, ['lo âu', 'ác mộng', 'suy nghĩ quá mức'], 'Nỗi sợ trong đầu đang lớn hơn thực tế; hãy nói nó ra với một người tin cậy.', ['tỉnh thức', 'hy vọng', 'nỗi sợ giảm dần'], 'Đêm dài đang tàn; bạn nhìn thấy nỗi lo lớn đến mức nào khi được soi sáng.'],
  ['swords', 10, ['kết thúc đau', 'chạm đáy', 'bình minh sau đêm'], 'Mọi thứ đã chạm đáy — điều đó cũng có nghĩa là từ đây chỉ còn đi lên.', ['hồi phục', 'thoát bi kịch', 'bước tiếp'], 'Bạn đang đứng dậy sau giai đoạn tăm tối nhất; hãy để người khác giúp một tay.'],
  ['swords', 11, ['tò mò', 'tin tức', 'giám sát'], 'Hãy quan sát, đặt câu hỏi và thu thập thông tin trước khi hành động.', ['lời đồn', 'thiếu chuẩn bị', 'tò mò độc hại'], 'Bạn đang nghe ngóng quá mức hoặc lan truyền điều chưa được kiểm chứng.'],
  ['swords', 12, ['hành động nhanh', 'lý tưởng', 'dứt khoát'], 'Một quyết định dứt khoát cần được thực hiện; hãy nói thẳng và làm ngay.', ['hấp tấp', 'vô cảm', 'tranh cãi vô ích'], 'Bạn đang lao vào tranh luận hoặc hành động mà chưa lường hậu quả.'],
  ['swords', 13, ['sắc bén', 'độc lập', 'nhìn thấu'], 'Sự minh mẫn và thẳng thắn của bạn là vũ khí; hãy dùng nó với lòng trắc ẩn.', ['cay nghiệt', 'tự phê bình', 'cô lập'], 'Bạn đang quá khắt khe với người khác hoặc với chính mình.'],
  ['swords', 14, ['lý trí', 'công bằng', 'phán xét sáng suốt'], 'Hãy đưa ra phán quyết dựa trên sự thật và nguyên tắc, không bị cảm xúc lôi kéo.', ['độc đoán', 'lạnh lùng', 'thao túng lý lẽ'], 'Lý trí đang bị dùng để áp đặt hoặc để tránh phải cảm nhận.'],

  // ---------- ĐỒNG XU (Pentacles) ----------
  ['pentacles', 1, ['cơ hội tài chính', 'nền móng', 'thịnh vượng'], 'Một cơ hội vật chất hoặc khởi đầu vững chắc đang trao tới tay; hãy nắm lấy và gieo hạt.', ['mất cơ hội', 'thiếu chuẩn bị', 'tham lam'], 'Cơ hội đang trôi qua vì bạn chưa chuẩn bị, hoặc bạn muốn quá nhiều cùng lúc.'],
  ['pentacles', 2, ['cân bằng', 'xoay xở', 'nhịp điệu'], 'Bạn đang giữ nhiều mối bận cùng lúc nhưng vẫn xoay xở được; hãy giữ nhịp thay vì hoảng loạn.', ['mất cân bằng', 'nợ nần', 'quá tải'], 'Bạn đang cố cân mọi thứ cùng lúc và dần mất nhịp; hãy bớt một quả bóng.'],
  ['pentacles', 3, ['hợp tác', 'tay nghề được công nhận', 'xây dựng tập thể'], 'Kỹ năng của bạn đang được người khác ghi nhận; hãy cùng nhau xây điều lớn hơn.', ['thiếu đồng đội', 'chất lượng kém', 'rời rạc'], 'Sự phối hợp đang trục trặc hoặc bạn đang làm thay phần người khác.'],
  ['pentacles', 4, ['ổn định', 'tiết kiệm', 'giữ chắc tài sản'], 'Bạn đang giữ được sự an toàn vật chất; hãy tận hưởng nhưng đừng siết tay quá chặt.', ['keo kiệt', 'sợ mất mát', 'bám chặt'], 'Nỗi sợ thiếu thốn đang khiến bạn giữ mọi thứ đến mức bóp nghẹt mình.'],
  ['pentacles', 5, ['khó khăn tài chính', 'thiếu thốn', 'bị bỏ rơi'], 'Một giai đoạn thiếu hụt đang diễn ra; hãy tìm sự giúp đỡ — cánh cửa vẫn mở, chỉ là bạn chưa gõ.', ['hồi phục', 'hỗ trợ', 'vượt qua'], 'Bạn đang từng bước thoát khỏi khó khăn và học cách nhận sự giúp đỡ.'],
  ['pentacles', 6, ['hào phóng', 'chia sẻ', 'cho và nhận'], 'Sự cho đi và nhận lại đang có nhịp cân bằng; hãy hào phóng mà vẫn giữ phẩm giá cho cả hai bên.', ['nợ kèm điều kiện', 'bất công', 'lệ thuộc'], 'Bạn đang trao đi kèm sự kiểm soát, hoặc nhận mà không thấy mình xứng đáng.'],
  ['pentacles', 7, ['kiên nhẫn', 'đánh giá kết quả', 'đầu tư dài hạn'], 'Bạn đã gieo và giờ là lúc chờ mùa; hãy kiên nhẫn đánh giá lại trước khi tiếp tục.', ['sốt ruột', 'đầu tư kém', 'lãng phí công sức'], 'Bạn đang nản vì chưa thấy kết quả, hoặc đang đổ công vào chỗ không sinh lợi.'],
  ['pentacles', 8, ['học nghề', 'chăm chỉ', 'tỉ mỉ'], 'Hãy tiếp tục rèn tay nghề từng ngày; sự thành thạo đến từ những lần lặp lại tỉ mỉ.', ['qua loa', 'chán nản', 'thiếu tiến bộ'], 'Bạn đang làm cho xong thay vì làm cho tốt, hoặc đã mất lý do để cố gắng.'],
  ['pentacles', 9, ['tự chủ tài chính', 'thành quả cá nhân', 'xa hoa chính đáng'], 'Bạn đã tự xây được một cuộc sống đủ đầy; hãy biết tận hưởng thành quả của mình.', ['phụ thuộc', 'tiêu quá tay', 'bất an giá trị'], 'Bạn đang chi tiêu để lấp khoảng trống cảm xúc hoặc sợ mình chưa đủ giỏi.'],
  ['pentacles', 10, ['thịnh vượng bền vững', 'gia đình ổn định', 'di sản'], 'Những gì bạn xây đang kết thành nền tảng lâu dài cho cả những người thân quanh mình.', ['mất mát tài sản', 'tranh chấp', 'nền tảng lung lay'], 'Nền móng vật chất hoặc gia đình đang có rạn nứt cần được nhìn nhận sớm.'],
  ['pentacles', 11, ['học nghề', 'ý tưởng thực tế', 'tin tốt về tiền'], 'Một cơ hội học hỏi thực tế đang đến; hãy bắt đầu từ việc nhỏ nhất.', ['trì hoãn', 'thiếu tập trung', 'bỏ lỡ'], 'Bạn có ý tưởng tốt nhưng chưa bắt tay làm và cơ hội đang trôi đi.'],
  ['pentacles', 12, ['cần cù', 'đáng tin', 'tiến chậm mà chắc'], 'Một cách làm bền bỉ, đáng tin sẽ đưa bạn tới đích; đừng xem thường tiến độ chậm.', ['cầu toàn', 'cứng nhắc', 'chậm chạp'], 'Bạn đang chần chừ vì muốn mọi thứ hoàn hảo trước khi bắt đầu.'],
  ['pentacles', 13, ['chăm sóc thiết thực', 'quản lý giỏi', 'ấm áp'], 'Bạn chăm sóc người khác bằng những hành động cụ thể và biết cách vun vén cuộc sống.', ['bỏ bê bản thân', 'quá tiết kiệm', 'bất an'], 'Bạn đang lo toan cho mọi người mà quên mất nhu cầu của chính mình.'],
  ['pentacles', 14, ['thịnh vượng', 'đầu tư khôn ngoan', 'vững chãi'], 'Một người làm chủ vật chất bằng sự chín chắn và ổn định; hãy xây dài hạn thay vì làm giàu nhanh.', ['tham lam', 'cứng đầu', 'trọng tiền quá mức'], 'Bạn đang để giá trị vật chất chi phối mọi quyết định của mình.'],
];

function buildTarot() {
  const cards = [];
  for (const [num, name, nameEn, uk, ut, rk, rt] of MAJOR) {
    cards.push({
      id: `maj-${num}`, arcana: 'major', suit: null, num, rankName: num === 0 ? '0' : String(num),
      name, nameEn, upright: { keys: uk, text: ut }, reversed: { keys: rk, text: rt },
    });
  }
  for (const [suit, num, uk, ut, rk, rt] of MINOR) {
    const s = SUITS[suit];
    cards.push({
      id: `${suit}-${num}`, arcana: 'minor', suit, num, rankName: String(num),
      name: `${RANKS[num]} ${s.name}`, nameEn: `${RANK_EN[num]} of ${s.en}`,
      upright: { keys: uk, text: ut }, reversed: { keys: rk, text: rt },
    });
  }
  return cards;
}

export const TAROT = buildTarot();

export const SPREADS = {
  one: {
    key: 'one', name: '1 lá — Thông điệp hôm nay', count: 1,
    positions: ['Thông điệp dành cho bạn lúc này'],
  },
  three: {
    key: 'three', name: '3 lá — Quá khứ · Hiện tại · Tương lai', count: 3,
    positions: ['Quá khứ — nguồn cơn', 'Hiện tại — điều đang diễn ra', 'Tương lai — hướng phát triển'],
  },
  love: {
    key: 'love', name: '5 lá — Tình yêu', count: 5,
    positions: ['Bạn trong mối quan hệ', 'Đối phương / người bạn đang để ý', 'Điều đang kết nối hai người', 'Thử thách cần vượt qua', 'Hướng đi phù hợp'],
  },
  career: {
    key: 'career', name: '5 lá — Sự nghiệp', count: 5,
    positions: ['Điểm mạnh hiện tại', 'Rào cản', 'Cơ hội đang mở', 'Lời khuyên', 'Kết quả tiềm năng'],
  },
};
