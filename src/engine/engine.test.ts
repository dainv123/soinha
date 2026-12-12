import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { estimate, formatTrieu } from "./estimate.ts";
import {
  answeredPct,
  contextReady,
  emptyAnswers,
  isCompleter,
  onHouseTypeChange,
  unansweredItemIds,
} from "./formRules.ts";
import { compareQuote, parseQuoteToVnd } from "./quoteCompare.ts";
import { decodeShare, encodeShare, shareUrl } from "./share.ts";
import { splitBeforeMoveIn } from "./situation.ts";

function baseHn() {
  return {
    city: "hn" as const,
    districtId: "hn-cg",
    access: "easy" as const,
    areaM2: "72",
    wcCount: "2",
  };
}

describe("formRules", () => {
  it("requires city, district, access, houseType, area for context", () => {
    const a = emptyAnswers();
    assert.equal(contextReady(a), false);
    a.city = "hn";
    a.houseType = "townhouse";
    a.areaM2 = "72";
    assert.equal(contextReady(a), false);
    a.districtId = "hn-cg";
    a.access = "easy";
    assert.equal(contextReady(a), true);
  });

  it("counts skip toward completion and hides roof item for apartment", () => {
    let a = emptyAnswers();
    a = onHouseTypeChange(
      { ...a, ...baseHn(), city: "hcm", districtId: "hcm-td", areaM2: "60" },
      "apartment",
    );
    assert.equal(unansweredItemIds(a).includes("8"), false);
    assert.equal(unansweredItemIds(a).length, 11);
    for (const id of unansweredItemIds(a)) {
      a.severityByItemId[id] = "skip";
    }
    assert.equal(answeredPct(a), 100);
    assert.equal(isCompleter(a), true);
  });
});

describe("estimate math & multipliers", () => {
  it("calculates exact single-item paint heavy range in Hanoi", () => {
    // 72 m² × (70k–130k) × 1.0 × 1.0 = 5,040,000 – 9,360,000 đ
    let a = emptyAnswers();
    a = onHouseTypeChange({ ...a, ...baseHn() }, "townhouse");
    for (const id of unansweredItemIds(a)) a.severityByItemId[id] = "none";
    a.severityByItemId["17"] = "heavy";
    const r = estimate(a);
    assert.equal(r.p25Vnd, 5_040_000);
    assert.equal(r.p75Vnd, 9_360_000);
    assert.equal(r.usedMaintenanceBuffer, false);
    assert.equal(r.confidence, "high");
    assert.ok(r.citationUrl.startsWith("https://"));
  });

  it("calculates light factor (0.4), WC qty (wcCount * 4), and structural heavy (1.35x p75)", () => {
    // Item 1 (crack) heavy on 50m² HN:
    // p25 = 50 * 350k * 1.0 = 17,500,000
    // p75 = 50 * 450k * 1.0 * 1.35 = 30,375,000
    let a = emptyAnswers();
    a = onHouseTypeChange({ ...a, ...baseHn(), areaM2: "50", wcCount: "2" }, "townhouse");
    for (const id of unansweredItemIds(a)) a.severityByItemId[id] = "none";
    a.severityByItemId["1"] = "heavy";
    const r = estimate(a);
    assert.equal(r.p25Vnd, 17_500_000);
    assert.equal(r.p75Vnd, 30_375_000);
    assert.equal(r.flags.structural, true);
    assert.equal(r.confidence, "low");

    // WC item 13 light with 3 WCs (3 * 4 = 12 m²) in HCMC (160k–240k):
    // p25 = 12 * 160k * 0.4 = 768,000; p75 = 12 * 240k * 0.4 = 1,152,000
    let b = emptyAnswers();
    b = onHouseTypeChange(
      { ...b, city: "hcm", districtId: "hcm-td", access: "easy", areaM2: "60", wcCount: "3" },
      "townhouse",
    );
    for (const id of unansweredItemIds(b)) b.severityByItemId[id] = "none";
    b.severityByItemId["13"] = "light";
    const rb = estimate(b);
    assert.equal(rb.p25Vnd, 768_000);
    assert.equal(rb.p75Vnd, 1_152_000);
  });

  it("uses RMS aggregation across multiple items accurately", () => {
    // Line A (item 17 heavy, 50m² HN): 3.5M – 6.5M (mid 5.0M, half 1.5M)
    // Line B (item 6 heavy, 50m² HN):  6.0M – 9.0M (mid 7.5M, half 1.5M)
    // Combined mid = 12.5M, halfRms = sqrt(1.5^2 + 1.5^2) = 2.1213203435596424M
    let a = emptyAnswers();
    a = onHouseTypeChange({ ...a, ...baseHn(), areaM2: "50" }, "townhouse");
    for (const id of unansweredItemIds(a)) a.severityByItemId[id] = "none";
    a.severityByItemId["17"] = "heavy";
    a.severityByItemId["6"] = "heavy";
    const r = estimate(a);
    const expectedHalf = Math.sqrt(1_500_000 ** 2 + 1_500_000 ** 2);
    assert.equal(r.p25Vnd, Math.round(12_500_000 - expectedHalf));
    assert.equal(r.p75Vnd, Math.round(12_500_000 + expectedHalf));
  });

  it("applies access (+10% alley, +6% restricted), yearBuilt, and apartment floor >= 8 multipliers", () => {
    let base = emptyAnswers();
    base = onHouseTypeChange(
      { ...base, ...baseHn(), areaM2: "100", access: "easy", floorCount: "1", yearBuilt: "" },
      "apartment",
    );
    for (const id of unansweredItemIds(base)) base.severityByItemId[id] = "none";
    base.severityByItemId["17"] = "heavy"; // 7M – 13M

    const rBase = estimate(base);
    assert.equal(rBase.p25Vnd, 7_000_000);

    // Restricted access (+6%)
    const rRestr = estimate({ ...base, access: "restricted" });
    assert.equal(rRestr.p25Vnd, Math.round(7_000_000 * 1.06));

    // Alley access (+10%) + built 1975 (+12%) + apartment floor 10 (+4%)
    const rCombo = estimate({ ...base, access: "alley", yearBuilt: "1975", floorCount: "10" });
    assert.equal(rCombo.p25Vnd, Math.round(7_000_000 * 1.1 * 1.12 * 1.04));
  });

  it("ignores stale roof severity on apartments", () => {
    let a = emptyAnswers();
    a = {
      ...a,
      ...baseHn(),
      houseType: "apartment",
      areaM2: "60",
      severityByItemId: { "8": "heavy", "17": "none" },
    };
    const r = estimate(a);
    assert.equal(r.usedMaintenanceBuffer, true);
    assert.equal(r.lines.some((l) => l.id === "8"), false);
  });

  it("uses maintenance buffer when all OK", () => {
    // 20 m² HN restricted (1.06): 20 * 70k * 0.15 * 1.06 = 222,600; 20 * 130k * 0.15 * 1.06 = 413,400
    let a = emptyAnswers();
    a = onHouseTypeChange(
      { ...a, city: "hn", districtId: "hn-out", access: "restricted", areaM2: "20" },
      "townhouse",
    );
    for (const id of unansweredItemIds(a)) a.severityByItemId[id] = "none";
    const r = estimate(a);
    assert.equal(r.usedMaintenanceBuffer, true);
    assert.equal(r.p25Vnd, 222_600);
    assert.equal(r.p75Vnd, 413_400);
    assert.equal(formatTrieu(r.p25Vnd), "0,2");
    assert.equal(formatTrieu(r.p75Vnd), "0,4");
  });
});

