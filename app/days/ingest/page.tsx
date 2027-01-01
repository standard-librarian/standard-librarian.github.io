import type { Metadata } from "next";
import { todayCairoISO } from "@/lib/daily-food";
import { FoodIngestClient } from "@/components/FoodIngestClient";
import "@/components/food-log.css";

export const metadata: Metadata = {
  title: "Ingest Daily Food · Days",
  description: "Review, edit, and confirm food log payloads generated from AI chats before saving to mdht.me.",
  robots: { index: false, follow: false },
};

export default function DaysIngestPage() {
  const defaultDate = todayCairoISO();
  return <FoodIngestClient defaultDate={defaultDate} />;
}
