import type { Metadata } from "next";
import { getLatestNDays, loadAllDailyFoods, todayCairoISO } from "@/lib/daily-food";
import { FoodsHubClient } from "@/components/FoodsHubClient";
import "@/components/food-log.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Foods",
  description: "Latest 7 days of food logs, daily nutrition targets, and personal pantry macros.",
};

export default async function FoodsPage({
  searchParams,
}: {
  searchParams?: { tab?: string; view?: string; item?: string };
}) {
  const allDays = await loadAllDailyFoods();
  const today = todayCairoISO();
  const latestLogged = allDays[0]?.date ?? today;
  const anchor = latestLogged > today ? latestLogged : today;

  const latest7 = getLatestNDays(7, anchor);
  const latest8 = getLatestNDays(8, anchor);

  return (
    <FoodsHubClient
      allDays={allDays}
      latest7Dates={latest7.dates}
      latest8Dates={latest8.dates}
      initialTab={searchParams?.tab ?? searchParams?.view}
      initialItem={searchParams?.item}
    />
  );
}
