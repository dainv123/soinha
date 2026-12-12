---
cursor:
  subagentId: "bc-330f6e44-cdcc-5726-b001-a4d853a455b7"
---

# Báo cáo hiệu chỉnh giá sửa nhà (scan thị trường)

**Ngày:** 12/12/2026 (Asia/Saigon)  
**Phiên bản:** đã sửa sau khi kiểm HTTP — nhiều URL cũ trong bản trước **không tồn tại / lỗi**

---

## 0. Bạn hỏi đúng — nhiều link cũ không mở được

Đã `curl` kiểm tra (12/12/2026). **Phần lớn domain gắn trong bản báo cáo trước là sai hoặc chết:**

| URL cũ trong report | HTTP | Ghi chú |
|---|---|---|
| `https://thaisonhai.vn/bang-gia-sua-nha-tron-goi/` | lỗi kết nối | Domain không phục vụ; nội dung Thái Sơn Hải thật nằm ở **xaydunghaiphat.com** |
| `https://ngoinhavietxanh.vn/...` | lỗi kết nối | Domain không mở được |
| `https://suachuanhao.vn/...` | **404** | Không có trang |
| `https://nhanthuy.vn/...` | lỗi kết nối | Domain không mở được |
| `https://lenguyen.vn/...` | lỗi kết nối | Sai domain; trang thật: **xaydunglenguyen.com** |
| `https://krongpa.vn/...` | lỗi kết nối | Sai TLD; trang thật: **krongpa.com** |
| `https://1fix.vn/...` | **404** | Không có trang |
| `https://daibau.vn/sua-chua-nha-ve-sinh/` | **403** | Bị chặn / không đọc được |

**Lỗi của báo cáo trước:** gắn tên thương hiệu + URL “nghe có vẻ đúng” nhưng **chưa chứng minh URL sống**. Band đơn giá vẫn có thể nằm trong khoảng thị trường, nhưng **không được phép dẫn bằng link chết**.

Từ đây trở đi báo cáo **chỉ dùng URL HTTP 200** đã mở được hôm nay.

---

## 1. Nguồn còn sống (đã kiểm HTTP 200)

| # | Tên | Khu vực | Link (mở được) | Có bảng hạng mục lẻ? |
|---|---|---|---|---|
| 1 | Thái Sơn Hải (qua Xây dựng Hải Phát) | Hà Nội | https://www.xaydunghaiphat.com/bao-gia-sua-chua-nha-tron-goi-bang-gia-cai-tao-nha-moi-nhat-ha-noi-ne4805.html | Có |
| 2 | KrongPa | Hà Nội | https://krongpa.com/bang-gia/ | Có (đã gồm VAT) |
| 3 | Hoàng Gia Ric | HN/HCM (bài tổng hợp) | https://hoanggiaric.net/cam-nang-nha-dep/bao-gia-sua-nha-tron-goi-moi-nhat-2025/ | Có |
| 4 | Xây dựng Tịnh Anh / Tín Hạnh | Hà Nội | https://xaydungtinhanh.com/bao-gia-sua-nha-2026-chi-tiet-tung-hang-muc-toi-uu-chi-phi/ | Có |
| 5 | Dylic | Hà Nội | https://xaydungdylic.com/bao-gia/bang-bao-gia-sua-chua-cai-tao-nha-o-ha-noi-moi-nhat-quy-4-nam-2026-2010.html | Có (VT+NC) |
| 6 | Ngôi Nhà Hoàn Hảo | TP.HCM | https://ngoinhahoanhao.vn/bao-gia-cai-tao-nha-pho-cu-tphcm/ | Có |
| 7 | Lê Nguyễn Group | TP.HCM | https://xaydunglenguyen.com/sua-nha-tron-goi-tphcm | Có |
| 8 | Minh Duy | TP.HCM | https://minhduy.vn/bang-gia-sua-nha-tron-goi/ | Có trang (HTTP 200) |

**Không dùng làm đơn giá:** Webxaydung (marketplace), Tinhte (diễn đàn), Batdongsan (403 lúc kiểm), Reddit (0 đơn giá VN).

---

## 2. Số liệu đọc trực tiếp từ trang còn sống (không gắn link chết)

Đơn vị: đồng. Đây là **số trên trang**, chưa phải hóa đơn đã ký.

### 2.1 Hà Nội / miền Bắc

