import type { ItemId } from "./catalog";

export type SeverityGuide = {
  none: string;
  light: string;
  heavy: string;
  skip: string;
  proCheck: string;
};

export const SEVERITY_GUIDE: Record<ItemId, SeverityGuide> = {
  "1": {
    none: "Không thấy nứt chéo, tường/cột thẳng, sàn không võng khi đi.",
    light: "Nứt sợi tóc bề mặt tường/trần, rộng ước dưới 1 mm, chỉ 1–2 chỗ, không lệch cửa.",
    heavy:
      "Nứt chéo qua tường/cột, rộng từ khoảng 2–3 mm hoặc dài hơn khoảng 50 cm, cửa/sàn lệch, hoặc nghiêng rõ.",
    skip: "Chưa xem đủ góc / chưa đo, hoặc chỉ nhìn ảnh.",
    proCheck: "Nứt kết cấu, nghiêng hoặc lún: nên nhờ thợ hoặc kỹ sư kiểm định trước khi đặt cọc.",
  },
  "6": {
    none: "Trần và chân tường khô, không ố loang, không mùi ẩm.",
    light: "Vết ố cũ đã khô, diện tích ước dưới 0,5 m², không lan sau vài ngày quan sát.",
    heavy: "Còn ẩm/ướt khi chạm, loang lan hoặc xuất hiện lại sau mưa, hoặc trên 1 m² / nhiều vị trí.",
    skip: "Chưa xem sau mưa hoặc chưa kiểm tra chân tường/trần kỹ.",
    proCheck: "Thấm đang hoạt động hoặc lan nhanh: nên nhờ thợ chống thấm khảo sát.",
  },
  "8": {
    none: "Mái/sân thượng khô, không đọng nước bất thường, không ố dưới mái.",
    light: "Đọng nước nông cục bộ sau mưa, ố khô nhỏ (dưới khoảng 0,5 m²), không nhỏ giọt.",
    heavy: "Nhỏ giọt / thấm xuống tầng dưới khi mưa, hoặc đọng sâu / nứt lớp chống thấm rộng.",
    skip: "Không lên được mái hoặc chưa xem đúng lúc mưa/sau mưa.",
    proCheck: "Dột đang nhỏ giọt: nên nhờ thợ mái/chống thấm kiểm tra trước cọc.",
  },
  "9": {
    none: "Aptomat ổn định, ổ cắm không nóng/cháy xém, không mùi khét khi bật tải nhẹ.",
    light: "1–2 ổ lỏng/xỉn, thiếu vài ổ, hoặc tủ điện cũ nhưng vẫn cắt bình thường.",
    heavy:
      "Aptomat tụt liên tục, ổ cháy xém, dây lộ/nóng, hoặc chạm nhẹ có giật (không tự thử nếu nghi ngờ).",
    skip: "Chưa thử đèn/ổ hoặc không được mở tủ điện.",
    proCheck: "Dấu hiệu cháy xém / giật / aptomat tụt: dừng thử và nhờ thợ điện kiểm tra.",
  },
  "13": {
    none: "Vòi bếp/WC ra nước đều, đủ dùng tắm/rửa trong giờ cao điểm bạn thử được.",
    light: "Áp lực yếu rõ ở 1 điểm (ví dụ WC trên cao), các điểm khác ổn.",
    heavy: "Yếu ở hầu hết vòi, hoặc mất nước ngắt quãng khi mở nhiều điểm cùng lúc.",
    skip: "Chưa mở nước hoặc chỉ xem lúc không có nước máy.",
    proCheck: "Mất nước / áp lực rất yếu toàn nhà: nên hỏi thợ nước hoặc ban quản lý trước cọc.",
  },
  "14": {
    none: "Thoát nước nhanh, không ứ, không mùi hôi dưới sàn/chân tường gần ống.",
    light: "Thoát chậm ở 1 chỗ (bồn/lavabo), thông lại được tạm thời, không ướt sàn.",
    heavy: "Ứ nước tái diễn, ngấm sàn/tường gần ống, hoặc nghi rò (đồng hồ chạy khi khóa hết vòi).",
    skip: "Chưa xả thử hoặc không xem được ống/đồng hồ.",
    proCheck: "Nghi rò hoặc ngấm sàn: nên nhờ thợ nước kiểm tra trước khi cọc.",
  },
  "17": {
    none: "Sơn đều, không bong/phồng trên diện rộng.",
    light: "Bong/rạn thẩm mỹ dưới khoảng 2 m² hoặc vài mảng nhỏ, tường khô.",
    heavy: "Bong/phồng lan trên tường ẩm, hoặc trên khoảng 5 m² / nhiều phòng.",
    skip: "Chưa xem hết tường hoặc ánh sáng kém.",
    proCheck: "Sơn bong kèm tường ẩm: xử lý thấm trước — nên nhờ thợ xem nguyên nhân.",
  },
  "18": {
    none: "Trần phẳng, không ố, không võng nhìn rõ.",
    light: "Ố thẩm mỹ khô hoặc võng nhẹ cục bộ dưới khoảng 1 m, không nứt kèm.",
    heavy: "Trần võng rõ khi nhìn nghiêng, ố ẩm đang ướt, hoặc nứt kèm võng.",
    skip: "Trần cao/khó quan sát hoặc chưa soi đèn.",
    proCheck: "Trần võng kèm ẩm: nên nhờ thợ hoặc kỹ sư xem trước khi cọc.",
  },
  "19": {
    none: "Gạch/sàn bám chắc, không kêu, không bong góc.",
    light: "1– vài viên bong/nứt hoặc kêu nhẹ, tổng diện tích nhỏ (dưới khoảng 1 m²).",
    heavy: "Nhiều viên bong, sàn phồng/ụ, hoặc trên khoảng 3 m² cần đục lát lại.",
    skip: "Chưa đi hết sàn hoặc thảm/đồ đạc che.",
    proCheck: "Sàn phồng nghi thấm nền: nên nhờ thợ khảo sát.",
  },
  "20": {
    none: "Cửa đóng mở êm, không mối mọt, bản lề/khóa ổn.",
    light: "1–2 cánh xước/vênh nhẹ, hoặc mối bề mặt nhỏ, vẫn đóng được.",
    heavy: "Nhiều cánh mối/hỏng khóa, lệch khung, hoặc phải thay cả bộ.",
    skip: "Chưa thử hết cửa sổ/cửa đi.",
    proCheck: "Khung cửa lệch kèm nứt tường: cân nhắc nhờ thợ xem kết cấu.",
  },
  "4": {
    none: "Trần/tường dưới WC khô, không ố, không mùi.",
    light: "Ố khô cũ dưới WC, diện tích nhỏ, không ẩm khi chạm.",
    heavy: "Ẩm/ướt dưới WC, ố lan, hoặc tái diễn sau khi xả nước nhiều.",
    skip: "Không xem được tầng dưới / trần hộ dưới.",
    proCheck: "Thấm WC xuống dưới đang ướt: nên nhờ thợ chống thấm/WC xử lý trước cọc.",
  },
  "21": {
    none: "Bồn, vòi, bếp hoạt động, không rò, không nứt thiết bị.",
    light: "1 thiết bị cũ/xì nhẹ hoặc thiếu phụ kiện, vẫn dùng được.",
    heavy: "Nhiều thiết bị hỏng, rò gas/nước, hoặc phải thay gần hết bộ WC/bếp.",
    skip: "Chưa thử vòi/bếp hoặc chủ nhà không cho dùng.",
    proCheck: "Nghi rò gas: không tự sửa — gọi thợ gas/điện ngay.",
  },
};

export const GUIDE_INTRO =
  "Chấm theo việc bạn quan sát được. Các mức dưới đây giúp thống nhất cách chọn — không thay kiểm định chuyên môn.";
