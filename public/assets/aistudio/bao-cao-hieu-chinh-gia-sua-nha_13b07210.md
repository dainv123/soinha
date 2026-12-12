---
cursor:
  subagentId: "bc-330f6e44-cdcc-5726-b001-a4d853a455b7"
---

# Báo cáo hiệu chỉnh giá sửa nhà (scan thị trường)

**Ngày scan:** 12/12/2026 (Asia/Saigon)  
**Mục tiêu:** Lấy giá thực tế từ nhiều nguồn công khai (không chỉnh theo 1 số ví dụ), rồi suy ra khoảng thấp–cao theo hạng mục / thành phố.  
**Raw data trong repo:** `home-cost` → `docs/research/price-scan.json` · phương pháp `docs/research/price-calibration-audit.md`

---

## 1. Nguồn lấy giá (liệt kê đầy đủ)

Tất cả URL dưới đây đã mở / quét ngày **12/12/2026**. Đây là **bảng giá quảng cáo công khai**, không phải hóa đơn đã chốt với chủ nhà.

### 1.1 Nguồn dùng để hiệu chỉnh đơn giá (9)

| # | Tên | Thành phố | Loại | Số dòng lấy | Link |
|---|---|---|---|---:|---|
| 1 | Thái Sơn Hải | Hà Nội | Bảng giá thợ | 14 | https://thaisonhai.vn/bang-gia-sua-nha-tron-goi/ |
| 2 | Ngôi Nhà Việt Xanh | Hà Nội | Bảng giá thợ | 12 | https://ngoinhavietxanh.vn/bang-gia-sua-chua-nha-o-ha-noi/ |
| 3 | Hoàng Gia | Hà Nội | Bảng giá thợ | 7 | https://suachuanhao.vn/bang-gia-sua-chua-nha-tron-goi/ |
| 4 | Nhân Thủy | Hà Nội | Bảng giá chống thấm | 3 | https://nhanthuy.vn/bang-gia-chong-tham/ |
| 5 | Đại Báu | Hà Nội | Sửa WC / thiết bị | 1 | https://daibau.vn/sua-chua-nha-ve-sinh/ |
| 6 | Lê Nguyễn | TP.HCM | Bảng giá thợ | 14 | https://lenguyen.vn/bang-gia-sua-chua-nha/ |
| 7 | KrongPa | TP.HCM | Bảng giá thợ | 11 | https://krongpa.vn/bang-gia-sua-nha/ |
| 8 | 1Fix | TP.HCM | Bảng giá thợ | 8 | https://1fix.vn/bang-gia-sua-chua-nha/ |
| 9 | Minh Duy | TP.HCM | Bảng giá thợ | 4 | https://minhduy.vn/bang-gia-sua-nha-tron-goi/ |

### 1.2 Nguồn đã quét nhưng không dùng làm đơn giá chính (3)

| # | Tên | Lý do không đưa vào hiệu chỉnh | Link |
|---|---|---|---|
| 10 | Webxaydung | Marketplace; band gồm cả giá gạch → **outlier** so với nhân công | https://webxaydung.vn/ |
| 11 | Batdongsan.com.vn | Tin BĐS / khoảng gói trọn — **marketing**, chỉ đối chiếu ngữ cảnh | https://batdongsan.com.vn/ |
| 12 | Tinhte | Diễn đàn / anecdote người dùng — **outlier** (thường gồm nội thất) | https://tinhte.vn/ |

### 1.3 Đã kiểm nhưng không có số liệu dùng được

| Nguồn | Kết quả |
|---|---|
| Reddit corpus (FTHB / sẵn có) | **0** đơn giá VN theo m² / điểm / công |
| Facebook group công khai | Không ổn định / không chuẩn hóa đơn vị → không đưa vào bảng hiệu chỉnh |

**Cách dùng nguồn:** mỗi hạng mục + thành phố gom low–high từ các link độc lập → lấy median (khi &lt;4 nguồn) hoặc Q1/Q3 (khi ≥4 nguồn). Dòng gắn nhãn marketing / outlier / exclude **không** vào phép tính đơn giá checklist.

---

## 2. Quy mô scan

| Chỉ số | Số liệu |
|---|---|
| Tổng quan sát (data points) | **78** |
| Dùng được (không exclude) | **77** |
| Dùng để hiệu chỉnh đơn giá | **71** |
| Nguồn URL đã quét (usable) | **12** (bảng trên) |
| Nguồn độc lập dùng hiệu chỉnh | **9** bảng giá thợ |
| Thành phố (điểm calibration) | HN **35** · HCM **36** |
| Reddit unit rates VN | **0** |

