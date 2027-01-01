import type { Metadata } from "next";
import { buildPublicWeightProgress, loadMergedWeights } from "@/lib/weights";
import { loadAllDailyFoods } from "@/lib/daily-food";
import { LabShowcaseClient } from "@/components/lab/LabShowcaseClient";
import "@/components/food-log.css";
import "@/components/lab/lab.css";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Creative Lab · 20 Prototypes",
  description: "Interactive sandbox of 20 creative 3D, tactile, audio, and editorial prototypes for mdht.me/foods and mdht.me/weight.",
  robots: { index: false, follow: false },
};

export default async function LabPage() {
  const [weights, foodDays] = await Promise.all([
    loadMergedWeights(),
    loadAllDailyFoods(),
  ]);
  const weightSummary = buildPublicWeightProgress(weights);
  return <LabShowcaseClient weightSummary={weightSummary} foodDays={foodDays} />;
}
