"use client";

import { useState } from "react";
import Link from "next/link";
import { copyTextReliably } from "@/lib/clipboard";
import type { WeightProgressSummary } from "@/lib/weights";
import type { DailyFoodLog } from "@/lib/daily-food-baseline";
import {
  Demo01GravityPlates,
  Demo02TopoTerrain,
  Demo03Plate3D,
  Demo04Flythrough,
  Demo05MacroCrystal,
} from "@/components/lab/Lab3DScenes";
import {
  Demo06TossableCards,
  Demo07VernierScrubber,
  Demo08LiquidTank,
  Demo09Sonification,
  Demo10DynamicIsland,
  Demo11SpotlightCards,
} from "@/components/lab/LabTactileDemos";
import {
  Demo12Equivalents,
  Demo13WhatIfDial,
  Demo14MomentumHeatmap,
  Demo15EraChapters,
  Demo16Odometer,
  Demo17ThermalReceipt,
  Demo18CircadianClock,
  Demo19SankeyFlow,
  Demo20OgShareCard,
} from "@/components/lab/LabStoryDemos";
import {
  DemoR201Oscilloscope,
  DemoR202SplitFlap,
  DemoR203Chronograph,
  DemoR204VuMeters,
  DemoR205Burette,
  DemoR206Hourglass,
  DemoR207BalanceScale,
  DemoR208ThermalStrip,
} from "@/components/lab/Lab2HardwareDemos";
import {
  DemoR209StepSequencer,
  DemoR210VinylDisc,
  DemoR211CassetteDeck,
  DemoR212BoardingPass,
  DemoR213NutritionFacts,
  DemoR214PunchCard,
  DemoR215ContactSheet,
} from "@/components/lab/Lab2AudioPrintDemos";
import {
  DemoR216ProteinRiver,
  DemoR217PhaseSpace,
  DemoR218ParetoFrontier,
  DemoR219SmallMultiples,
  DemoR220CliTelemetry,
} from "@/components/lab/Lab2TufteDemos";
import {
  DemoR301UnifiedVernierChart,
  DemoR302FluidOrbs,
  DemoR303AmbientPlayback,
  DemoR304FocusSankey,
  DemoR305ProReceipt,
  DemoR306MagneticDock,
  DemoR307WalletStack,
  DemoR308ComparisonCurtain,
} from "@/components/lab/Lab3DemosA";
import {
  DemoR309CalorieHorizon,
  DemoR310ToggleRings,
  DemoR311KineticType,
  DemoR312VelocityBlades,
  DemoR313SwapSimulator,
  DemoR314UnifiedSnapshot,
  DemoR315ParticleStream,
  DemoR316FocusReader,
} from "@/components/lab/Lab3DemosB";

type Round = "r3" | "r1" | "r2";
type Category = "all" | "weight" | "foods" | "both";

interface IdeaSpec {
  key: string;
  round: Round;
  title: string;
  target: "Weight" | "Foods" | "Both";
  cat: Category[];
  desc: string;
  render: () => React.ReactNode;
}

