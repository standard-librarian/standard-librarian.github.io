import { describe, expect, it } from "vitest";
import {
  MAX_INGEST_BYTES,
  MAX_INGEST_ITEMS,
  buildFoodIngestUrl,
  decodeFoodIngestPayload,
  encodeFoodIngestPayload,
  extractDataParamFromHash,
  extractKeyParamFromHash,
  parseFoodIngestSearchParams,
  parseSmartFoodInput,
  validateFoodIngestInput,
} from "@/lib/food-ingest";

describe("food-ingest Base64URL UTF-8 & schema validation", () => {
  it("round-trips UTF-8 JSON including Arabic meal titles and defaults date + append mode", () => {
    const encoded = encodeFoodIngestPayload({
      items: [
        {
          time: "14:30",
          title: "فراخ مشوية 200 جم + رز أبيض 🍗",
          calories: 580,
          protein_g: 52.5,
          carbs_g: 48,
          fat_g: 12,
          note: "غداء",
        },
      ],
      water_liters: 2.5,
    });

    const url = buildFoodIngestUrl({
      items: [
        {
          time: "14:30",
          title: "فراخ مشوية 200 جم + رز أبيض 🍗",
          calories: 580,
          protein_g: 52.5,
          carbs_g: 48,
          fat_g: 12,
          sodium_mg: null,
          potassium_mg: null,
          image_url: "/days/images/clean-cut-plate.jpg",
          note: "غداء",
        },
      ],
      water_liters: 2.5,
    });
    expect(url.startsWith("https://mdht.me/days/ingest#data=")).toBe(true);

    const extracted = extractDataParamFromHash(`#data=${encoded}`);
    expect(extracted).toBe(encoded);

    const decoded = decodeFoodIngestPayload(encoded, "2027-01-01");
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;

    expect(decoded.payload.date).toBe("2027-01-01");
    expect(decoded.payload.mode).toBe("append");
    expect(decoded.payload.water_liters).toBe(2.5);
    expect(decoded.payload.items).toHaveLength(1);
    expect(decoded.payload.items[0].title).toBe("فراخ مشوية 200 جم + رز أبيض 🍗");
    expect(decoded.payload.items[0].calories).toBe(580);
    expect(decoded.payload.items[0].protein_g).toBe(52.5);
  });

  it("normalizes single-item objects, bare arrays, and tolerant field aliases", () => {
    const single = validateFoodIngestInput(
      { name: "Greek Yogurt", kcal: 170, p: 18, c: 9, f: 4, at: "11:00" },
      { fallbackDate: "2027-01-01" }
    );
    expect(single.ok).toBe(true);
    if (single.ok) {
      expect(single.payload.mode).toBe("append");
      expect(single.payload.items[0]).toMatchObject({
        time: "11:00",
        title: "Greek Yogurt",
        calories: 170,
        protein_g: 18,
        carbs_g: 9,
        fat_g: 4,
      });
    }

    const bareArr = validateFoodIngestInput(
      [
        { meal: "Eggs", calories: 210, protein: 18 },
        { meal: "Coffee", kcal: 15, protein: 1 },
      ],
      { fallbackDate: "2027-01-01" }
    );
    expect(bareArr.ok).toBe(true);
    if (bareArr.ok) {
      expect(bareArr.payload.items).toHaveLength(2);
      expect(bareArr.payload.mode).toBe("append");
    }
  });

  it("rejects malformed base64, invalid dates, oversized payloads, and too many items", () => {
    expect(decodeFoodIngestPayload("!!!not-base64!!!").ok).toBe(false);

    const badDate = validateFoodIngestInput({
      date: "2027-02-30",
      items: [{ title: "Test", calories: 100 }],
    });
    expect(badDate.ok).toBe(false);

    const huge = "A".repeat(Math.ceil((MAX_INGEST_BYTES * 4) / 3) + 64);
    expect(decodeFoodIngestPayload(huge).ok).toBe(false);

    const tooMany = validateFoodIngestInput(
      Array.from({ length: MAX_INGEST_ITEMS + 1 }, (_, i) => ({
        title: `Item ${i}`,
        calories: 50,
      }))
    );
    expect(tooMany.ok).toBe(false);
  });

  it("sanitizes unsafe image_url schemes", () => {
    const res = validateFoodIngestInput({
      items: [
        { title: "Salad", calories: 180, image_url: "javascript:alert(1)" },
      ],
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.payload.items[0].image_url).toBe("/days/images/clean-cut-plate.jpg");
    }
  });

  it("parses quick single-item query params", () => {
    const params = new URLSearchParams(
      "title=Grilled+Chicken&calories=420&protein_g=48&time=14:30&note=200g&date=2027-01-01"
    );
    const res = parseFoodIngestSearchParams(params, "2027-01-01");
    expect(res).not.toBeNull();
    expect(res?.ok).toBe(true);
    if (res && res.ok) {
      expect(res.payload.date).toBe("2027-01-01");
      expect(res.payload.mode).toBe("append");
      expect(res.payload.items[0]).toMatchObject({
        title: "Grilled Chicken",
        calories: 420,
        protein_g: 48,
        time: "14:30",
        note: "200g",
      });
    }
  });

  it("unwraps Gemini google.com/search?q= sanitized links and full chat replies", () => {
    const geminiWrapped =
      "سندوتشين توست حبة كاملة\n[Log to mdht.me](https://www.google.com/search?q=https://mdht.me/days/ingest%23data%3DeyJpdGVtcyI6W3sidGltZSI6IjExOjQ1IiwidGl0bGUiOiLYs9mG2K_ZiNiq2LTZitmGINiq2YjYs9iqINit2KjYqSDZg9in2YXZhNipICjYqNmK2LYg2LnZhNmJINmB2YjZhCkiLCJjYWxvcmllcyI6NTkwLCJwcm90ZWluX2ciOjMwLCJjYXJic19nIjo2NywiZmF0X2ciOjIyLCJub3RlIjoiNCDYtNix2KfYptitINiq2YjYs9iqINit2KjYqSDZg9in2YXZhNipICsg2KjZiti22KrZitmGICsgfjEwMCDYrNmFINmB2YjZhCDYqNiy2YrYqiDYrtmB2YrZgSJ9XX0)";

    const res = parseSmartFoodInput(geminiWrapped, "2027-01-01");
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.payload.date).toBe("2027-01-01");
    expect(res.payload.mode).toBe("append");
    expect(res.payload.items).toHaveLength(1);
    expect(res.payload.items[0].time).toBe("11:45");
    expect(res.payload.items[0].calories).toBe(590);
    expect(res.payload.items[0].protein_g).toBe(30);
    expect(res.payload.items[0].title).toContain("بيض على فول");
  });

  it("extracts optional #key or #token alongside #data in URL hash", () => {
    const hash = "#key=my-secret-key&data=eyJpdGVtcyI6W3sidGl0bGUiOiJUZWEifV19";
    expect(extractKeyParamFromHash(hash)).toBe("my-secret-key");
    expect(extractDataParamFromHash(hash)).toBe("eyJpdGVtcyI6W3sidGl0bGUiOiJUZWEifV19");

    const hash2 = "#data=eyJpdGVtcyI6W3sidGl0bGUiOiJUZWEifV19&token=alt-token";
    expect(extractKeyParamFromHash(hash2)).toBe("alt-token");
    expect(extractDataParamFromHash(hash2)).toBe("eyJpdGVtcyI6W3sidGl0bGUiOiJUZWEifV19");
  });
});
