import { GROUP_LABEL, type ItemGroup } from "../data/catalog";
import { districtLabel } from "../data/locations";
import { formatTrieu, type EstimateResult } from "./estimate";
import type { Answers } from "./formRules";
import { splitBeforeMoveIn } from "./situation";

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 3 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(truncateText(ctx, current, maxWidth));
  return lines.slice(0, maxLines);
}

/**
 * Generates a crisp 1080×1350 (4:5 Zalo-friendly) architectural summary PNG on-device.
 */
export async function downloadReportPng(
  answers: Answers,
  result: EstimateResult,
): Promise<boolean> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  const sans = '"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const serif = '"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const mono = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

  // Background
  ctx.fillStyle = "#F7F8F9";
  ctx.fillRect(0, 0, W, H);

  // Header Banner (#0E4D45)
  const headerH = 370;
  ctx.fillStyle = "#0E4D45";
  ctx.fillRect(0, 0, W, headerH);

  const pad = 64;
  const today = new Date().toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  // Eyebrow + Date
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = `600 22px ${sans}`;
  ctx.fillText("ƯỚC TÍNH SỬA NHÀ · BÁO CÁO NHANH", pad, 76);
  ctx.textAlign = "right";
  ctx.font = `500 22px ${mono}`;
  ctx.fillText(today, W - pad, 76);
  ctx.textAlign = "left";

  // Dominant Range
  const rangeText = `${formatTrieu(result.p25Vnd)} – ${formatTrieu(result.p75Vnd)} triệu đồng`;
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `600 68px ${serif}`;
  ctx.fillText(truncateText(ctx, rangeText, W - pad * 2), pad, 174);

  // Meta Line
  const dLabel = districtLabel(answers.city, answers.districtId);
  const houseLabel = answers.houseType === "apartment" ? "Chung cư" : "Nhà phố / thổ cư";
  const metaParts = [
    result.location.rateCityLabel,
    dLabel || null,
    answers.areaM2 ? `${answers.areaM2} m²` : null,
    `${answers.wcCount || "1"} WC`,
    houseLabel,
  ].filter(Boolean);

  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.font = `500 25px ${sans}`;
  ctx.fillText(truncateText(ctx, metaParts.join(" · "), W - pad * 2), pad, 232);

  // Note / Access Line
  const subLine = answers.note.trim()
    ? `Ghi chú: ${answers.note.trim()} · ${result.location.accessLabel}`
    : `Tiếp cận: ${result.location.accessLabel}`;
  ctx.fillStyle = "rgba(255,255,255,0.76)";
  ctx.font = `400 22px ${sans}`;
  ctx.fillText(truncateText(ctx, subLine, W - pad * 2), pad, 274);

  // Structural badge inside header if flagged
  if (result.flags.structural || result.proInspectIds.length > 0) {
    roundRect(ctx, pad, 300, W - pad * 2, 44, 10);
    ctx.fillStyle = "rgba(254, 226, 226, 0.16)";
    ctx.fill();
    ctx.fillStyle = "#FECACA";
    ctx.font = `600 20px ${sans}`;
    ctx.fillText(
      "⚠ Có dấu hiệu nặng ở kết cấu hoặc thấm/WC — nên nhờ thợ/kỹ sư khảo sát trước khi cọc",
      pad + 18,
      329,
    );
  }

  // Main White Card: Group Breakdown + Priority Items
  const cardX = pad;
  const cardY = headerH + 36;
  const cardW = W - pad * 2;
  const cardH = 620;
  roundRect(ctx, cardX, cardY, cardW, cardH, 20);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = "#E2E6EA";
  ctx.lineWidth = 2;
  ctx.stroke();

  let cursorY = cardY + 56;
  const innerX = cardX + 44;
  const innerW = cardW - 88;

  ctx.fillStyle = "#11181C";
  ctx.font = `600 30px ${serif}`;
  ctx.fillText("Phân bổ chi phí theo nhóm", innerX, cursorY);
  ctx.textAlign = "right";
  ctx.fillStyle = "#687582";
  ctx.font = `500 20px ${sans}`;
  ctx.fillText("Đơn vị: triệu đồng", innerX + innerW, cursorY);
  ctx.textAlign = "left";

  cursorY += 42;
  const sortedGroups = result.groupTotals
    .slice()
    .sort((a, b) => b.p75 - a.p75)
    .slice(0, 5);
  const maxGroupP75 = Math.max(...sortedGroups.map((g) => g.p75), 1);

  for (const g of sortedGroups) {
    ctx.fillStyle = "#11181C";
    ctx.font = `500 24px ${sans}`;
    ctx.fillText(GROUP_LABEL[g.group as ItemGroup], innerX, cursorY);

    ctx.textAlign = "right";
    ctx.font = `600 24px ${mono}`;
    ctx.fillText(`${formatTrieu(g.p25)} – ${formatTrieu(g.p75)} tr`, innerX + innerW, cursorY);
    ctx.textAlign = "left";

    // Bar track
    const barY = cursorY + 14;
    const barH = 12;
    roundRect(ctx, innerX, barY, innerW, barH, 6);
    ctx.fillStyle = "#EEF1F3";
    ctx.fill();

    // Bar fill
    const fillW = Math.max(40, Math.round((g.p75 / maxGroupP75) * innerW));
    roundRect(ctx, innerX, barY, fillW, barH, 6);
    ctx.fillStyle = "#0E4D45";
    ctx.fill();

    cursorY += 62;
  }

  // Divider inside card
  const split = splitBeforeMoveIn(result, answers);
  const dividerY = Math.max(cursorY + 6, cardY + 390);
  ctx.strokeStyle = "#E2E6EA";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, dividerY);
  ctx.lineTo(innerX + innerW, dividerY);
  ctx.stroke();

  let prioY = dividerY + 42;
  ctx.fillStyle = "#0E4D45";
  ctx.font = `600 24px ${sans}`;
  ctx.fillText(
    split.before.length > 0 ? "Ưu tiên xử lý trước khi dọn vào" : "Tóm tắt hiện trạng",
    innerX,
    prioY,
  );
  prioY += 36;

  if (split.before.length > 0) {
    for (const line of split.before.slice(0, 4)) {
      ctx.fillStyle = "#11181C";
      ctx.font = `400 22px ${sans}`;
      ctx.fillText(`• ${truncateText(ctx, line.label, innerW - 210)}`, innerX, prioY);

      ctx.textAlign = "right";
      ctx.fillStyle = "#4A5560";
      ctx.font = `500 22px ${mono}`;
      ctx.fillText(`${formatTrieu(line.p25)}–${formatTrieu(line.p75)} tr`, innerX + innerW, prioY);
      ctx.textAlign = "left";
      prioY += 36;
    }
  } else {
    ctx.fillStyle = "#4A5560";
    ctx.font = `400 22px ${sans}`;
    const noteLines = wrapLines(
      ctx,
      result.usedMaintenanceBuffer
        ? "Không ghi nhận hạng mục hư hỏng lớn — hiển thị khoản đệm bảo trì nhỏ để dự phòng."
        : "Các hạng mục đánh dấu đều ở mức nhẹ thẩm mỹ, có thể linh hoạt chia giai đoạn làm sau.",
      innerW,
      3,
    );
    for (const nl of noteLines) {
      ctx.fillText(nl, innerX, prioY);
      prioY += 34;
    }
  }

  // Scope Footer Box (Đã gồm / Chưa gồm)
  const scopeY = cardY + cardH + 28;
  const scopeH = 205;
  const colGap = 24;
  const colW = (cardW - colGap) / 2;

  // Left: Đã gồm
  roundRect(ctx, cardX, scopeY, colW, scopeH, 16);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = "#E2E6EA";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#0E4D45";
  ctx.font = `600 22px ${sans}`;
  ctx.fillText("Đã gồm trong khoảng ước", cardX + 28, scopeY + 42);
  ctx.fillStyle = "#4A5560";
  ctx.font = `400 20px ${sans}`;
  ctx.fillText("• Nhân công & vật tư phổ thông", cardX + 28, scopeY + 82);
  ctx.fillText("• Phá dỡ & vận chuyển xà bần cơ bản", cardX + 28, scopeY + 118);
  ctx.fillText("• Dự phòng phát sinh & điều phối (12–18%)", cardX + 28, scopeY + 154);

  // Right: Chưa gồm
  const rightX = cardX + colW + colGap;
  roundRect(ctx, rightX, scopeY, colW, scopeH, 16);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = "#E2E6EA";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#11181C";
  ctx.font = `600 22px ${sans}`;
  ctx.fillText("Chưa gồm", rightX + 28, scopeY + 42);
  ctx.fillStyle = "#4A5560";
  ctx.font = `400 20px ${sans}`;
  ctx.fillText("• Nội thất rời, tủ bếp mới, vật tư cao cấp", rightX + 28, scopeY + 82);
  ctx.fillText("• Xây mới, cơi nới, giàn giáo cao tầng", rightX + 28, scopeY + 118);
  ctx.fillText("• VAT (nếu tách riêng) & kiểm định độc lập", rightX + 28, scopeY + 154);

  // Bottom Disclaimer
  ctx.fillStyle = "#687582";
  ctx.font = `400 19px ${sans}`;
  ctx.fillText(
    "Lưu ý: Số liệu tham khảo theo hiện trạng tự chấm — không thay thế báo giá thợ hay kiểm tra pháp lý trước khi đặt cọc.",
    pad,
    H - 38,
  );

  // Trigger download
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/png"),
  );
  if (!blob) return false;

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const slugCity = answers.city === "hn" ? "ha-noi" : "tphcm";
  const slugArea = answers.areaM2 ? `-${answers.areaM2.replace(/[^\d]/g, "")}m2` : "";
  a.href = url;
  a.download = `uoc-tinh-sua-nha-${slugCity}${slugArea}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return true;
}
