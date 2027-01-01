import { describe, expect, it } from "vitest";
import {
  dateToPath,
  formatMediumDate,
  formatMonthDay,
  formatSignedKg,
  formatSignedRate,
  getCurrentWeekEndingSaturday,
  getLatestNDays,
  isValidIsoDate,
  shiftIsoDate,
} from "@/lib/core/date";
import {
  aggregateMealFlow,
  classifyMeal,
  computeSankeyLayout,
} from "@/lib/domain/sankey";
import type { DailyFoodLog } from "@/lib/daily-food-baseline";

describe("lib/core/date deep module", () => {
  it("validates, shifts, and formats ISO dates cleanly", () => {
    expect(isValidIsoDate("2027-01-01")).toBe(true);
    expect(isValidIsoDate("2027-02-30")).toBe(false);
    expect(shiftIsoDate("2026-12-31", 1)).toBe("2027-01-01");
    expect(dateToPath("2027-01-01")).toBe("/2027/01/01");
    expect(formatMediumDate("2026-12-26")).toBe("Dec 26, 2026");
    expect(formatMonthDay("2026-12-26")).toBe("Dec 26");
    expect(formatSignedKg(-37.2)).toBe("−37.2 kg");
    expect(formatSignedKg(1.4)).toBe("+1.4 kg");
    expect(formatSignedKg(0)).toBe("0.0 kg");
    expect(formatSignedRate(-0.78)).toBe("−0.78 kg/wk");
  });

  it("computes rolling windows and Sun-Sat weeks accurately", () => {
    const rolling = getLatestNDays(7, "2027-01-01");
    expect(rolling.startIso).toBe("2026-12-26");
    expect(rolling.endIso).toBe("2027-01-01");
    expect(rolling.dates).toHaveLength(7);

    const curWeek = getCurrentWeekEndingSaturday("2027-01-01");
    expect(curWeek.startIso).toBe("2026-12-27");
    expect(curWeek.endIso).toBe("2027-01-02");
  });
});

describe("lib/domain/sankey deep module", () => {
  it("classifies both English and Arabic meal titles accurately", () => {
    const mk = (title: string, note = "") => ({
      id: "1",
      time: "",
      title,
      calories: 300,
      protein_g: 20,
      image_url: "",
      note,
    });
    expect(classifyMeal(mk("سندوتشين توست بيض على فول"))).toBe("bf");
    expect(classifyMeal(mk("فراخ مشوية", "غداء"))).toBe("ln");
    expect(classifyMeal(mk("شاي بلبن", "فجر"))).toBe("sn");
    expect(classifyMeal(mk("Greek yogurt", "Dinner"))).toBe("dn");
  });

  it("computes daily averages (not summed totals) and clamps ribbons strictly within bar bounds", () => {
    const logs: DailyFoodLog[] = [
      {
        date: "2026-12-30",
        total_calories: 2000,
        total_protein: 140,
        water_liters: 3,
        walk_minutes: 45,
        status: "on_track",
        notes: "",
        items: [
          { id: "a", time: "10:00", title: "Toast & Eggs", calories: 600, protein_g: 36, image_url: "", note: "Breakfast" },
          { id: "b", time: "14:00", title: "Grilled Chicken", calories: 800, protein_g: 70, image_url: "", note: "Lunch" },
          { id: "c", time: "17:00", title: "Tea with milk", calories: 100, protein_g: 4, image_url: "", note: "Snack" },
          { id: "d", time: "20:00", title: "Yogurt Bowl", calories: 500, protein_g: 30, image_url: "", note: "Dinner" },
        ],
      },
      {
        date: "2026-12-31",
        total_calories: 1600,
        total_protein: 100,
        water_liters: 3,
        walk_minutes: 30,
        status: "on_track",
        notes: "",
        items: [
          { id: "e", time: "10:00", title: "Toast & Eggs", calories: 400, protein_g: 24, image_url: "", note: "Breakfast" },
          { id: "f", time: "14:00", title: "Tuna Salad", calories: 600, protein_g: 50, image_url: "", note: "Lunch" },
          { id: "g", time: "17:00", title: "Coffee", calories: 100, protein_g: 6, image_url: "", note: "Drink" },
          { id: "h", time: "20:00", title: "Cottage Cheese", calories: 500, protein_g: 20, image_url: "", note: "Dinner" },
        ],
      },
    ];

    const flow = aggregateMealFlow(logs);
    expect(flow.dayCount).toBe(2);
    expect(flow.avgKcal).toBe(1800);
    expect(flow.avgP).toBe(120);

    const layout = computeSankeyLayout(flow);
    expect(layout.nodes).toHaveLength(4);

    // Last node (Dinner) must remain strictly inside SVG bottom padding (never clipped!)
    const dinner = layout.nodes[layout.nodes.length - 1];
    expect(dinner.srcY + dinner.hL).toBeLessThanOrEqual(layout.H - 18);
    expect(layout.rightOtherTop + layout.rightOtherH).toBeLessThanOrEqual(layout.H - 18);
  });
});