export function LabShowcaseClient({
  weightSummary,
  foodDays,
}: {
  weightSummary: WeightProgressSummary;
  foodDays: DailyFoodLog[];
}) {
  const [round, setRound] = useState<Round>("r3");
  const [filter, setFilter] = useState<Category>("all");
  const [picks, setPicks] = useState<string[]>([
    "R1 #07",
    "R1 #08",
    "R1 #09",
    "R1 #17",
    "R1 #19",
  ]);
  const [copied, setCopied] = useState(false);

  const round3Ideas: IdeaSpec[] = [
    {
      key: "R3 #01",
      round: "r3",
      title: "Unified Vernier Chart Scrubber",
      target: "Weight",
      cat: ["weight"],
      desc: "Spline chart fused directly to a tactile tick-ruler with subtle mechanical clicks & new-low chime.",
      render: () => <DemoR301UnifiedVernierChart points={weightSummary.points} />,
    },
    {
      key: "R3 #02",
      round: "r3",
      title: "Fluid Glass Macro Orbs",
      target: "Foods",
      cat: ["foods"],
      desc: "Translucent dark-glass spheres with dual-wave fluid physics that surge when switching days.",
      render: () => <DemoR302FluidOrbs days={foodDays} />,
    },
    {
      key: "R3 #03",
      round: "r3",
      title: "Ambient 'Play 48 Weeks' Curve",
      target: "Weight",
      cat: ["weight"],
      desc: "Live self-drawing progress spline paired with warm ambient fifths & lowpass swells.",
      render: () => <DemoR303AmbientPlayback points={weightSummary.points} />,
    },
    {
      key: "R3 #04",
      round: "r3",
      title: "Focus-Dimming Sankey Flow",
      target: "Foods",
      cat: ["foods"],
      desc: "Hover or tap any meal to dim the rest and isolate its exact % of daily protein & calories.",
      render: () => <DemoR304FocusSankey />,
    },
    {
      key: "R3 #05",
      round: "r3",
      title: "Monochrome Receipt (Dark / Paper + 7d)",
      target: "Foods",
      cat: ["foods"],
      desc: "Elevated single-day or 7-day receipt with Dark/Paper switch and crisp 2× Retina PNG export.",
      render: () => <DemoR305ProReceipt days={foodDays} />,
    },
    {
      key: "R3 #06",
      round: "r3",
      title: "Magnetic Spring Day Dock",
      target: "Foods",
      cat: ["foods"],
      desc: "macOS/Rauno cosine-magnification dock with live mini protein rings inside each day.",
      render: () => <DemoR306MagneticDock days={foodDays} />,
    },
    {
      key: "R3 #07",
      round: "r3",
      title: "Apple Wallet Stacked Day Passes",
      target: "Foods",
      cat: ["foods"],
      desc: "Matte-black depth-stacked day passes — tap any pass behind to spring it to the front.",
      render: () => <DemoR307WalletStack days={foodDays} />,
    },
    {
      key: "R3 #08",
      round: "r3",
      title: "Glass Curtain Comparison Blade",
      target: "Weight",
      cat: ["weight"],
      desc: "Drag the vertical glass divider to physically reveal your 5.0× gap vs the average dieter.",
      render: () => <DemoR308ComparisonCurtain summary={weightSummary} />,
    },
    {
      key: "R3 #09",
      round: "r3",
      title: "Fluid Calorie Horizon Line",
      target: "Foods",
      cat: ["foods"],
      desc: "Razor-thin architectural line with ambient aurora glow & clickable meal nodes along the bar.",
      render: () => <DemoR309CalorieHorizon days={foodDays} />,
    },
    {
      key: "R3 #10",
      round: "r3",
      title: "Spring Macro Rings + Meal Toggles",
      target: "Foods",
      cat: ["foods"],
      desc: "Concentric rings where tapping any meal toggles it on/off live ('what if I skip popcorn?').",
      render: () => <DemoR310ToggleRings days={foodDays} />,
    },
    {
      key: "R3 #11",
      round: "r3",
      title: "Kinetic Typography Hero",
      target: "Weight",
      cat: ["weight"],
      desc: "Glide across the oversized −37.2 kg headline for subtle tracking & depth-parallax milestones.",
      render: () => <DemoR311KineticType summary={weightSummary} />,
    },
    {
      key: "R3 #12",
      round: "r3",
      title: "Precision Velocity Blade Array",
      target: "Weight",
      cat: ["weight"],
      desc: "35 hair-thin momentum blades (emerald drops below, amber rebounds above) with neighbor ripple.",
      render: () => <DemoR312VelocityBlades points={weightSummary.points} />,
    },
    {
      key: "R3 #13",
      round: "r3",
      title: "Interactive Cut Swap Simulator",
      target: "Foods",
      cat: ["foods"],
      desc: "Test cleaner swaps for a heavy evening snack and watch daily kcal & deficit morph live.",
      render: () => <DemoR313SwapSimulator />,
    },
    {
      key: "R3 #14",
      round: "r3",
      title: "Unified Health Snapshot + PNG",
      target: "Both",
      cat: ["both", "weight", "foods"],
      desc: "One Linear-grade dark card combining −37.2 kg sparkline + 7d food stats with PNG download.",
      render: () => <DemoR314UnifiedSnapshot summary={weightSummary} />,
    },
    {
      key: "R3 #15",
      round: "r3",
      title: "Living Protein-Density Particle Field",
      target: "Foods",
      cat: ["foods"],
      desc: "Calm micro-particle stream where exact emerald particle ratio matches your protein density.",
      render: () => <DemoR315ParticleStream days={foodDays} />,
    },
    {
      key: "R3 #16",
      round: "r3",
      title: "Zero-Chrome Focus Reader",
      target: "Foods",
      cat: ["foods"],
      desc: "Pure Paco Coursey minimalism — calm typography, hairline rules, instant ← / → day stepping.",
      render: () => <DemoR316FocusReader days={foodDays} />,
    },
  ];

  const round1Ideas: IdeaSpec[] = [
    { key: "R1 #01", round: "r1", title: "3D Gravity-Shed Weight Plates", target: "Weight", cat: ["weight"], desc: "37 physical 1 kg plates dropping with bounce.", render: () => <Demo01GravityPlates totalDeltaKg={weightSummary.total_delta_kg} /> },
    { key: "R1 #02", round: "r1", title: "3D Topographic Descent Terrain", target: "Weight", cat: ["weight"], desc: "Wireframe canyon of your 48-week curve.", render: () => <Demo02TopoTerrain points={weightSummary.points} /> },
    { key: "R1 #03", round: "r1", title: "3D Floating Plate Builder", target: "Foods", cat: ["foods"], desc: "3D objects dropping onto a rotating plate.", render: () => <Demo03Plate3D /> },
    { key: "R1 #04", round: "r1", title: "3D Year Camera Flythrough", target: "Weight", cat: ["weight"], desc: "3D spline flythrough through −10/−20/−30/−40 gates.", render: () => <Demo04Flythrough points={weightSummary.points} /> },
    { key: "R1 #05", round: "r1", title: "3D Macro Crystal / Energy Prism", target: "Foods", cat: ["foods"], desc: "Rotating faceted crystal morphing per day.", render: () => <Demo05MacroCrystal days={foodDays} /> },
    { key: "R1 #06", round: "r1", title: "Physics Tossable Pantry Cards", target: "Foods", cat: ["foods"], desc: "Drag & drop pantry tiles into Today's Plate.", render: () => <Demo06TossableCards /> },
    { key: "R1 #07", round: "r1", title: "Teenage Engineering Vernier Scrubber", target: "Weight", cat: ["weight"], desc: "OP-1 ruler scrubber with mechanical ticks.", render: () => <Demo07VernierScrubber points={weightSummary.points} /> },
    { key: "R1 #08", round: "r1", title: "Liquid-Glass Calorie & Protein Tanks", target: "Foods", cat: ["foods"], desc: "Sloshing fluid wave tanks toward 2,000 kcal / 120g P.", render: () => <Demo08LiquidTank days={foodDays} /> },
    { key: "R1 #09", round: "r1", title: "Web Audio 'Play Your Year' Synth", target: "Weight", cat: ["weight"], desc: "5-second musical sonification of your 48 weeks.", render: () => <Demo09Sonification points={weightSummary.points} /> },
    { key: "R1 #10", round: "r1", title: "Morphing Dynamic Island Dock", target: "Both", cat: ["both", "foods"], desc: "Spring-morphing status pill across views.", render: () => <Demo10DynamicIsland /> },
    { key: "R1 #11", round: "r1", title: "Cursor-Reactive Specular Borders", target: "Both", cat: ["both", "weight", "foods"], desc: "Cursor-tracking 1px emerald rim glow.", render: () => <Demo11SpotlightCards /> },
    { key: "R1 #12", round: "r1", title: "Real-World Weight Equivalents", target: "Weight", cat: ["weight"], desc: "−37.2 kg as suitcases, water bottles, car tires.", render: () => <Demo12Equivalents totalDeltaKg={weightSummary.total_delta_kg} /> },
    { key: "R1 #13", round: "r1", title: "Interactive 'What-If' Pace Dial", target: "Weight", cat: ["weight"], desc: "Live pace dial bending −50 / −60 kg arrival dates.", render: () => <Demo13WhatIfDial summary={weightSummary} /> },
    { key: "R1 #14", round: "r1", title: "52-Week GitHub Momentum Heatmap", target: "Weight", cat: ["weight"], desc: "Year-long momentum heatmap.", render: () => <Demo14MomentumHeatmap points={weightSummary.points} /> },
    { key: "R1 #15", round: "r1", title: "Chapter / Era Story Markers", target: "Weight", cat: ["weight"], desc: "Documentary chapters highlighting the curve.", render: () => <Demo15EraChapters points={weightSummary.points} /> },
    { key: "R1 #16", round: "r1", title: "Mechanical Rolling Odometer", target: "Both", cat: ["both", "weight", "foods"], desc: "Spinning split-flap numeric counters.", render: () => <Demo16Odometer /> },
    { key: "R1 #17", round: "r1", title: "Thermal Receipt + PNG Export", target: "Foods", cat: ["foods"], desc: "Dot-matrix receipt with PNG export.", render: () => <Demo17ThermalReceipt days={foodDays} /> },
    { key: "R1 #18", round: "r1", title: "24-Hour Circadian Meal Clock", target: "Foods", cat: ["foods"], desc: "Watch-face fasting arc vs eating window.", render: () => <Demo18CircadianClock /> },
    { key: "R1 #19", round: "r1", title: "Meals → Macros Sankey Ribbon", target: "Foods", cat: ["foods"], desc: "Flow from meals into protein & remaining kcal.", render: () => <Demo19SankeyFlow /> },
    { key: "R1 #20", round: "r1", title: "Dynamic 1200×630 OG Share Cards", target: "Both", cat: ["both", "weight", "foods"], desc: "Live preview of social share cards.", render: () => <Demo20OgShareCard summary={weightSummary} days={foodDays} /> },
  ];

  const round2Ideas: IdeaSpec[] = [
    { key: "R2 #01", round: "r2", title: "Tektronix Phosphor Oscilloscope", target: "Weight", cat: ["weight"], desc: "CRT vector beam of velocity.", render: () => <DemoR201Oscilloscope points={weightSummary.points} /> },
    { key: "R2 #02", round: "r2", title: "Solari Split-Flap Board", target: "Foods", cat: ["foods"], desc: "Electromechanical airport board.", render: () => <DemoR202SplitFlap days={foodDays} /> },
    { key: "R2 #03", round: "r2", title: "Mechanical Chronograph", target: "Foods", cat: ["foods"], desc: "Coaxial watch dial.", render: () => <DemoR203Chronograph days={foodDays} /> },
    { key: "R2 #04", round: "r2", title: "Nagra VU Meters", target: "Weight", cat: ["weight"], desc: "Twin analog needle meters.", render: () => <DemoR204VuMeters points={weightSummary.points} /> },
    { key: "R2 #05", round: "r2", title: "Chemistry Burette", target: "Foods", cat: ["foods"], desc: "Lab titration tube.", render: () => <DemoR205Burette /> },
    { key: "R2 #06", round: "r2", title: "Stratified Hourglass", target: "Foods", cat: ["foods"], desc: "Layered calorie hourglass.", render: () => <DemoR206Hourglass /> },
    { key: "R2 #07", round: "r2", title: "Apothecary Balance Scale", target: "Foods", cat: ["foods"], desc: "Pendulum beam scale.", render: () => <DemoR207BalanceScale days={foodDays} /> },
    { key: "R2 #08", round: "r2", title: "Infrared Week Strip", target: "Foods", cat: ["foods"], desc: "FLIR false-color strip.", render: () => <DemoR208ThermalStrip days={foodDays} /> },
    { key: "R2 #09", round: "r2", title: "TR-808 Meal Sequencer", target: "Foods", cat: ["foods"], desc: "7-day beat grid.", render: () => <DemoR209StepSequencer /> },
    { key: "R2 #10", round: "r2", title: "33 RPM Vinyl Disc", target: "Weight", cat: ["weight"], desc: "Spiral vinyl groove.", render: () => <DemoR210VinylDisc points={weightSummary.points} /> },
    { key: "R2 #11", round: "r2", title: "Cassette Tape Deck", target: "Weight", cat: ["weight"], desc: "Dual-spool voice deck.", render: () => <DemoR211CassetteDeck points={weightSummary.points} /> },
    { key: "R2 #12", round: "r2", title: "Tear-Off Boarding Pass", target: "Foods", cat: ["foods"], desc: "Perforated stub pass.", render: () => <DemoR212BoardingPass /> },
    { key: "R2 #13", round: "r2", title: "Weekly Nutrition Facts", target: "Foods", cat: ["foods"], desc: "FDA-style weekly label.", render: () => <DemoR213NutritionFacts days={foodDays} /> },
    { key: "R2 #14", round: "r2", title: "IBM Punch Card", target: "Weight", cat: ["weight"], desc: "80-column punch card.", render: () => <DemoR214PunchCard summary={weightSummary} /> },
    { key: "R2 #15", round: "r2", title: "35mm Contact Sheet", target: "Foods", cat: ["foods"], desc: "Film strip with loupe.", render: () => <DemoR215ContactSheet /> },
    { key: "R2 #16", round: "r2", title: "Protein-Density River", target: "Foods", cat: ["foods"], desc: "Tufte braided streamgraph.", render: () => <DemoR216ProteinRiver days={foodDays} /> },
    { key: "R2 #17", round: "r2", title: "Phase-Space Portrait", target: "Weight", cat: ["weight"], desc: "Δ kg vs velocity plot.", render: () => <DemoR217PhaseSpace points={weightSummary.points} /> },
    { key: "R2 #18", round: "r2", title: "Pareto Frontier Scatter", target: "Foods", cat: ["foods"], desc: "Calories vs Protein frontier.", render: () => <DemoR218ParetoFrontier days={foodDays} /> },
    { key: "R2 #19", round: "r2", title: "Small-Multiples Matrix", target: "Foods", cat: ["foods"], desc: "4 meal-slot sparklines.", render: () => <DemoR219SmallMultiples /> },
    { key: "R2 #20", round: "r2", title: "CLI Telemetry Mode", target: "Both", cat: ["both", "weight", "foods"], desc: "htop terminal view.", render: () => <DemoR220CliTelemetry summary={weightSummary} days={foodDays} /> },
  ];

  const allIdeas = [...round3Ideas, ...round1Ideas, ...round2Ideas];
  const activePool = round === "r3" ? round3Ideas : round === "r1" ? round1Ideas : round2Ideas;
  const visible = activePool.filter((item) => filter === "all" || item.cat.includes(filter));

  function togglePick(key: string) {
    setPicks((prev) => (prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]));
  }

  async function copyPicks() {
    const names = picks
      .map((k) => {
        const item = allIdeas.find((x) => x.key === k);
        return item ? `${item.key} ${item.title}` : k;
      })
      .join(", ");
    await copyTextReliably(`My mdht.me picks: ${names}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="fl-page wide">
      <div className="fl-topbar">
        <div className="fl-crumbs">
          <Link href="/">mdht.me</Link>
          <span className="sep">/</span>
          <span className="cur">Creative Lab</span>
        </div>

        <div className="fl-nav-group">
          <div className="fl-seg">
            <button
              type="button"
              className={`fl-seg-btn ${round === "r3" ? "active" : ""}`}
              onClick={() => {
                setRound("r3");
                setFilter("all");
              }}
            >
              Round 3 (16 Modern)
            </button>
            <button
              type="button"
              className={`fl-seg-btn ${round === "r1" ? "active" : ""}`}
              onClick={() => {
                setRound("r1");
                setFilter("all");
              }}
            >
              Round 1
            </button>
            <button
              type="button"
              className={`fl-seg-btn ${round === "r2" ? "active" : ""}`}
              onClick={() => {
                setRound("r2");
                setFilter("all");
              }}
            >
              Round 2
            </button>
          </div>
          <Link className="fl-btn subtle" href="/foods">
            Foods
          </Link>
          <Link className="fl-btn subtle" href="/weight">
            Weight
          </Link>
        </div>
      </div>

      <header className="fl-head">
        <div className="fl-title-row">
          <div>
            <h1 className="fl-title">
              {round === "r3"
                ? "Round 3 · Pure Modern Craft"
                : round === "r1"
                  ? "Round 1"
                  : "Round 2"}
            </h1>
            <p className="fl-sub">
              {round === "r3"
                ? "Zero retro cosplay or gimmicky props — 16 calm, tactile, fluid, Apple × Rauno × Linear interactions built off your 5 picks."
                : "Archive of earlier exploration rounds."}
            </p>
          </div>

          <div className="fl-filter-row" style={{ marginBottom: 0 }}>
            {(
              [
                ["all", "All"],
                ["weight", "Weight"],
                ["foods", "Foods"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`fl-pill ${filter === k ? "active" : ""}`}
                onClick={() => setFilter(k)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <section className="lab-grid">
        {visible.map((idea) => {
          const picked = picks.includes(idea.key);
          return (
            <article key={idea.key} className={`lab-card ${picked ? "picked" : ""}`}>
              <div className="lab-card-head">
                <div>
                  <div className="lab-card-num">
                    {idea.key} · {idea.target}
                  </div>
                  <h2 className="lab-card-title">{idea.title}</h2>
                  <p className="lab-card-desc">{idea.desc}</p>
                </div>
                <button
                  type="button"
                  className={`fl-btn ${picked ? "active" : ""}`}
                  style={{ height: 28, fontSize: "0.74rem", flexShrink: 0 }}
                  onClick={() => togglePick(idea.key)}
                >
                  {picked ? "★ Picked" : "☆ Pick"}
                </button>
              </div>
              {idea.render()}
            </article>
          );
        })}
      </section>

      {picks.length > 0 && (
        <div className="fl-plate-dock">
          <div className="fl-plate-nums">
            <strong style={{ color: "var(--fl-good)" }}>{picks.length} picked:</strong>
            <span>{picks.join(" · ")}</span>
          </div>
          <div className="fl-nav-group">
            <button type="button" className="fl-btn primary" onClick={copyPicks}>
              {copied ? "Copied shortlist ✓" : "Copy my picks"}
            </button>
            <button type="button" className="fl-btn subtle" onClick={() => setPicks([])}>
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
