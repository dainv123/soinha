import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { estimate, formatTrieu, qtyFor, yearCoeff } from "./estimate.ts";
import {
  answeredPct,
  contextReady,
  emptyAnswers,
  isCompleter,
  onHouseTypeChange,
  parseYear,
  unansweredItemIds,
} from "./formRules.ts";
import { compareQuote, parseQuoteToVnd } from "./quoteCompare.ts";
import { decodeShare, encodeShare, shareUrl } from "./share.ts";
import { splitBeforeMoveIn } from "./situation.ts";
import { DISTRICTS, districtLabel } from "../data/locations.ts";
import { formatTyFromVnd, parseAskingPriceTy } from "./savedHomes.ts";
import {
  buildConsultCacheKey,
  checkAiRateLimit,
  getCachedConsult,
  resetAiGuardForTests,
  setCachedConsult,
} from "../server/aiGuard.ts";
import { buildSafePosthogUpstreamUrl, isAllowedSameOrigin } from "../server/originGuard.ts";

function baseHn() {
  return {
    city: "hn" as const,
    districtId: "hn-cg",
    access: "easy" as const,
    areaM2: "72",
    wcCount: "2",
  };
}

function baseHcm() {
  return {
    city: "hcm" as const,
    districtId: "hcm-bt",
    access: "easy" as const,
    areaM2: "60",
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

describe("calibrated physical quantities & estimate math", () => {
  it("computes calibrated physical proxies for wall, crack, roof, WC, and door quantities", () => {
    const a = onHouseTypeChange({ ...emptyAnswers(), ...baseHcm(), areaM2: "60", wcCount: "2" }, "townhouse");
    assert.equal(qtyFor("17", a), 60 * 2.2); // wall_area
    assert.equal(qtyFor("1", a), 21); // crack_area = max(10, 60 * 0.35)
    assert.equal(qtyFor("8", a), 45); // roof_area = max(45, 60 * 0.5)
    assert.equal(qtyFor("13", a), 24); // wc_plumbing = 2 * 12
    assert.equal(qtyFor("4", a), 20); // wc_waterproof = 2 * 10
    assert.equal(qtyFor("21", a), 2); // wc_set = 2
    assert.equal(qtyFor("20", a), 3); // door_set = round(60 / 22)

    // Small 30 m² townhouse uses full footprint for roof and min 10.5 m² for crack
    const small = onHouseTypeChange({ ...emptyAnswers(), ...baseHcm(), areaM2: "30", wcCount: "1" }, "townhouse");
    assert.equal(qtyFor("8", small), 30);
    assert.equal(qtyFor("1", small), 10.5);
    assert.equal(qtyFor("20", small), 2);
  });

  it("calculates calibrated paint heavy in Hanoi with wall_area (2.2x) and contingency overhead", () => {
    // 72 m² floor => 158.4 m² wall × (70k–120k) = 11,088,000 – 19,008,000 đ
    // No demolition trigger on paint, plus 12%–18% contingency
    let a = emptyAnswers();
    a = onHouseTypeChange({ ...a, ...baseHn() }, "townhouse");
    for (const id of unansweredItemIds(a)) a.severityByItemId[id] = "none";
    a.severityByItemId["17"] = "heavy";
    const r = estimate(a);

    const paintLine = r.lines.find((l) => l.id === "17");
    const contingencyLine = r.lines.find((l) => l.id === "contingency");
    assert.ok(paintLine);
    assert.ok(contingencyLine);
    assert.equal(r.lines.some((l) => l.id === "demo_rubble"), false);
    assert.equal(Math.round(paintLine.p25), 11_088_000);
    assert.equal(Math.round(paintLine.p75), 19_008_000);
    assert.equal(Math.round(contingencyLine.p25), Math.round(11_088_000 * 0.12));
    assert.equal(Math.round(contingencyLine.p75), Math.round(19_008_000 * 0.18));
    assert.equal(r.usedMaintenanceBuffer, false);
    assert.equal(r.confidence, "high");
    assert.ok(r.citationUrl.startsWith("https://"));
  });

  it("adds demolition + rubble line and 1.35x structural p75 for heavy crack", () => {
    // Item 1 heavy on 50m² HN => crack_area = 17.5 m²
    // Line 1: p25 = 17.5 * 300k = 5,250,000; p75 = 17.5 * 425k * 1.35 = 10,040,625
    let a = emptyAnswers();
    a = onHouseTypeChange({ ...a, ...baseHn(), areaM2: "50", wcCount: "2" }, "townhouse");
    for (const id of unansweredItemIds(a)) a.severityByItemId[id] = "none";
    a.severityByItemId["1"] = "heavy";
    const r = estimate(a);

    const crackLine = r.lines.find((l) => l.id === "1");
    const demoLine = r.lines.find((l) => l.id === "demo_rubble");
    assert.ok(crackLine);
    assert.ok(demoLine);
    assert.equal(Math.round(crackLine.p25), 5_250_000);
    assert.equal(Math.round(crackLine.p75), 10_040_625);
    assert.equal(demoLine.group, "site_overhead");
    assert.equal(r.flags.structural, true);
    assert.equal(r.confidence, "low");

    // WC item 13 light with 3 WCs (3 * 12 = 36 m²) in HCMC (87.5k–195k):
    // Line 13: p25 = 36 * 87.5k * 0.4 = 1,260,000; p75 = 36 * 195k * 0.4 = 2,808,000
    let b = emptyAnswers();
    b = onHouseTypeChange(
      { ...b, ...baseHcm(), areaM2: "60", wcCount: "3" },
      "townhouse",
    );
    for (const id of unansweredItemIds(b)) b.severityByItemId[id] = "none";
    b.severityByItemId["13"] = "light";
    const rb = estimate(b);
    const wcLine = rb.lines.find((l) => l.id === "13");
    assert.ok(wcLine);
    assert.equal(Math.round(wcLine.p25), 1_260_000);
    assert.equal(Math.round(wcLine.p75), 2_808_000);
  });

  it("uses blended interval aggregation (not over-narrowing RMS) across multiple items", () => {
    let a = emptyAnswers();
    a = onHouseTypeChange({ ...a, ...baseHn(), areaM2: "50" }, "townhouse");
    for (const id of unansweredItemIds(a)) a.severityByItemId[id] = "none";
    a.severityByItemId["17"] = "heavy";
    a.severityByItemId["6"] = "heavy";
    a.severityByItemId["9"] = "heavy";
    a.severityByItemId["19"] = "heavy";
    const r = estimate(a);

    const linearP25 = r.lines.reduce((s, l) => s + l.p25, 0);
    const linearP75 = r.lines.reduce((s, l) => s + l.p75, 0);
    const mid = (linearP25 + linearP75) / 2;
    const linearHalf = (linearP75 - linearP25) / 2;
    const halfRms = Math.sqrt(
      r.lines.reduce((s, l) => {
        const half = (l.p75 - l.p25) / 2;
        return s + half * half;
      }, 0),
    );
    const expectedHalf = Math.min(linearHalf, Math.max(halfRms, linearHalf * 0.72));
    assert.equal(r.p25Vnd, Math.round(mid - expectedHalf));
    assert.equal(r.p75Vnd, Math.round(mid + expectedHalf));
    // Verify blended half stays wider than pure RMS when 5+ lines are active
    assert.ok(expectedHalf > halfRms);
  });

  it("applies access (+10% alley, +6% restricted), yearBuilt, and apartment floor >= 8 multipliers", () => {
    let base = emptyAnswers();
    base = onHouseTypeChange(
      { ...base, ...baseHn(), areaM2: "100", access: "easy", floorCount: "1", yearBuilt: "" },
      "apartment",
    );
    for (const id of unansweredItemIds(base)) base.severityByItemId[id] = "none";
    base.severityByItemId["17"] = "heavy"; // wall = 220 m² × 70k = 15.4M

    const rBase = estimate(base);
    const basePaint = rBase.lines.find((l) => l.id === "17")!;
    assert.equal(Math.round(basePaint.p25), 15_400_000);

    // Restricted access (+6%)
    const rRestr = estimate({ ...base, access: "restricted" });
    assert.equal(rRestr.p25Vnd, Math.round(rBase.p25Vnd * 1.06));

    // Alley access (+10%) + built 1975 (+12%) + apartment floor 10 (+4%)
    const rCombo = estimate({ ...base, access: "alley", yearBuilt: "1975", floorCount: "10" });
    const comboPaint = rCombo.lines.find((l) => l.id === "17")!;
    assert.equal(Math.round(comboPaint.p25), Math.round(15_400_000 * 1.1 * 1.12 * 1.04));
  });

  it("shifts house-age multiplier and valid year upper bound dynamically over time", () => {
    // A 2018 house is 8 years old in 2026 (standard 1.0) and 12 years old in 2030 (+2%)
    assert.equal(yearCoeff(2018, 2026), 1);
    assert.equal(yearCoeff(2018, 2030), 1.02);
    assert.equal(yearCoeff(1995, 2026), 1.06);
    assert.equal(yearCoeff(1978, 2026), 1.12);
    assert.equal(parseYear("2030", 2026), null);
    assert.equal(parseYear("2030", 2030), 2030);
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

  it("uses calibrated maintenance buffer (wall_area * 8%) without overhead when all OK", () => {
    // 20 m² floor => 44 m² wall, HN restricted (1.06):
    // p25 = 44 * 70k * 0.08 * 1.06 = 261,184; p75 = 44 * 120k * 0.08 * 1.06 = 447,744
    let a = emptyAnswers();
    a = onHouseTypeChange(
      { ...a, city: "hn", districtId: "hn-out", access: "restricted", areaM2: "20" },
      "townhouse",
    );
    for (const id of unansweredItemIds(a)) a.severityByItemId[id] = "none";
    const r = estimate(a);
    assert.equal(r.usedMaintenanceBuffer, true);
    assert.equal(r.lines.some((l) => l.group === "site_overhead"), false);
    assert.equal(r.p25Vnd, 261_184);
    assert.equal(r.p75Vnd, 447_744);
    assert.equal(formatTrieu(r.p25Vnd), "0,3");
    assert.equal(formatTrieu(r.p75Vnd), "0,4");
  });
});

describe("calibrated real-world HN & HCMC renovation scenarios", () => {
  it("Scenario 1: HCMC 60 m² mid-renovation (2 WC, easy access) lands inside 50–105 triệu benchmark", () => {
    let a = emptyAnswers();
    a = onHouseTypeChange({ ...a, ...baseHcm(), areaM2: "60", wcCount: "2" }, "townhouse");
    for (const id of unansweredItemIds(a)) a.severityByItemId[id] = "none";
    // Typical mid-renovation: heavy repaint, light damp/elec/plumbing/ceiling/tile/WC/doors
    a.severityByItemId["17"] = "heavy";
    a.severityByItemId["6"] = "light";
    a.severityByItemId["9"] = "light";
    a.severityByItemId["13"] = "light";
    a.severityByItemId["18"] = "light";
    a.severityByItemId["19"] = "light";
    a.severityByItemId["4"] = "light";
    a.severityByItemId["21"] = "light";
    a.severityByItemId["20"] = "light";

    const r = estimate(a);
    assert.ok(r.lines.some((l) => l.id === "demo_rubble"));
    assert.ok(r.lines.some((l) => l.id === "contingency"));
    // Market calibration benchmark: ~50–105 triệu đồng
    assert.ok(r.p25Vnd >= 42_000_000 && r.p25Vnd <= 65_000_000, `Unexpected p25: ${r.p25Vnd}`);
    assert.ok(r.p75Vnd >= 78_000_000 && r.p75Vnd <= 115_000_000, `Unexpected p75: ${r.p75Vnd}`);
    assert.ok(r.p75Vnd / r.p25Vnd >= 1.5 && r.p75Vnd / r.p25Vnd <= 2.4);
  });

  it("Scenario 2: Hanoi 72 m² older townhouse (2 WC, alley +10%, built 1990 +6%) heavy refurbishment", () => {
    let a = emptyAnswers();
    a = onHouseTypeChange(
      { ...a, ...baseHn(), areaM2: "72", wcCount: "2", access: "alley", yearBuilt: "1990" },
      "townhouse",
    );
    for (const id of unansweredItemIds(a)) a.severityByItemId[id] = "none";
    a.severityByItemId["6"] = "heavy";
    a.severityByItemId["8"] = "light";
    a.severityByItemId["9"] = "heavy";
    a.severityByItemId["14"] = "heavy";
    a.severityByItemId["17"] = "heavy";
    a.severityByItemId["19"] = "heavy";
    a.severityByItemId["4"] = "heavy";
    a.severityByItemId["21"] = "heavy";

    const r = estimate(a);
    // Substantial renovation of 72 m² alley townhouse should be roughly 90–190 triệu
    assert.ok(r.p25Vnd >= 80_000_000 && r.p25Vnd <= 135_000_000, `Unexpected p25: ${r.p25Vnd}`);
    assert.ok(r.p75Vnd >= 135_000_000 && r.p75Vnd <= 220_000_000, `Unexpected p75: ${r.p75Vnd}`);
    assert.equal(r.location.accessFactor, 1.1);
  });

  it("Scenario 3: HCMC 65 m² apartment (floor 12 +4%, restricted +6%, light cosmetic refresh)", () => {
    let a = emptyAnswers();
    a = onHouseTypeChange(
      {
        ...a,
        ...baseHcm(),
        areaM2: "65",
        wcCount: "2",
        access: "restricted",
        floorCount: "12",
      },
      "apartment",
    );
    for (const id of unansweredItemIds(a)) a.severityByItemId[id] = "none";
    a.severityByItemId["17"] = "light"; // light repaint
    a.severityByItemId["18"] = "light"; // light ceiling touch-up
    a.severityByItemId["21"] = "light"; // light WC fixtures

    const r = estimate(a);
    assert.equal(r.lines.some((l) => l.id === "8"), false);
    assert.equal(r.citations.length, 3);
    assert.equal(r.citations.some((c) => c.url.includes("ngoinhahoanhao.vn")), true);
    assert.equal(r.citations.some((c) => c.url.includes("xaydunglenguyen.com")), true);
    assert.equal(r.citations.some((c) => c.url.includes("minhduy.vn")), false);
    // Light cosmetic apartment refresh should sit around 15–45 triệu
    assert.ok(r.p25Vnd >= 12_000_000 && r.p25Vnd <= 28_000_000, `Unexpected p25: ${r.p25Vnd}`);
    assert.ok(r.p75Vnd >= 24_000_000 && r.p75Vnd <= 50_000_000, `Unexpected p75: ${r.p75Vnd}`);

    // Verify Hanoi citations match the 5 verified live sources
    const hnEst = estimate(
      onHouseTypeChange({ ...emptyAnswers(), ...baseHn() }, "townhouse"),
    );
    assert.equal(hnEst.citations.length, 5);
    assert.equal(hnEst.citations.some((c) => c.url.includes("xaydunghaiphat.com")), true);
    assert.equal(hnEst.citations.some((c) => c.url.includes("krongpa.com")), true);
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

  it("splits heavy/structural items before cosmetic defer items and excludes site_overhead", () => {
    let a = emptyAnswers();
    a = onHouseTypeChange({ ...a, ...baseHn(), purpose: "live" }, "townhouse");
    for (const id of unansweredItemIds(a)) a.severityByItemId[id] = "none";
    a.severityByItemId["1"] = "heavy";
    a.severityByItemId["17"] = "light";
    const r = estimate(a);
    const { before, defer } = splitBeforeMoveIn(r, a);
    assert.equal(before.some((l) => l.id === "1"), true);
    assert.equal(defer.some((l) => l.id === "17"), true);
    assert.equal(before.some((l) => l.group === "site_overhead"), false);
    assert.equal(defer.some((l) => l.group === "site_overhead"), false);
  });

  it("supports full HN/HCM districts and legacy shared district IDs", () => {
    assert.ok(DISTRICTS.hn.length >= 18);
    assert.ok(DISTRICTS.hcm.length >= 20);
    assert.equal(districtLabel("hn", "hn-nam-tu-liem"), "Quận Nam Từ Liêm");
    assert.equal(districtLabel("hcm", "hcm-tan-phu"), "Quận Tân Phú");
    assert.equal(districtLabel("hn", "hn-cg"), "Cầu Giấy / Đống Đa / Thanh Xuân");
    assert.equal(districtLabel("hcm", "hcm-bt"), "Bình Thạnh / Gò Vấp / Tân Bình");
  });
});

describe("savedHomes helpers & AI quota guard", () => {
  it("parses asking price in ty dong and formats all-in VND totals cleanly", () => {
    assert.equal(parseAskingPriceTy("4,2"), 4.2);
    assert.equal(parseAskingPriceTy("3.85"), 3.85);
    assert.equal(parseAskingPriceTy(""), undefined);
    assert.equal(parseAskingPriceTy("999"), undefined);
    assert.equal(formatTyFromVnd(4_280_000_000), "4,28");
  });

  it("enforces sliding-window rate limit and caches text-only checklists while bypassing photo requests", () => {
    resetAiGuardForTests();
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < 6; i += 1) {
      assert.equal(checkAiRateLimit("1.2.3.4", t0 + i * 1000).allowed, true);
    }
    const blocked = checkAiRateLimit("1.2.3.4", t0 + 7000);
    assert.equal(blocked.allowed, false);
    // Different IP is unaffected
    assert.equal(checkAiRateLimit("5.6.7.8", t0 + 7000).allowed, true);

    const textBody = {
      cityLabel: "TP.HCM",
      houseTypeLabel: "Nhà phố",
      areaM2: "60",
      wcCount: "2",
      accessLabel: "Dễ tiếp cận",
      rangeP25Trieu: "50",
      rangeP75Trieu: "85",
      selectedItems: [],
    };
    const key = buildConsultCacheKey(textBody);
    assert.ok(key);
    const sampleAdvice = {
      summary: "OK",
      riskAlerts: [],
      contractorQuestions: [],
      savingTips: [],
      negotiationAngle: "",
    };
    setCachedConsult(key, sampleAdvice, t0);
    assert.deepEqual(getCachedConsult(key, t0 + 5000), sampleAdvice);

    // Photo payloads bypass cache
    const photoKey = buildConsultCacheKey({
      ...textBody,
      photos: [{ mimeType: "image/jpeg", data: "AAAA" }],
    });
    assert.equal(photoKey, null);
  });

  it("enforces same-origin host checks and blocks invalid PostHog proxy paths", () => {
    const host = "soinha.daidev.workers.dev";
    assert.equal(
      isAllowedSameOrigin({
        requestHost: host,
        origin: "https://soinha.daidev.workers.dev",
        requireSameOriginHeader: true,
      }),
      true,
    );
    assert.equal(
      isAllowedSameOrigin({
        requestHost: host,
        referer: "https://soinha.daidev.workers.dev/",
        requireSameOriginHeader: true,
      }),
      true,
    );
    assert.equal(
      isAllowedSameOrigin({
        requestHost: host,
        secFetchSite: "same-origin",
        requireSameOriginHeader: true,
      }),
      true,
    );
    assert.equal(
      isAllowedSameOrigin({
        requestHost: host,
        origin: "https://evil-site.example",
        requireSameOriginHeader: true,
      }),
      false,
    );
    assert.equal(
      isAllowedSameOrigin({
        requestHost: host,
        secFetchSite: "cross-site",
        origin: "https://soinha.daidev.workers.dev",
        requireSameOriginHeader: true,
      }),
      false,
    );
    assert.equal(
      isAllowedSameOrigin({
        requestHost: host,
        requireSameOriginHeader: true,
      }),
      false,
    );

    const staticUrl = buildSafePosthogUpstreamUrl("/static/recorder.js", "", "https://us.i.posthog.com");
    assert.equal(staticUrl?.url, "https://us-assets.i.posthog.com/static/recorder.js");
    assert.equal(staticUrl?.isStatic, true);

    assert.equal(buildSafePosthogUpstreamUrl("//evil.com/x", ""), null);
    assert.equal(buildSafePosthogUpstreamUrl("/../secret", ""), null);
    assert.equal(buildSafePosthogUpstreamUrl("/@evil.com", ""), null);
  });
});
