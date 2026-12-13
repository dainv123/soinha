import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import {
  buildConsultCacheKey,
  getCachedConsult,
  setCachedConsult,
} from "./aiGuard";

export const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";

const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_PHOTOS = 2;
const MAX_PHOTO_BASE64_CHARS = 500_000; // ~375 KB binary per compressed photo

export type ConsultPhoto = {
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  data: string;
};

export type ConsultChecklistItem = {
  label: string;
  severity: "light" | "heavy" | "skip";
  p25Trieu?: string;
  p75Trieu?: string;
};

export type ConsultRequestBody = {
  cityLabel: string;
  districtLabel?: string;
  houseTypeLabel: string;
  areaM2: string;
  wcCount: string;
  floorCount?: string;
  yearBuilt?: string;
  accessLabel: string;
  purposeLabel?: string;
  budgetLabel?: string;
  timelineLabel?: string;
  dealStageLabel?: string;
  note?: string;
  rangeP25Trieu: string;
  rangeP75Trieu: string;
  usedMaintenanceBuffer?: boolean;
  hasStructuralFlag?: boolean;
  selectedItems: ConsultChecklistItem[];
  skippedItems?: string[];
  userQuestion?: string;
  photos?: ConsultPhoto[];
};

export type ExtraCostItem = {
  item: string;
  minTrieu: number;
  maxTrieu: number;
  note: string;
};

export type ConsultResponsePayload = {
  summary: string;
  photoObservation?: string;
  extraCostItems?: ExtraCostItem[];
  riskAlerts: string[];
  contractorQuestions: string[];
  savingTips: string[];
  negotiationAngle: string;
};

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== "string") return "";
  return val.replace(/\s+/g, " ").trim().slice(0, maxLen);
}

export function validateConsultRequest(
  rawInput: unknown,
): { ok: true; data: ConsultRequestBody } | { ok: false; error: string } {
  if (!rawInput || typeof rawInput !== "object") {
    return { ok: false, error: "Dữ liệu checklist không hợp lệ." };
  }

  const raw = rawInput as Partial<ConsultRequestBody>;
  const cityLabel = sanitizeText(raw.cityLabel, 60);
  const houseTypeLabel = sanitizeText(raw.houseTypeLabel, 60);
  const areaM2 = sanitizeText(raw.areaM2, 20);
  const rangeP25Trieu = sanitizeText(raw.rangeP25Trieu, 20);
  const rangeP75Trieu = sanitizeText(raw.rangeP75Trieu, 20);

  if (!cityLabel || !houseTypeLabel || !areaM2 || !rangeP25Trieu || !rangeP75Trieu) {
    return { ok: false, error: "Thiếu thông tin cơ bản của căn nhà để phân tích." };
  }

  const selectedItems: ConsultChecklistItem[] = Array.isArray(raw.selectedItems)
    ? raw.selectedItems
        .filter(
          (item): item is ConsultChecklistItem =>
            Boolean(item) &&
            typeof item.label === "string" &&
            (item.severity === "light" ||
              item.severity === "heavy" ||
              item.severity === "skip"),
        )
        .slice(0, 15)
        .map((item) => ({
          label: sanitizeText(item.label, 100),
          severity: item.severity,
          p25Trieu: sanitizeText(item.p25Trieu, 20),
          p75Trieu: sanitizeText(item.p75Trieu, 20),
        }))
    : [];

  const skippedItems = Array.isArray(raw.skippedItems)
    ? raw.skippedItems
        .filter((s): s is string => typeof s === "string")
        .map((s) => sanitizeText(s, 100))
        .filter(Boolean)
        .slice(0, 15)
    : [];

  const photos: ConsultPhoto[] = [];
  if (Array.isArray(raw.photos)) {
    for (const p of raw.photos.slice(0, MAX_PHOTOS)) {
      if (!p || typeof p !== "object") continue;
      const mime = typeof p.mimeType === "string" ? p.mimeType.toLowerCase().trim() : "";
      const data = typeof p.data === "string" ? p.data.trim() : "";
      if (!ALLOWED_IMAGE_MIMES.has(mime)) continue;
      if (!data || data.length > MAX_PHOTO_BASE64_CHARS) {
        return {
          ok: false,
          error: "Ảnh đính kèm quá lớn (tối đa khoảng 350 KB sau nén). Hãy chọn ảnh nhỏ hơn.",
        };
      }
      if (!/^[A-Za-z0-9+/=]+$/.test(data)) continue;
      photos.push({
        mimeType: mime as ConsultPhoto["mimeType"],
        data,
      });
    }
  }

  return {
    ok: true,
    data: {
      cityLabel,
      districtLabel: sanitizeText(raw.districtLabel, 80),
      houseTypeLabel,
      areaM2,
      wcCount: sanitizeText(raw.wcCount, 10) || "1",
      floorCount: sanitizeText(raw.floorCount, 10),
      yearBuilt: sanitizeText(raw.yearBuilt, 10),
      accessLabel: sanitizeText(raw.accessLabel, 100) || "Chưa rõ",
      purposeLabel: sanitizeText(raw.purposeLabel, 40),
      budgetLabel: sanitizeText(raw.budgetLabel, 40),
      timelineLabel: sanitizeText(raw.timelineLabel, 40),
      dealStageLabel: sanitizeText(raw.dealStageLabel, 40),
      note: sanitizeText(raw.note, 100),
      rangeP25Trieu,
      rangeP75Trieu,
      usedMaintenanceBuffer: Boolean(raw.usedMaintenanceBuffer),
      hasStructuralFlag: Boolean(raw.hasStructuralFlag),
      selectedItems,
      skippedItems,
      userQuestion: sanitizeText(raw.userQuestion, 400),
      photos,
    },
  };
}

