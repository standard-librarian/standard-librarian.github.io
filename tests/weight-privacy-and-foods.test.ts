import { describe, expect, it } from "vitest";
import { BASELINE_WEIGHTS } from "@/lib/weights-baseline";
import { buildPublicWeightProgress } from "@/lib/weights";
import { BASELINE_DAILY_FOODS, DAILY_TARGETS } from "@/lib/daily-food-baseline";
import { getCurrentWeekEndingSaturday, getLatestNDays } from "@/lib/daily-food";

describe("weight progress privacy (shift-invariance)", () => {
  it("never exposes absolute weights or back-calculable fields", () => {
    const summary = buildPublicWeightProgress(BASELINE_WEIGHTS);
    const serialized = JSON.stringify(summary);

    // Must not contain any absolute weight values or BMI/height/goal fields
    for (const forbidden of ["170.1", "132.9", "134.7", "139.7", "128.8", "weight_kg", "bmi", "height", "bmr", "tdee"]) {
      expect(serialized.toLowerCase()).not.toContain(forbidden);
    }

    // Strict shift-invariance: shifting every weight by an arbitrary constant produces identical output
    const shifted = BASELINE_WEIGHTS.map((e) => ({
      ...e,
      weight_kg: Math.round((e.weight_kg + 42.5) * 10) / 10,
    }));
    expect(buildPublicWeightProgress(shifted)).toEqual(summary);

    // Sanity check relative metrics
    expect(summary.total_delta_kg).toBe(-37.2);
    expect(summary.peak_delta_kg).toBe(-41.3);
    expect(summary.points[0].delta_kg).toBe(0);
  });
});

describe("weekly food log setup (Dec 25, 2026 to Jan 1, 2027)", () => {
  it("includes updated targets and all logged days from the weekly JSON", () => {
    expect(DAILY_TARGETS.calories_cap).toBe(2000);
    expect(DAILY_TARGETS.protein_g_min).toBe(110);
    expect(DAILY_TARGETS.protein_g).toBe(120);

    const byDate = new Map(BASELINE_DAILY_FOODS.map((d) => [d.date, d]));
    expect(byDate.get("2026-12-25")?.total_calories).toBe(650);
    expect(byDate.get("2026-12-28")?.total_calories).toBe(828);
    expect(byDate.get("2026-12-29")?.total_calories).toBe(728);
    expect(byDate.get("2026-12-30")?.total_calories).toBe(2085);
    expect(byDate.get("2026-12-30")?.total_protein).toBe(128);
    expect(byDate.get("2026-12-31")?.total_calories).toBe(1762);
    expect(byDate.get("2026-12-31")?.total_protein).toBe(112);
    expect(byDate.get("2027-01-01")?.total_calories).toBe(65);
  });

  it("computes rolling 7-day window and current Sun-Sat week accurately", () => {
    const win = getLatestNDays(7, "2027-01-01");
    expect(win.startIso).toBe("2026-12-26");
    expect(win.endIso).toBe("2027-01-01");
    expect(win.dates).toHaveLength(7);

    const curWeek = getCurrentWeekEndingSaturday("2027-01-01");
    expect(curWeek.startIso).toBe("2026-12-27");
    expect(curWeek.endIso).toBe("2027-01-02");
  });
});