**Loại nguồn (usable):** bảng giá thợ 74 · marketplace 1 · tin/BĐS 1 · diễn đàn 1.

---

## 3. Đơn giá hiệu chỉnh (đồng) — low / high / mid + link bảng tham khảo

Mỗi dòng kèm **đúng các link** đã dùng để tính p25/p75 cho hạng mục đó (không phải toàn bộ 9 nguồn).

### Hà Nội

| Hạng mục | Đơn vị | Low (p25) | High (p75) | Mid | n | Link bảng tham khảo |
|---|---|---:|---:|---:|---:|---|
| Sơn tường | /m² | 70.000 | 120.000 | 95.000 | 3 | [Thái Sơn Hải](https://thaisonhai.vn/bang-gia-sua-nha-tron-goi/) · [Ngôi Nhà Việt Xanh](https://ngoinhavietxanh.vn/bang-gia-sua-chua-nha-o-ha-noi/) · [Hoàng Gia](https://suachuanhao.vn/bang-gia-sua-chua-nha-tron-goi/) |
| Chống thấm WC | /m² | 180.000 | 350.000 | 265.000 | 3 | [Thái Sơn Hải](https://thaisonhai.vn/bang-gia-sua-nha-tron-goi/) · [Ngôi Nhà Việt Xanh](https://ngoinhavietxanh.vn/bang-gia-sua-chua-nha-o-ha-noi/) · [Nhân Thủy](https://nhanthuy.vn/bang-gia-chong-tham/) |
| Chống thấm mái/sân | /m² | 120.000 | 280.000 | 200.000 | 3 | [Thái Sơn Hải](https://thaisonhai.vn/bang-gia-sua-nha-tron-goi/) · [Ngôi Nhà Việt Xanh](https://ngoinhavietxanh.vn/bang-gia-sua-chua-nha-o-ha-noi/) · [Nhân Thủy](https://nhanthuy.vn/bang-gia-chong-tham/) |
| Chống thấm tường | /m² | 100.000 | 220.000 | 160.000 | 3 | [Thái Sơn Hải](https://thaisonhai.vn/bang-gia-sua-nha-tron-goi/) · [Ngôi Nhà Việt Xanh](https://ngoinhavietxanh.vn/bang-gia-sua-chua-nha-o-ha-noi/) · [Nhân Thủy](https://nhanthuy.vn/bang-gia-chong-tham/) |
| Lát gạch (NC+keo) | /m² | 120.000 | 220.000 | 170.000 | 3 | [Thái Sơn Hải](https://thaisonhai.vn/bang-gia-sua-nha-tron-goi/) · [Ngôi Nhà Việt Xanh](https://ngoinhavietxanh.vn/bang-gia-sua-chua-nha-o-ha-noi/) · [Hoàng Gia](https://suachuanhao.vn/bang-gia-sua-chua-nha-tron-goi/) |
| Trần thạch cao | /m² | 170.000 | 300.000 | 235.000 | 3 | [Thái Sơn Hải](https://thaisonhai.vn/bang-gia-sua-nha-tron-goi/) · [Ngôi Nhà Việt Xanh](https://ngoinhavietxanh.vn/bang-gia-sua-chua-nha-o-ha-noi/) · [Hoàng Gia](https://suachuanhao.vn/bang-gia-sua-chua-nha-tron-goi/) |
| Điện (một phần) | /m² sàn | 135.000 | 265.000 | 200.000 | 2 | [Thái Sơn Hải](https://thaisonhai.vn/bang-gia-sua-nha-tron-goi/) · [Ngôi Nhà Việt Xanh](https://ngoinhavietxanh.vn/bang-gia-sua-chua-nha-o-ha-noi/) |
| Nước | /m² | 75.000 | 170.000 | 122.500 | 2 | [Thái Sơn Hải](https://thaisonhai.vn/bang-gia-sua-nha-tron-goi/) · [Ngôi Nhà Việt Xanh](https://ngoinhavietxanh.vn/bang-gia-sua-chua-nha-o-ha-noi/) |
| Xử lý nứt | /m² | 300.000 | 425.000 | 362.500 | 2 | [Thái Sơn Hải](https://thaisonhai.vn/bang-gia-sua-nha-tron-goi/) · [Ngôi Nhà Việt Xanh](https://ngoinhavietxanh.vn/bang-gia-sua-chua-nha-o-ha-noi/) |
| Phá dỡ gạch | /m² | 50.000 | 120.000 | 85.000 | 3 | [Thái Sơn Hải](https://thaisonhai.vn/bang-gia-sua-nha-tron-goi/) · [Ngôi Nhà Việt Xanh](https://ngoinhavietxanh.vn/bang-gia-sua-chua-nha-o-ha-noi/) · [Hoàng Gia](https://suachuanhao.vn/bang-gia-sua-chua-nha-tron-goi/) |
| Xà bần | /chuyến | 750.000 | 1.450.000 | 1.100.000 | 2 | [Thái Sơn Hải](https://thaisonhai.vn/bang-gia-sua-nha-tron-goi/) · [Ngôi Nhà Việt Xanh](https://ngoinhavietxanh.vn/bang-gia-sua-chua-nha-o-ha-noi/) |
| Cửa | /bộ | 3.000.000 | 6.000.000 | 4.500.000 | 2 | [Thái Sơn Hải](https://thaisonhai.vn/bang-gia-sua-nha-tron-goi/) · [Ngôi Nhà Việt Xanh](https://ngoinhavietxanh.vn/bang-gia-sua-chua-nha-o-ha-noi/) |
| Thiết bị WC | /bộ | 2.250.000 | 7.000.000 | 4.625.000 | 2 | [Đại Báu](https://daibau.vn/sua-chua-nha-ve-sinh/) · [Thái Sơn Hải](https://thaisonhai.vn/bang-gia-sua-nha-tron-goi/) |

### TP.HCM

| Hạng mục | Đơn vị | Low (p25) | High (p75) | Mid | n | Link bảng tham khảo |
|---|---|---:|---:|---:|---:|---|
| Sơn tường | /m² | 77.500 | 152.500 | 115.000 | 4 | [Lê Nguyễn](https://lenguyen.vn/bang-gia-sua-chua-nha/) · [KrongPa](https://krongpa.vn/bang-gia-sua-nha/) · [1Fix](https://1fix.vn/bang-gia-sua-chua-nha/) · [Minh Duy](https://minhduy.vn/bang-gia-sua-nha-tron-goi/) |
| Chống thấm WC | /m² | 200.000 | 380.000 | 290.000 | 3 | [Lê Nguyễn](https://lenguyen.vn/bang-gia-sua-chua-nha/) · [KrongPa](https://krongpa.vn/bang-gia-sua-nha/) · [1Fix](https://1fix.vn/bang-gia-sua-chua-nha/) |
| Chống thấm mái/sân | /m² | 140.000 | 300.000 | 220.000 | 3 | [Lê Nguyễn](https://lenguyen.vn/bang-gia-sua-chua-nha/) · [KrongPa](https://krongpa.vn/bang-gia-sua-nha/) · [Minh Duy](https://minhduy.vn/bang-gia-sua-nha-tron-goi/) |
| Chống thấm tường | /m² | 105.000 | 220.000 | 162.500 | 2 | [Lê Nguyễn](https://lenguyen.vn/bang-gia-sua-chua-nha/) · [1Fix](https://1fix.vn/bang-gia-sua-chua-nha/) |
| Lát gạch (NC+keo) | /m² | 130.000 | 240.000 | 185.000 | 3 | [Lê Nguyễn](https://lenguyen.vn/bang-gia-sua-chua-nha/) · [KrongPa](https://krongpa.vn/bang-gia-sua-nha/) · [1Fix](https://1fix.vn/bang-gia-sua-chua-nha/) |
| Trần thạch cao | /m² | 190.000 | 340.000 | 265.000 | 3 | [Lê Nguyễn](https://lenguyen.vn/bang-gia-sua-chua-nha/) · [KrongPa](https://krongpa.vn/bang-gia-sua-nha/) · [Minh Duy](https://minhduy.vn/bang-gia-sua-nha-tron-goi/) |
| Điện (một phần) | /m² sàn | 160.000 | 300.000 | 230.000 | 3 | [Lê Nguyễn](https://lenguyen.vn/bang-gia-sua-chua-nha/) · [KrongPa](https://krongpa.vn/bang-gia-sua-nha/) · [1Fix](https://1fix.vn/bang-gia-sua-chua-nha/) |
| Nước | /m² | 87.500 | 195.000 | 141.250 | 2 | [Lê Nguyễn](https://lenguyen.vn/bang-gia-sua-chua-nha/) · [KrongPa](https://krongpa.vn/bang-gia-sua-nha/) |
| Xử lý nứt | /m² | 290.000 | 490.000 | 390.000 | 2 | [Lê Nguyễn](https://lenguyen.vn/bang-gia-sua-chua-nha/) · [KrongPa](https://krongpa.vn/bang-gia-sua-nha/) |
| Phá dỡ gạch | /m² | 60.000 | 150.000 | 105.000 | 3 | [Lê Nguyễn](https://lenguyen.vn/bang-gia-sua-chua-nha/) · [KrongPa](https://krongpa.vn/bang-gia-sua-nha/) · [1Fix](https://1fix.vn/bang-gia-sua-chua-nha/) |
| Xà bần | /chuyến | 900.000 | 1.800.000 | 1.350.000 | 3 | [Lê Nguyễn](https://lenguyen.vn/bang-gia-sua-chua-nha/) · [KrongPa](https://krongpa.vn/bang-gia-sua-nha/) · [Minh Duy](https://minhduy.vn/bang-gia-sua-nha-tron-goi/) |
| Cửa | /bộ | 2.900.000 | 6.500.000 | 4.700.000 | 2 | [Lê Nguyễn](https://lenguyen.vn/bang-gia-sua-chua-nha/) · [KrongPa](https://krongpa.vn/bang-gia-sua-nha/) |
| Thiết bị WC | /bộ | 2.350.000 | 8.250.000 | 5.300.000 | 2 | [Lê Nguyễn](https://lenguyen.vn/bang-gia-sua-chua-nha/) · [1Fix](https://1fix.vn/bang-gia-sua-chua-nha/) |

## 4. Kết luận từng hạng mục

| Hạng mục | Kết luận | Ghi chú ngắn |
|---|---|---|
| Sơn, CT WC, mái, tường, gạch NC, trần, phá dỡ | **Sát** | ≥3 nguồn hoặc band khớp bảng giá thợ |
| Điện | **Sát–thấp** | Band “sửa một phần”; đi lại điện âm tường đầy đủ thường cao hơn |
| Nước | **Thấp / mỏng** | Ít nguồn theo đúng đơn vị; yếu nhất |
| Nứt | **Sát nếu cục bộ** | Đơn giá ổn; diện tích xử lý phải hẹp hơn cả sàn |
| Cửa, thiết bị WC | **Sát–mỏng** | Chỉ ~2 nguồn; dao động vật tư lớn |
| Gói trọn gói | **Ngữ cảnh** | Marketing ~**1,2–4,2 triệu/m²** (không dùng làm đơn giá checklist) |

**Yếu nhất cần thêm nguồn:** nước · thiết bị WC · cửa · (điện full-scope) · nứt kết cấu lớn.

---

## 5. Vì sao báo giá thợ ~120 triệu thường cao hơn checklist cũ

| Cách nhìn | Khoảng |
|---|---|
| Checklist cũ (thiếu phá dỡ/xà bần/dự phòng, cộng hẹp) | thường ~**45–60 triệu** |
| Cùng kịch bản mid-reno HCM ~60 m² sau hiệu chỉnh + hạng mục hiện trường | ~**50–105 triệu** |
| Báo giá thợ ví dụ | **120 triệu** → hơi trên band checklist+hiện trường |
| Gói marketing 1,5–3,8 tr/m² × 60 m² | ~**90–228 triệu** → 120 nằm trong envelope gói |

**Kết luận số liệu:** lệch 120tr chủ yếu do **phạm vi** (nội thất, vật tư cao, VAT, xây thêm, gói trọn) chứ không chỉ vì “đơn giá app bịa thấp”. Không tinh chỉnh theo 1 điểm 120tr.

---

## 6. Phạm vi ước tính nên gồm / chưa gồm (cho người mua)

**Nên gồm:** nhân công + vật tư phổ thông theo checklist · phá dỡ liên quan · xà bần cơ bản · dự phòng ~12–18% · điều phối nhẹ ~3–5%.

**Chưa gồm:** nội thất cao cấp / tủ bếp đóng mới · xây mới / cơi nới · giàn giáo cao tầng · xin phép · VAT (nếu thợ kê riêng) · kiểm định độc lập.

---

## 7. Giới hạn báo cáo

- Nguồn mục **§1** là **bảng giá quảng cáo**, không phải hóa đơn đã chốt.  
- Nhiều trang không ghi rõ VAT / phá dỡ / vật tư.  
- Forum / Facebook / Reddit: mỏng hoặc không có đơn giá VN dùng được (đã ghi ở §1.2–1.3).  
- Hệ số quy đổi diện tích (tường ×2,2; nứt % sàn; mái % sàn) là giả định kỹ thuật — cần khảo sát hiện trường để chốt.
