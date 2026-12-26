export interface WeightEntry {
  date: string; // YYYY-MM-DD
  weight_kg: number;
  source?: string;
  notes?: string;
}

export const BASELINE_WEIGHTS: WeightEntry[] = [
  { date: "2026-01-24", weight_kg: 170.1, source: "user_voice_verified", notes: "" },
  { date: "2026-01-31", weight_kg: 169.0, source: "user_voice_verified", notes: "" },
  { date: "2026-02-07", weight_kg: 165.7, source: "user_voice_verified", notes: "" },
  { date: "2026-02-14", weight_kg: 164.3, source: "user_voice_verified", notes: "" },
  { date: "2026-02-21", weight_kg: 161.4, source: "user_voice_verified", notes: "" },
  { date: "2026-02-28", weight_kg: 159.5, source: "user_voice_verified", notes: "" },
  { date: "2026-03-07", weight_kg: 157.8, source: "user_voice_verified", notes: "" },
  { date: "2026-03-14", weight_kg: 155.0, source: "user_voice_verified", notes: "" },
  { date: "2026-03-28", weight_kg: 152.8, source: "user_voice_verified", notes: "" },
  { date: "2026-04-04", weight_kg: 151.1, source: "user_voice_verified", notes: "" },
  { date: "2026-04-11", weight_kg: 149.5, source: "user_voice_verified", notes: "" },
  { date: "2026-04-18", weight_kg: 148.3, source: "user_voice_verified", notes: "" },
  { date: "2026-04-25", weight_kg: 146.2, source: "user_voice_verified", notes: "" },
  { date: "2026-05-02", weight_kg: 145.1, source: "user_voice_verified", notes: "" },
  { date: "2026-05-09", weight_kg: 143.9, source: "user_voice_verified", notes: "" },
  { date: "2026-05-16", weight_kg: 142.4, source: "user_voice_verified", notes: "" },
  { date: "2026-05-23", weight_kg: 140.9, source: "user_voice_verified", notes: "" },
  { date: "2026-06-06", weight_kg: 139.0, source: "user_voice_verified", notes: "" },
  { date: "2026-06-21", weight_kg: 135.4, source: "user_voice_verified", notes: "" },
  { date: "2026-06-27", weight_kg: 136.0, source: "user_voice_verified", notes: "" },
  { date: "2026-07-04", weight_kg: 134.9, source: "user_voice_verified", notes: "" },
  { date: "2026-07-11", weight_kg: 134.0, source: "user_voice_verified", notes: "" },
  { date: "2026-07-18", weight_kg: 133.2, source: "user_voice_verified", notes: "" },
  { date: "2026-07-25", weight_kg: 131.2, source: "user_voice_verified", notes: "" },
  { date: "2026-08-01", weight_kg: 132.1, source: "user_voice_verified", notes: "" },
  { date: "2026-08-08", weight_kg: 131.2, source: "user_voice_verified", notes: "" },
  { date: "2026-08-22", weight_kg: 131.2, source: "user_voice_verified", notes: "" },
  { date: "2026-08-29", weight_kg: 130.4, source: "user_voice_verified", notes: "" },
  { date: "2026-09-05", weight_kg: 131.6, source: "user_voice_verified", notes: "" },
  { date: "2026-10-03", weight_kg: 131.2, source: "user_voice_verified", notes: "" },
  { date: "2026-10-10", weight_kg: 128.8, source: "user_voice_verified", notes: "" },
  { date: "2026-11-09", weight_kg: 133.9, source: "user_voice_verified", notes: "" },
  { date: "2026-12-12", weight_kg: 139.7, source: "user_voice_verified", notes: "" },
  { date: "2026-12-19", weight_kg: 134.7, source: "user_voice_verified", notes: "Diet check-in: -5.0 kg vs Dec 12 (139.7)" },
  { date: "2026-12-26", weight_kg: 132.9, source: "home_scale", notes: "Check-in: -1.8 kg vs Dec 19 (134.7)" },
];
