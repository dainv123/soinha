---
cursor:
  subagentId: "bc-330f6e44-cdcc-5726-b001-a4d853a455b7"
---

# Báo cáo hiệu chỉnh giá sửa nhà (scan thị trường)

**Ngày:** 12/12/2026 (Asia/Saigon)  
**Mục tiêu:** Lấy giá thực tế từ nhiều nguồn công khai (không chỉnh theo 1 số ví dụ), rồi suy ra khoảng thấp–cao theo hạng mục / thành phố.  
**Chi tiết kỹ thuật trong repo:** `docs/research/price-calibration-audit.md` · raw data `price-scan.json`

---

## 1. Quy mô scan

| Chỉ số | Số liệu |
|---|---|
| Tổng quan sát (data points) | **78** |
| Dùng được (không exclude) | **77** |
| Dùng để hiệu chỉnh đơn giá | **71** |
| Nguồn URL đã quét (usable) | **12** |
| Nguồn độc lập dùng hiệu chỉnh đơn giá | **9** bảng giá thợ |
| Thành phố | HN **35** / HCM **36** điểm (calibration) |
| Reddit corpus (VN unit rates) | **0** (không dùng được) |

**Loại nguồn (usable):** bảng giá thợ 74 · marketplace 1 · tin/BĐS 1 · diễn đàn 1.

**9 nguồn hiệu chỉnh chính:** Thái Sơn Hải, Ngôi Nhà Việt Xanh, Hoàng Gia, Lê Nguyễn, KrongPa, 1Fix, Minh Duy, Nhân Thủy, Đại Báu.

**Phương pháp:** mỗi hạng mục/thành phố lấy low–high từ nguồn độc lập → p25/p75 = median (n&lt;4) hoặc Q1/Q3 (n≥4). Bỏ marketing/outlier khi tính đơn giá; gói trọn gói chỉ để đối chiếu ngữ cảnh.

---

## 2. Đơn giá hiệu chỉnh (đồng) — low / high / mid

### Hà Nội

| Hạng mục | Đơn vị | Low (p25) | High (p75) | Mid | Số nguồn |
|---|---|---:|---:|---:|---:|
| Sơn tường | /m² | 70.000 | 120.000 | 95.000 | 3 |
| Chống thấm WC | /m² | 180.000 | 350.000 | 265.000 | 3 |
| Chống thấm mái/sân | /m² | 120.000 | 280.000 | 200.000 | 3 |
| Chống thấm tường | /m² | 100.000 | 220.000 | 160.000 | 3 |
| Lát gạch (NC+keo) | /m² | 120.000 | 220.000 | 170.000 | 3 |
| Trần thạch cao | /m² | 170.000 | 300.000 | 235.000 | 3 |
| Điện (một phần) | /m² sàn | 135.000 | 265.000 | 200.000 | 2 |
| Nước | /m² | 75.000 | 170.000 | 122.500 | 2 |
| Xử lý nứt | /m² | 300.000 | 425.000 | 362.500 | 2 |
| Phá dỡ gạch | /m² | 50.000 | 120.000 | 85.000 | 3 |
| Xà bần | /chuyến | 750.000 | 1.450.000 | 1.100.000 | 2 |
| Cửa | /bộ | 3.000.000 | 6.000.000 | 4.500.000 | 2 |
| Thiết bị WC | /bộ | 2.250.000 | 7.000.000 | 4.625.000 | 2 |

### TP.HCM

| Hạng mục | Đơn vị | Low (p25) | High (p75) | Mid | Số nguồn |
|---|---|---:|---:|---:|---:|
| Sơn tường | /m² | 77.500 | 152.500 | 115.000 | 4 |
| Chống thấm WC | /m² | 200.000 | 380.000 | 290.000 | 3 |
| Chống thấm mái/sân | /m² | 140.000 | 300.000 | 220.000 | 3 |
| Chống thấm tường | /m² | 105.000 | 220.000 | 162.500 | 2 |
| Lát gạch (NC+keo) | /m² | 130.000 | 240.000 | 185.000 | 3 |
| Trần thạch cao | /m² | 190.000 | 340.000 | 265.000 | 3 |
| Điện (một phần) | /m² sàn | 160.000 | 300.000 | 230.000 | 3 |
| Nước | /m² | 87.500 | 195.000 | 141.250 | 2 |
| Xử lý nứt | /m² | 290.000 | 490.000 | 390.000 | 2 |
| Phá dỡ gạch | /m² | 60.000 | 150.000 | 105.000 | 3 |
| Xà bần | /chuyến | 900.000 | 1.800.000 | 1.350.000 | 3 |
| Cửa | /bộ | 2.900.000 | 6.500.000 | 4.700.000 | 2 |
| Thiết bị WC | /bộ | 2.350.000 | 8.250.000 | 5.300.000 | 2 |

---

## 3. Kết luận từng hạng mục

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

## 4. Vì sao báo giá thợ ~120 triệu thường cao hơn checklist cũ

| Cách nhìn | Khoảng |
|---|---|
| Checklist cũ (thiếu phá dỡ/xà bần/dự phòng, cộng hẹp) | thường ~**45–60 triệu** |
| Cùng kịch bản mid-reno HCM ~60 m² sau hiệu chỉnh + hạng mục hiện trường | ~**50–105 triệu** |
| Báo giá thợ ví dụ | **120 triệu** → hơi trên band checklist+hiện trường |
| Gói marketing 1,5–3,8 tr/m² × 60 m² | ~**90–228 triệu** → 120 nằm trong envelope gói |

**Kết luận số liệu:** lệch 120tr chủ yếu do **phạm vi** (nội thất, vật tư cao, VAT, xây thêm, gói trọn) chứ không chỉ vì “đơn giá app bịa thấp”. Không tinh chỉnh theo 1 điểm 120tr.

---

## 5. Phạm vi ước tính nên gồm / chưa gồm (cho người mua)

**Nên gồm:** nhân công + vật tư phổ thông theo checklist · phá dỡ liên quan · xà bần cơ bản · dự phòng ~12–18% · điều phối nhẹ ~3–5%.

**Chưa gồm:** nội thất cao cấp / tủ bếp đóng mới · xây mới / cơi nới · giàn giáo cao tầng · xin phép · VAT (nếu thợ kê riêng) · kiểm định độc lập.

---

## 6. Giới hạn báo cáo

- Nguồn là **bảng giá quảng cáo**, không phải hóa đơn đã chốt.  
- Nhiều trang không ghi rõ VAT / phá dỡ / vật tư.  
- Forum / Facebook / Reddit: mỏng hoặc không có đơn giá VN dùng được.  
- Hệ số quy đổi diện tích (tường ×2,2; nứt % sàn; mái % sàn) là giả định kỹ thuật — cần khảo sát hiện trường để chốt.
