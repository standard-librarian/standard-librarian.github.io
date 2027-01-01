import type { Metadata } from "next";
import { buildPublicWeightProgress, loadMergedWeights } from "@/lib/weights";
import { WeightProgressClient } from "@/components/WeightProgressClient";
import "@/components/food-log.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const entries = await loadMergedWeights();
  const summary = buildPublicWeightProgress(entries);
  const sign = summary.total_delta_kg > 0 ? "+" : "−";
  const abs = Math.abs(summary.total_delta_kg).toFixed(1);
  return {
    title: "Weight Progress",
    description: `${sign}${abs} kg relative progress across ${summary.total_weeks} weeks (${summary.count} check-ins).`,
  };
}

export default async function WeightPage() {
  const entries = await loadMergedWeights();
  const summary = buildPublicWeightProgress(entries);
  return <WeightProgressClient summary={summary} />;
}
