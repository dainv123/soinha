# Ước tính sửa nhà (Soinha)

Công cụ web giúp người mua nhà cũ tại **Hà Nội** và **TP.HCM** chấm nhanh hiện trạng công trình, ước tính khoảng chi phí sửa chữa tham khảo (P25–P75), đối chiếu báo giá thợ và tham khảo thêm góc nhìn AI cho các hạng mục ngoài checklist trước khi đặt cọc.

## Tính năng chính

- **Chấm hiện trạng 12 hạng mục (nhà phố) / 11 hạng mục (chung cư)**: Chia 4 nhóm rõ ràng (*Kết cấu & thấm*, *Điện & nước*, *Hoàn thiện*, *Bếp, WC & cửa*) theo 4 mức (*Ổn*, *Nhẹ*, *Nặng*, *Chưa rõ*).
- **Công thức hiệu chỉnh thực tế cho HN & TP.HCM**:
  - Quy đổi khối lượng thực tế (tường sơn ×2,2 diện tích sàn, bộ cửa, số phòng WC, nứt/mái cục bộ, tháo dỡ & vận chuyển xà bần, dự phòng điều phối 12–18%).
  - Hệ số theo điều kiện tiếp cận (hẻm nhỏ +10%, hạn chế giờ xe/nội quy +6%), tuổi nhà tự động theo năm hiện tại và tầng chung cư (≥ 8 tầng +4%).
  - Đối chiếu từ các bảng đơn giá cải tạo công khai tại Hà Nội và TP.HCM.
- **Tư vấn AI & ước tính bổ sung ngoài checklist** (`/api/ai-consult`):
  - Nhập thêm nhu cầu ngoài checklist (nâng nền tầng trệt, đóng tủ bếp mới, đập thông/ngăn phòng, thay mái tôn, sửa cầu thang…) để AI ước lượng chi phí bổ sung tách biệt rõ ràng và tự cộng vào tổng dự trù mới.
  - Hỗ trợ đính kèm tối đa 2 ảnh hiện trạng (tự nén gọn trên trình duyệt trước khi gửi).
  - Tích hợp sẵn giới hạn tần suất theo IP (6 lượt / 10 phút) và bộ nhớ đệm phản hồi ngắn hạn để bảo vệ hạn mức miễn phí.
- **Công cụ hỗ trợ quyết định mua nhà**:
  - **So báo giá thợ**: Đối chiếu báo giá trọn gói hoặc từng hạng mục với khoảng ước tính.
  - **Lưu & so sánh nhiều căn**: Lưu cục bộ trên thiết bị, nhập thêm giá rao bán (tỷ đồng) để so tổng chi phí thực bỏ ra (*Giá mua + Sửa chữa*).
  - **Chia sẻ nhanh qua Zalo**: Sao chép link kết quả (`?q=...`), tải ảnh tóm tắt chuẩn dọc (1080×1350 PNG) và mẫu câu trao đổi với thợ/chủ nhà.

## Công nghệ sử dụng

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, font **Be Vietnam Pro** & **JetBrains Mono**.
- **Backend / API proxy**:
  - Local development: Express (`server.ts`) phục vụ cả Vite middleware lẫn route `POST /api/ai-consult`.
  - Production: Cloudflare Workers (`worker.ts` + `wrangler.toml`) phục vụ static assets từ `dist/` và xử lý `/api/*`.
- **AI**: `@google/genai` (gọi hoàn toàn ở phía máy chủ, không lộ API key ra trình duyệt).

## Cấu trúc thư mục

```text
├── index.html                 # SEO, OpenGraph, Schema.org & Google Fonts
├── server.ts                  # Express server cho local dev (port 3000)
├── worker.ts                  # Cloudflare Worker entry point (/api/ai-consult + SPA assets)
├── wrangler.toml              # Cấu hình Cloudflare Workers (soinha)
├── .github/workflows/
│   └── deploy-cloudflare.yml  # CI/CD: typecheck, test, build & deploy Cloudflare Workers
└── src/
    ├── data/                  # Bảng đơn giá, danh mục 12 hạng mục, quận/huyện HN & TP.HCM
    ├── engine/                # Công thức ước tính, so báo giá, lưu căn, chia sẻ link, xuất ảnh PNG & unit tests
    ├── server/                # Logic gọi Gemini API, validate schema, rate limit & cache
    ├── screens/               # LandingPage, ContextPage, ChecklistPage, ResultPage
    └── components/            # AiConsultCard, QuoteCompareModal, CompareHomesModal, DrawerModal
```

## Chạy ở môi trường local

Yêu cầu: **Node.js 20+** (khuyến nghị Node 22).

1. Cài đặt thư viện:
   ```bash
   npm install
   ```

2. Tạo file `.env` từ mẫu và điền Gemini API key (lấy miễn phí tại [Google AI Studio](https://aistudio.google.com/apikey)):
   ```bash
   cp .env.example .env
   ```
   Trong `.env`:
   ```env
   GEMINI_API_KEY="your_gemini_api_key"
   ```

3. Chạy dev server (cổng `3000`):
   ```bash
   npm run dev
   ```

## Kiểm tra & Build

```bash
# Kiểm tra kiểu TypeScript
npm run lint

# Chạy toàn bộ unit tests (21 test cases cho công thức, hệ số, so báo giá, link chia sẻ & rate limit)
npm test

# Build bản production vào thư mục dist/
npm run build
```

## Triển khai lên Cloudflare Workers

Dự án đã cấu hình sẵn `wrangler.toml` (`name = "soinha"`, `main = "worker.ts"`, `keep_vars = true`, `run_worker_first = ["/api/*"]`).

### 1. Cấu hình biến môi trường trên Cloudflare
Vào **Cloudflare Dashboard → Workers & Pages → `soinha` → Settings → Variables and Secrets**:
- `GEMINI_API_KEY`: chọn loại **Secret** (không chọn Plaintext Variable) và dán Gemini API key.
- `POSTHOG_KEY` *(tuỳ chọn, miễn phí 1M events/tháng)*: chọn loại **Variable** hoặc **Secret**, dán Project API Key (`phc_...`) lấy từ [PostHog](https://app.posthog.com) để theo dõi lượt truy cập, phễu tính năng và xem lại Session Replay.
- `POSTHOG_HOST` *(tuỳ chọn)*: mặc định `https://us.i.posthog.com` (nếu chọn máy chủ châu Âu thì điền `https://eu.i.posthog.com`).

### 2. Triển khai tự động qua GitHub Actions
Workflow `.github/workflows/deploy-cloudflare.yml` tự động chạy `lint` → `test` → `build` → `wrangler deploy` mỗi khi push lên nhánh `main`.

Cần khai báo 2 secrets trong **GitHub Repository → Settings → Secrets and variables → Actions**:
- `CLOUDFLARE_API_TOKEN` (API Token có quyền chỉnh sửa Workers)
- `CLOUDFLARE_ACCOUNT_ID` (Account ID trên Cloudflare)

### 3. Triển khai thủ công từ máy cá nhân
```bash
npm run deploy
```

## Lưu ý miễn trừ trách nhiệm

Mọi khoảng chi phí và nhận định từ AI trong ứng dụng chỉ mang tính **tham khảo sơ bộ** để chuẩn bị ngân sách và đặt câu hỏi khi xem nhà. Trước khi đặt cọc, người mua vẫn cần thuê thợ/kỹ sư khảo sát hiện trường thực tế và tự đối chiếu sổ gốc, quy hoạch, tình trạng pháp lý tại cơ quan/văn phòng công chứng.