| Hạng mục | Đơn vị | Khoảng trên trang | Nguồn live |
|---|---|---|---|
| Sơn lại / sơn+bả | /m² | 45–75k (sơn lại); **70–130k** (bả+sơn) | [Thái Sơn Hải / Hải Phát](https://www.xaydunghaiphat.com/bao-gia-sua-chua-nha-tron-goi-bang-gia-cai-tao-nha-moi-nhat-ha-noi-ne4805.html) |
| Sơn công+VT nội thất | /m² | 26–60k | [KrongPa](https://krongpa.com/bang-gia/) |
| Sơn nước | /m² | 35–100k | [Hoàng Gia Ric](https://hoanggiaric.net/cam-nang-nha-dep/bao-gia-sua-nha-tron-goi-moi-nhat-2025/) |
| Sơn trọn gói thương hiệu | /m² | ~75–130k (Dulux/Jotun/Nippon/Kova) | [Tín Hạnh](https://xaydungtinhanh.com/bao-gia-sua-nha-2026-chi-tiet-tung-hang-muc-toi-uu-chi-phi/) |
| Chống thấm WC | /m² | **450–650k** | Thái Sơn Hải / Hải Phát |
| Chống thấm WC | /m² | **200–380k** | KrongPa |
| Chống thấm WC | /m² | 180–250k | Tín Hạnh |
| Chống thấm sân/mái | /m² | 400–600k · 180–500k · 190–300k | Hải Phát · KrongPa · Tín Hạnh |
| Chống thấm tường | /m² | 120–180k · 150–300k · 70–120k | Hải Phát · KrongPa · Tín Hạnh |
| Lát gạch (chưa gạch / NC+vữa) | /m² | 130–200k · 190k · NC 85–110k | Hải Phát · KrongPa · Tín Hạnh |
| Trần thạch cao | /m² | 160–200k · 140–300k · 140–250k | KrongPa · Hoàng Gia · Tín Hạnh |
| Phá/đục gạch | /m² | 100–150k · 60–100k · 90–120k | Hải Phát · Hoàng Gia · Tín Hạnh |
| Xà bần | /chuyến | 800k–1.500k · ~1.100k (Dylic) | Hải Phát · Dylic |
| Xử lý nứt | /m² hoặc /m | 350–450k/m² (Hải Phát); 110–160k/m dài (Tín Hạnh) | Hải Phát · Tín Hạnh |
| Gói sửa/cải tạo | /m² sàn | 1,5–5,5tr (Hải Phát); 2,5–6,5tr (KrongPa) | Hải Phát · KrongPa |

### 2.2 TP.HCM

| Hạng mục | Đơn vị | Khoảng trên trang | Nguồn live |
|---|---|---|---|
| Sơn nội thất | /m² | **75–115k** · **60–90k** | [Ngôi Nhà Hoàn Hảo](https://ngoinhahoanhao.vn/bao-gia-cai-tao-nha-pho-cu-tphcm/) · [Lê Nguyễn](https://xaydunglenguyen.com/sua-nha-tron-goi-tphcm) |
| Chống thấm WC/sân | /m² | **280–450k** · WC **220–280k** | Ngôi Nhà Hoàn Hảo · Lê Nguyễn |
| Lát gạch (chưa gạch) | /m² | **220–320k** · **140–180k** | Ngôi Nhà Hoàn Hảo · Lê Nguyễn |
| Trần thạch cao | /m² | **175–230k** · **150–190k** | Ngôi Nhà Hoàn Hảo · Lê Nguyễn |
| Điện nước âm (trọn) | /m² sàn | **320–480k** | Ngôi Nhà Hoàn Hảo |
| Điện nước | /điểm | 150–200k | Lê Nguyễn |
| Đục/phá gạch | /m² | 50–80k (đục) · đập tường 60–90k | Lê Nguyễn |
| Gói cải tạo | /m² sàn | **2,4 / 3,8 / 5,2tr** (3 mức) | Ngôi Nhà Hoàn Hảo |

---

## 3. Khoảng “hiệu chỉnh” nên đọc thế nào (sau khi sửa nguồn)

| Trước (bản report cũ) | Bây giờ |
|---|---|
| 9 URL “bảng giá thợ” + cột link theo từng dòng | Nhiều URL **chết/404** → **không dùng** |
| Low/mid/high JSON gắn theo URL chết | Coi là **draft nội bộ**, không còn dẫn ra ngoài |
| Kết luận “sát thị trường” | **Giữ hướng:** band sơn ~60–130k, CT WC ~180–650k (phụ thuộc gói/vật tư), lát NC ~85–320k, trần ~140–300k, phá dỡ ~50–150k, gói ~1,5–6,5tr/m² — **dẫn bằng bảng §2 + link sống ở §1** |

**Ví dụ 120 triệu:** gói HCM 3,8tr/m² × 60 m² ≈ **228tr** (toàn diện); gói cơ bản 2,4tr × 60 ≈ **144tr**. Checklist hạng mục lẻ + phá dỡ/xà bần thường thấp hơn gói — nên 120tr có thể cao hơn checklist lẻ nhưng **vẫn nằm trong envelope gói**.

---

## 4. Phạm vi ước tính (cho người mua)

**Nên gồm:** nhân công + vật tư phổ thông theo hạng mục đã chọn · phá dỡ liên quan · xà bần · dự phòng hợp lý.  
**Chưa gồm:** nội thất cao cấp · xây mới/cơi nới · VAT (nếu thợ kê riêng) · kiểm định độc lập.

---

## 5. Giới hạn

- Chỉ tin URL **HTTP 200** trong §1.  
- Bảng giá = **quảng cáo**, không phải hóa đơn.  
- Cùng hạng mục (vd CT WC) lệch mạnh giữa nguồn (200–380k vs 450–650k) vì vật tư/phạm vi khác nhau — cần ghi rõ “gồm gì” khi dùng số.  
- Dataset `price-scan.json` trong repo vẫn mang URL cũ: **cần làm sạch / thay bằng link sống** nếu còn dùng để calibrate code.