describe("quoteCompare", () => {
  it("parses dong, integer trieu, and decimal trieu accurately", () => {
    assert.equal(parseQuoteToVnd("120", "trieu"), 120_000_000);
    assert.equal(parseQuoteToVnd("6,5", "trieu"), 6_500_000);
    assert.equal(parseQuoteToVnd("6.5", "trieu"), 6_500_000);
    assert.equal(parseQuoteToVnd("120.000.000", "dong"), 120_000_000);
  });

  it("evaluates below, inside, above, and far_above bands accurately", () => {
    const base = { rangeP25Vnd: 49_000_000, rangeP75Vnd: 58_000_000, lines: [] };
    assert.equal(compareQuote({ ...base, raw: "40", unit: "trieu" }).band, "below");
    assert.equal(compareQuote({ ...base, raw: "52", unit: "trieu" }).band, "inside");
    assert.equal(compareQuote({ ...base, raw: "70", unit: "trieu" }).band, "above");
    const far = compareQuote({ ...base, raw: "120.000.000", unit: "dong" });
    assert.equal(far.band, "far_above");
    assert.equal(far.pctOfMid, 124);
  });

  it("rejects amounts under 1 triệu đồng", () => {
    const r = compareQuote({
      raw: "500000",
      unit: "dong",
      rangeP25Vnd: 49_000_000,
      rangeP75Vnd: 58_000_000,
      lines: [],
    });
    assert.match(r.error ?? "", /1 triệu/i);
  });
});

describe("share & situation", () => {
  it("round-trips share payload and sanitizes invalid optional fields", () => {
    let a = emptyAnswers();
    a = onHouseTypeChange(
      {
        ...a,
        city: "hn",
        districtId: "hn-hk",
        access: "restricted",
        areaM2: "80",
        wcCount: "99",
        yearBuilt: "1800",
        note: "Nhà ngõ 3m",
      },
      "townhouse",
    );
    for (const id of unansweredItemIds(a)) a.severityByItemId[id] = "light";
    const q = encodeShare(a);
    assert.ok(q);
    const back = decodeShare(q!);
    assert.equal(back?.city, "hn");
    assert.equal(back?.wcCount, "1");
    assert.equal(back?.yearBuilt, "");
    const url = shareUrl("https://soinha.workers.dev", "/", a);
    assert.ok(url?.includes("?q="));
  });

  it("splits heavy/structural items before cosmetic defer items", () => {
    let a = emptyAnswers();
    a = onHouseTypeChange({ ...a, ...baseHn(), purpose: "live" }, "townhouse");
    for (const id of unansweredItemIds(a)) a.severityByItemId[id] = "none";
    a.severityByItemId["1"] = "heavy";
    a.severityByItemId["17"] = "light";
    const r = estimate(a);
    const { before, defer } = splitBeforeMoveIn(r, a);
    assert.equal(before.some((l) => l.id === "1"), true);
    assert.equal(defer.some((l) => l.id === "17"), true);
  });
});