function buildConsultPrompt(body: ConsultRequestBody): string {
  const activeLines =
    body.selectedItems.length > 0
      ? body.selectedItems
          .map((item) => {
            const sevLabel =
              item.severity === "heavy"
                ? "Nặng"
                : item.severity === "light"
                  ? "Nhẹ"
                  : "Chưa rõ";
            const costPart =
              item.p25Trieu && item.p75Trieu ? ` (ước ${item.p25Trieu}–${item.p75Trieu} tr)` : "";
            return `- ${item.label}: mức ${sevLabel}${costPart}`;
          })
          .join("\n")
      : "- Không có hạng mục hư hỏng nào được đánh dấu (chỉ tính đệm bảo trì nhỏ).";

  const skippedPart =
    body.skippedItems && body.skippedItems.length > 0
      ? `\nCác hạng mục người mua chưa kiểm tra được ("Chưa rõ"): ${body.skippedItems.join(", ")}.`
      : "";

  const situationBits = [
    body.purposeLabel ? `Mục đích: ${body.purposeLabel}` : "",
    body.budgetLabel ? `Ngân sách sửa còn lại: ${body.budgetLabel}` : "",
    body.timelineLabel ? `Thời gian cần xong: ${body.timelineLabel}` : "",
    body.dealStageLabel ? `Thế thương lượng: ${body.dealStageLabel}` : "",
  ]
    .filter(Boolean)
    .join(" | ");

  const houseMeta = [
    `Loại nhà: ${body.houseTypeLabel}`,
    `Khu vực: ${body.cityLabel}${body.districtLabel ? ` (${body.districtLabel})` : ""}`,
    `Diện tích: ${body.areaM2} m²`,
    `Số WC: ${body.wcCount}`,
    body.floorCount ? `Tầng: ${body.floorCount}` : "",
    body.yearBuilt ? `Năm xây ước chừng: ${body.yearBuilt}` : "",
    `Điều kiện vận chuyển/thi công: ${body.accessLabel}`,
  ]
    .filter(Boolean)
    .join("\n");

  const photoPrompt =
    body.photos && body.photos.length > 0
      ? `\nNgười mua có gửi kèm ${body.photos.length} ảnh chụp hiện trạng thực tế. Hãy quan sát kỹ dấu hiệu trong ảnh (vết nứt, loang thấm, bong sơn, tủ điện, sàn/WC...) và điền mục photoObservation: nêu rõ nhìn thấy dấu hiệu gì, có xu hướng mức Nhẹ hay Nặng và cần kiểm tra trực tiếp thêm gì (luôn giữ thái độ thận trọng, không kết luận thay kiểm định kết cấu).`
      : "";

  const questionSection = body.userQuestion
    ? `\nYêu cầu / câu hỏi bổ sung của người mua: "${body.userQuestion}"\nHãy trả lời trực tiếp ngay trong summary. ĐẶC BIỆT: nếu người mua nhắc tới hạng mục NGOÀI 12 mục checklist chuẩn (ví dụ: nâng nền chống ngập, đóng tủ bếp, đập thông tường, làm cầu thang, thay mái tôn, sửa bể phốt, cổng rào...), hãy bóc tách và ước lượng khoảng chi phí thực tế tại ${body.cityLabel} (theo diện tích ${body.areaM2} m² và điều kiện tiếp cận) vào mảng extraCostItems (đơn vị: triệu đồng, kèm ghi chú những hạng mục kéo theo như cắt cửa, nâng cổ ống, phá dỡ...). Nếu câu hỏi không nhắc thêm hạng mục phát sinh nào ngoài checklist, để extraCostItems là mảng rỗng [].`
    : "";

  return [
    "THÔNG TIN CĂN NHÀ ĐANG XEM:",
    houseMeta,
    body.note ? `Ghi chú căn: ${body.note}` : "",
    situationBits ? `Hoàn cảnh người mua: ${situationBits}` : "",
    `Khoảng chi phí ước tính hiện tại của công cụ: ${body.rangeP25Trieu} – ${body.rangeP75Trieu} triệu đồng (đã gồm nhân công/vật tư phổ thông, phá dỡ & xà bần liên quan, dự phòng 12–18%; chưa gồm nội thất rời/tủ bếp mới/xây mới/VAT).`,
    body.hasStructuralFlag
      ? "Cảnh báo: Có dấu hiệu kết cấu nặng (nứt chéo/nghiêng/võng)."
      : "",
    "\nCÁC HẠNG MỤC NGƯỜI MUA ĐÃ CHỌN TRÊN CHECKLIST:",
    activeLines,
    skippedPart,
    photoPrompt,
    questionSection,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function generateConsultation(
  body: ConsultRequestBody,
  apiKey: string | undefined,
  modelOverride?: string,
): Promise<{ advice: ConsultResponsePayload; cached: boolean }> {
  const cacheKey = buildConsultCacheKey(body);
  const cachedHit = getCachedConsult(cacheKey);
  if (cachedHit) {
    return { advice: cachedHit, cached: true };
  }

  const cleanKey = apiKey?.trim();
  if (!cleanKey) {
    throw new Error("MISSING_API_KEY");
  }

  const ai = new GoogleGenAI({
    apiKey: cleanKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  const model = modelOverride?.trim() || DEFAULT_GEMINI_MODEL;
  const hasPhotos = Boolean(body.photos && body.photos.length > 0);

  const systemInstruction = [
    "Bạn là kỹ sư giám sát cải tạo nhà ở dân dụng giàu kinh nghiệm tại Hà Nội và TP.HCM, đóng vai trò cố vấn độc lập thứ hai (second opinion) cho người mua nhà cũ trước khi đặt cọc.",
    "Phong cách: thực tế, thẳng thắn, ngắn gọn, dễ hiểu bằng tiếng Việt tự nhiên, không văn hoa quảng cáo.",
    "Nguyên tắc bắt buộc:",
    "1. Bám sát ĐÚNG các hạng mục người dùng đã chọn và thông tin căn nhà (diện tích, hẻm/chung cư, số WC, hoàn cảnh). Không bịa thêm hư hỏng họ không chọn.",
    "2. Khi người mua nêu hạng mục NGOÀI checklist (như nâng nền nhà chống ngập, đóng tủ bếp, đập tường ngăn phòng, làm lại mái tôn/cầu thang, xử lý bể phốt...), hãy ước lượng khoảng chi phí hợp lý theo mặt bằng thợ Hà Nội / TP.HCM vào extraCostItems (đơn vị triệu đồng, minTrieu < maxTrieu), KHÔNG tính trùng với phần đã có trong checklist, và ghi chú rõ các chi phí kéo theo.",
    "3. Không tự đưa ra báo giá cam kết thay thợ; luôn nhắc tôn trọng khảo sát thực tế nếu có dấu hiệu nặng về kết cấu hoặc thấm.",
    "4. Nếu có ảnh đính kèm, nhận xét khách quan đúng những gì thấy trong ảnh và gợi ý mức Nhẹ hay Nặng để người mua đối chiếu lại checklist.",
    "5. Giữ mỗi gạch đầu dòng súc tích (1–2 câu ngắn, tối đa ~30–35 từ mỗi ý) để người dùng đọc nhanh ngay khi đang đi xem nhà.",
  ].join("\n");

  const prompt = buildConsultPrompt(body);
  const contents = hasPhotos
    ? {
        parts: [
          ...body.photos!.map((photo) => ({
            inlineData: {
              mimeType: photo.mimeType,
              data: photo.data,
            },
          })),
          { text: prompt },
        ],
      }
    : prompt;

  const properties: Record<string, unknown> = {
    summary: {
      type: Type.STRING,
      description:
        "Nhận định tổng quan 2–3 câu ngắn về mức độ sửa chữa của căn nhà này (và trả lời trực tiếp câu hỏi riêng nếu người dùng có hỏi).",
    },
    extraCostItems: {
      type: Type.ARRAY,
      description:
        "Danh sách ước lượng chi phí bổ sung cho các hạng mục NGOÀI checklist mà người dùng vừa nêu (để rỗng [] nếu không có hạng mục ngoài checklist nào).",
      items: {
        type: Type.OBJECT,
        properties: {
          item: { type: Type.STRING, description: "Tên ngắn gọn hạng mục phát sinh ngoài checklist." },
          minTrieu: { type: Type.NUMBER, description: "Mức thấp ước tính (triệu đồng), > 0." },
          maxTrieu: { type: Type.NUMBER, description: "Mức cao ước tính (triệu đồng), >= minTrieu." },
          note: { type: Type.STRING, description: "Ghi chú ngắn phạm vi & hạng mục dễ kéo theo (VD: cắt cửa, nâng ống thoát nước)." },
        },
        required: ["item", "minTrieu", "maxTrieu", "note"],
      },
    },
    riskAlerts: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "2–4 rủi ro ẩn hoặc chi phí dễ phát sinh nhất từ đúng các hạng mục đã chọn.",
    },
    contractorQuestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "3–4 câu hỏi thực tế người mua nên hỏi trực tiếp thợ khảo sát hoặc chủ nhà/môi giới.",
    },
    savingTips: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "2–3 gợi ý tối ưu chi phí hoặc chia thứ tự thi công hợp lý.",
    },
    negotiationAngle: {
      type: Type.STRING,
      description: "1–2 câu gợi ý góc thương lượng hoặc điều kiện trước khi đặt cọc.",
    },
  };

  const required = [
    "summary",
    "extraCostItems",
    "riskAlerts",
    "contractorQuestions",
    "savingTips",
    "negotiationAngle",
  ];

  if (hasPhotos) {
    properties.photoObservation = {
      type: Type.STRING,
      description:
        "2–3 câu nhận xét trực tiếp từ ảnh chụp hiện trạng (dấu hiệu nhìn thấy, gợi ý nên chấm Nhẹ hay Nặng, và điểm cần soi thêm tại hiện trường).",
    };
    required.push("photoObservation");
  }

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties,
            required,
          },
        },
      });

      const raw = (response.text ?? "").trim();
      if (!raw) throw new Error("EMPTY_AI_RESPONSE");
      const parsed = JSON.parse(raw) as ConsultResponsePayload;
      const extraCostItems: ExtraCostItem[] = Array.isArray(parsed.extraCostItems)
        ? parsed.extraCostItems
            .filter(
              (x): x is ExtraCostItem =>
                Boolean(x) &&
                typeof x.item === "string" &&
                typeof x.minTrieu === "number" &&
                typeof x.maxTrieu === "number" &&
                Number.isFinite(x.minTrieu) &&
                Number.isFinite(x.maxTrieu) &&
                x.minTrieu > 0 &&
                x.maxTrieu >= x.minTrieu &&
                x.maxTrieu <= 2000,
            )
            .slice(0, 5)
            .map((x) => ({
              item: sanitizeText(x.item, 100),
              minTrieu: Math.round(x.minTrieu * 10) / 10,
              maxTrieu: Math.round(x.maxTrieu * 10) / 10,
              note: sanitizeText(x.note, 260),
            }))
        : [];

      const advice: ConsultResponsePayload = {
        summary: sanitizeText(parsed.summary, 800),
        ...(hasPhotos && parsed.photoObservation
          ? { photoObservation: sanitizeText(parsed.photoObservation, 600) }
          : {}),
        ...(extraCostItems.length > 0 ? { extraCostItems } : {}),
        riskAlerts: Array.isArray(parsed.riskAlerts)
          ? parsed.riskAlerts.map((s) => sanitizeText(s, 320)).filter(Boolean).slice(0, 5)
          : [],
        contractorQuestions: Array.isArray(parsed.contractorQuestions)
          ? parsed.contractorQuestions.map((s) => sanitizeText(s, 320)).filter(Boolean).slice(0, 5)
          : [],
        savingTips: Array.isArray(parsed.savingTips)
          ? parsed.savingTips.map((s) => sanitizeText(s, 320)).filter(Boolean).slice(0, 4)
          : [],
        negotiationAngle: sanitizeText(parsed.negotiationAngle, 450),
      };
      setCachedConsult(cacheKey, advice);
      return { advice, cached: false };
    } catch (err) {
      lastError = err;
      const status =
        typeof err === "object" && err !== null && "status" in err
          ? Number((err as { status?: number }).status)
          : 0;
      if (attempt === 0 && (status >= 500 || status === 0)) {
        await new Promise((r) => setTimeout(r, 700));
        continue;
      }
      break;
    }
  }
  throw lastError;
}

export function mapAiError(err: unknown): { status: number; error: string } {
  const message = err instanceof Error ? err.message : String(err);
  const status =
    typeof err === "object" && err !== null && "status" in err
      ? Number((err as { status?: number }).status)
      : 0;

  if (message === "MISSING_API_KEY") {
    return {
      status: 503,
      error:
        "Chưa cấu hình GEMINI_API_KEY trên máy chủ. Hãy thêm secret GEMINI_API_KEY (Cloudflare Workers hoặc Settings > Secrets).",
    };
  }
  if (status === 400 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(message)) {
    return {
      status: 403,
      error: "Khóa AI chưa hợp lệ hoặc chưa đủ quyền. Vui lòng kiểm tra lại GEMINI_API_KEY.",
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(message)) {
    return {
      status: 429,
      error: "Lượt gọi AI miễn phí đang tạm chạm giới hạn. Vui lòng đợi khoảng 1 phút rồi thử lại.",
    };
  }
  return {
    status: 502,
    error: "Không nhận được phản hồi từ AI lúc này. Vui lòng thử lại sau ít giây.",
  };
}
