"use client";

import { useEffect, useState } from "react";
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
import {
  DemoR401ElasticWeek,
  DemoR402MorphingCapsule,
  DemoR403DeficitRunway,
  DemoR404MicroBarMeals,
  DemoR405ScoreHalo,
  DemoR406CompareTwoDays,
  DemoR407StreakRibbon,
  DemoR408RestOfToday,
  DemoR409Waterfall,
  DemoR410CommandMealSim,
} from "@/components/lab/Lab4EditorialDemos";
import {
  DemoR501EnergyAura,
  DemoR502DotMatrix,
  DemoR503LiquidCapsule,
  DemoR504ElasticPull,
  DemoR505RipplePulse,
  DemoR506Leaderboard,
  DemoR507CurveLens,
  DemoR508Metaballs,
  DemoR509TactileStepper,
  DemoR510MomentumDrift,
} from "@/components/lab/Lab5MotionDemos";
import {
  DemoR601StoryCarousel,
  DemoR602RatioTierMatrix,
  DemoR603PeakReclaim,
  DemoR604MealTreemap,
  DemoR605SwissPoster,
  DemoR606AdherenceCalendar,
  DemoR607MovingAverage,
  DemoR608WhatsAppBuilder,
  DemoR609CorrelationStrip,
  DemoR610SwissIndexCard,
} from "@/components/lab/Lab6ArtifactDemos";

type Round = "r3" | "r4" | "r5" | "r6" | "r1" | "r2" | "picked";
type Category = "all" | "weight" | "foods";

const STORAGE_KEY = "mdht-lab-state-v1";
const DEFAULT_PICKS = ["R1 #07", "R1 #08", "R1 #09", "R1 #17", "R1 #19"];

interface IdeaSpec {
  key: string;
  round: "r1" | "r2" | "r3" | "r4" | "r5" | "r6";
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
  const [round, setRound] = useState<Round>("r4");
  const [filter, setFilter] = useState<Category>("all");
  const [picks, setPicks] = useState<string[]>(DEFAULT_PICKS);
  const [removed, setRemoved] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [copied, setCopied] = useState(false);

  // Load persisted picks & permanently removed items from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { picks?: string[]; removed?: string[] };
        if (Array.isArray(parsed.picks)) setPicks(parsed.picks);
        if (Array.isArray(parsed.removed)) setRemoved(parsed.removed);
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ picks, removed }));
    } catch {
      // ignore storage errors
    }
  }, [picks, removed, hydrated]);

  const allIdeas: IdeaSpec[] = [
    // ROUND 4 — Editorial & Spatial Motion
    { key: "R4 #01", round: "r4", title: "Elastic Expanding Week Strip", target: "Foods", cat: ["foods"], desc: "Click any day in the 7-day strip to smoothly expand it into a full stat card.", render: () => <DemoR401ElasticWeek days={foodDays} /> },
    { key: "R4 #02", round: "r4", title: "Morphing Progress Capsule", target: "Foods", cat: ["foods"], desc: "Single sleek pill switching fluidly between Calories, Protein, and Deficit.", render: () => <DemoR402MorphingCapsule /> },
    { key: "R4 #03", round: "r4", title: "Minimalist Relative Runway", target: "Weight", cat: ["weight"], desc: "Proportional trajectory strip from Day 0 through −37.2 kg toward −50 / −60 kg.", render: () => <DemoR403DeficitRunway summary={weightSummary} /> },
    { key: "R4 #04", round: "r4", title: "Hover-Expandable Macro Micro-Bars", target: "Foods", cat: ["foods"], desc: "Whisper-compact meal rows revealing proportional protein share smoothly on hover.", render: () => <DemoR404MicroBarMeals days={foodDays} /> },
    { key: "R4 #05", round: "r4", title: "Ambient Daily Score Halo", target: "Foods", cat: ["foods"], desc: "Soft breathing glow card rating each day out of 100 on calories + protein.", render: () => <DemoR405ScoreHalo days={foodDays} /> },
    { key: "R4 #06", round: "r4", title: "Split-View Compare Two Days", target: "Foods", cat: ["foods"], desc: "Side-by-side comparison of any two days with live calorie & protein deltas.", render: () => <DemoR406CompareTwoDays days={foodDays} /> },
    { key: "R4 #07", round: "r4", title: "Interlocking Streak Ribbon", target: "Weight", cat: ["weight"], desc: "35 glass capsules — hover any drop to illuminate its entire consecutive streak beam.", render: () => <DemoR407StreakRibbon points={weightSummary.points} /> },
    { key: "R4 #08", round: "r4", title: "'Rest of Today' Budget Allocator", target: "Foods", cat: ["foods"], desc: "Live splitter for today's remaining 1,935 kcal & 116g protein across meals.", render: () => <DemoR408RestOfToday /> },
    { key: "R4 #09", round: "r4", title: "Step-Delta Waterfall Chart", target: "Weight", cat: ["weight"], desc: "Financial-grade floating waterfall bars connecting your latest 12 weigh-ins.", render: () => <DemoR409Waterfall points={weightSummary.points} /> },
    { key: "R4 #10", round: "r4", title: "Command-Bar Natural Meal Simulator", target: "Foods", cat: ["foods"], desc: "⌘K-style quick input + instant chips to simulate adding meals in real time.", render: () => <DemoR410CommandMealSim /> },

    // ROUND 5 — Shaders, Light & Tactile Micro-Physics
    { key: "R5 #01", round: "r5", title: "Mesh-Gradient Energy Aura", target: "Foods", cat: ["foods"], desc: "Living multi-blob aurora whose color temperature reflects your daily cut balance.", render: () => <DemoR501EnergyAura days={foodDays} /> },
    { key: "R5 #02", round: "r5", title: "Magnetic Repulsion Dot Matrix", target: "Weight", cat: ["weight"], desc: "280-dot field carving your progress curve in emerald — cursor smoothly repels nearby dots.", render: () => <DemoR502DotMatrix points={weightSummary.points} /> },
    { key: "R5 #03", round: "r5", title: "Liquid-Glass Specular Capsule", target: "Foods", cat: ["foods"], desc: "Horizontal fluid-glass pill with cursor-tracking light refraction.", render: () => <DemoR503LiquidCapsule /> },
    { key: "R5 #04", round: "r5", title: "Elastic Pull-to-Compare Peak", target: "Weight", cat: ["weight"], desc: "Drag downward with rubber-band resistance to reveal your −41.3 kg peak & remaining gap.", render: () => <DemoR504ElasticPull summary={weightSummary} /> },
    { key: "R5 #05", round: "r5", title: "Harmonic Ripple Milestone Pulse", target: "Weight", cat: ["weight"], desc: "Tap any −10 kg milestone to emit a damped emerald wave ring + pure sine chime.", render: () => <DemoR505RipplePulse /> },
    { key: "R5 #06", round: "r5", title: "Dynamic Protein Leaderboard", target: "Foods", cat: ["foods"], desc: "Instantly rank your week's meals by Protein Ratio, Total Protein, or Lowest Calories.", render: () => <DemoR506Leaderboard days={foodDays} /> },
    { key: "R5 #07", round: "r5", title: "Vector Magnifier Curve Lens", target: "Weight", cat: ["weight"], desc: "Glide a 2.1× circular zoom lens along your 48-week curve to inspect micro-steps.", render: () => <DemoR507CurveLens points={weightSummary.points} /> },
    { key: "R5 #08", round: "r5", title: "Soft-Body Metaball Macro Fusion", target: "Foods", cat: ["foods"], desc: "Gooey SVG shader orbs that organically fuse as protein-to-calorie alignment climbs.", render: () => <DemoR508Metaballs /> },
    { key: "R5 #09", round: "r5", title: "Tactile Spring Target Stepper", target: "Foods", cat: ["foods"], desc: "Crisp Rauno-style circular stepper with spring pop for tuning daily targets.", render: () => <DemoR509TactileStepper /> },
    { key: "R5 #10", round: "r5", title: "Momentum Drift Field", target: "Weight", cat: ["weight"], desc: "Layered particle drift moving at your actual recent pace vs overall vs average dieter.", render: () => <DemoR510MomentumDrift summary={weightSummary} /> },

    // ROUND 6 — Editorial Artifacts, Social Cards & Smart Utility
    { key: "R6 #01", round: "r6", title: "Story-Mode Weekly Carousel", target: "Both", cat: ["foods", "weight"], desc: "4 tap-through editorial story slides (Week, Protein, Top Meal, Weight Momentum).", render: () => <DemoR601StoryCarousel summary={weightSummary} /> },
    { key: "R6 #02", round: "r6", title: "Protein-per-100-kcal Tier Matrix", target: "Foods", cat: ["foods"], desc: "Crisp S-Tier / A-Tier / Treat ranking of every meal from your week.", render: () => <DemoR602RatioTierMatrix days={foodDays} /> },
    { key: "R6 #03", round: "r6", title: "Countdown to Peak Reclaim (−41.3)", target: "Weight", cat: ["weight"], desc: "Relative progress bar showing you're 4.1 kg (90.1%) back to your all-time best drop.", render: () => <DemoR603PeakReclaim summary={weightSummary} /> },
    { key: "R6 #04", round: "r6", title: "Architectural Meal-Density Treemap", target: "Foods", cat: ["foods"], desc: "Clean rectangular treemap where emerald border brightness encodes protein density.", render: () => <DemoR604MealTreemap days={foodDays} /> },
    { key: "R6 #05", round: "r6", title: "Swiss Progress Poster + PNG", target: "Weight", cat: ["weight"], desc: "Gallery-grade 4:5 dark poster with your relative vector curve + 720×900 PNG download.", render: () => <DemoR605SwissPoster summary={weightSummary} /> },
    { key: "R6 #06", round: "r6", title: "Quiet 14-Day Adherence Calendar", target: "Foods", cat: ["foods"], desc: "Minimalist Apple-style 14-day dot grid with instant daily summary readout.", render: () => <DemoR606AdherenceCalendar days={foodDays} /> },
    { key: "R6 #07", round: "r6", title: "Moving-Average Noise Stripper", target: "Weight", cat: ["weight"], desc: "Toggle 3 / 6 / 12-point moving averages to smooth away weekly water fluctuations.", render: () => <DemoR607MovingAverage points={weightSummary.points} /> },
    { key: "R6 #08", round: "r6", title: "One-Tap WhatsApp Summary Builder", target: "Foods", cat: ["foods"], desc: "Pre-formatted mobile WhatsApp recap of your week with 1-click reliable copy.", render: () => <DemoR608WhatsAppBuilder /> },
    { key: "R6 #09", round: "r6", title: "Dual Food × Weight Correlation Strip", target: "Both", cat: ["foods", "weight"], desc: "Clean side-by-side strip pairing weekly calorie/protein averages with scale drops.", render: () => <DemoR609CorrelationStrip /> },
    { key: "R6 #10", round: "r6", title: "Pure Swiss Index Card Summary", target: "Foods", cat: ["foods"], desc: "Numbered editorial meal index (01, 02, 03) with bracketed variance & crisp hairline totals.", render: () => <DemoR610SwissIndexCard days={foodDays} /> },

    // ROUND 3 — Pure Modern Craft
    { key: "R3 #01", round: "r3", title: "Unified Vernier Chart Scrubber", target: "Weight", cat: ["weight"], desc: "Spline chart fused to a tactile tick-ruler with mechanical clicks & new-low chime.", render: () => <DemoR301UnifiedVernierChart points={weightSummary.points} /> },
    { key: "R3 #02", round: "r3", title: "Fluid Glass Macro Orbs", target: "Foods", cat: ["foods"], desc: "Translucent dark-glass spheres with dual-wave fluid physics that surge on day switch.", render: () => <DemoR302FluidOrbs days={foodDays} /> },
    { key: "R3 #03", round: "r3", title: "Ambient 'Play 48 Weeks' Curve", target: "Weight", cat: ["weight"], desc: "Live self-drawing progress spline paired with warm ambient fifths & lowpass swells.", render: () => <DemoR303AmbientPlayback points={weightSummary.points} /> },
    { key: "R3 #04", round: "r3", title: "Focus-Dimming Sankey Flow", target: "Foods", cat: ["foods"], desc: "Hover or tap any meal to dim the rest and isolate its exact % of daily protein & calories.", render: () => <DemoR304FocusSankey /> },
    { key: "R3 #05", round: "r3", title: "Monochrome Receipt (Dark / Paper + 7d)", target: "Foods", cat: ["foods"], desc: "Elevated single-day or 7-day receipt with Dark/Paper switch & 2× PNG export.", render: () => <DemoR305ProReceipt days={foodDays} /> },
    { key: "R3 #06", round: "r3", title: "Magnetic Spring Day Dock", target: "Foods", cat: ["foods"], desc: "macOS/Rauno cosine-magnification dock with live mini protein rings inside each day.", render: () => <DemoR306MagneticDock days={foodDays} /> },
    { key: "R3 #07", round: "r3", title: "Apple Wallet Stacked Day Passes", target: "Foods", cat: ["foods"], desc: "Matte-black depth-stacked day passes — tap any pass behind to spring it forward.", render: () => <DemoR307WalletStack days={foodDays} /> },
    { key: "R3 #08", round: "r3", title: "Glass Curtain Comparison Blade", target: "Weight", cat: ["weight"], desc: "Drag the vertical glass divider to reveal your 5.0× gap vs the average dieter.", render: () => <DemoR308ComparisonCurtain summary={weightSummary} /> },
    { key: "R3 #09", round: "r3", title: "Fluid Calorie Horizon Line", target: "Foods", cat: ["foods"], desc: "Razor-thin architectural line with ambient aurora glow & clickable meal nodes.", render: () => <DemoR309CalorieHorizon days={foodDays} /> },
    { key: "R3 #10", round: "r3", title: "Spring Macro Rings + Meal Toggles", target: "Foods", cat: ["foods"], desc: "Concentric rings where tapping any meal toggles it on/off live.", render: () => <DemoR310ToggleRings days={foodDays} /> },
    { key: "R3 #11", round: "r3", title: "Kinetic Typography Hero", target: "Weight", cat: ["weight"], desc: "Glide across the −37.2 kg headline for dynamic tracking & depth milestones.", render: () => <DemoR311KineticType summary={weightSummary} /> },
    { key: "R3 #12", round: "r3", title: "Precision Velocity Blade Array", target: "Weight", cat: ["weight"], desc: "35 hair-thin momentum blades with neighbor hover ripple.", render: () => <DemoR312VelocityBlades points={weightSummary.points} /> },
    { key: "R3 #13", round: "r3", title: "Interactive Cut Swap Simulator", target: "Foods", cat: ["foods"], desc: "Test cleaner swaps for a heavy evening snack and watch daily kcal morph live.", render: () => <DemoR313SwapSimulator /> },
    { key: "R3 #14", round: "r3", title: "Unified Health Snapshot + PNG", target: "Both", cat: ["weight", "foods"], desc: "One Linear-grade dark card combining −37.2 kg sparkline + 7d food stats with PNG export.", render: () => <DemoR314UnifiedSnapshot summary={weightSummary} /> },
    { key: "R3 #15", round: "r3", title: "Living Protein-Density Particle Field", target: "Foods", cat: ["foods"], desc: "Calm micro-particle stream where emerald particle ratio equals protein density.", render: () => <DemoR315ParticleStream days={foodDays} /> },
    { key: "R3 #16", round: "r3", title: "Zero-Chrome Focus Reader", target: "Foods", cat: ["foods"], desc: "Pure Paco Coursey minimalism — calm typography, hairline rules, instant day stepping.", render: () => <DemoR316FocusReader days={foodDays} /> },

    // ROUND 1 & 2 (archive)
    { key: "R1 #01", round: "r1", title: "3D Gravity-Shed Weight Plates", target: "Weight", cat: ["weight"], desc: "37 physical 1 kg plates dropping with bounce.", render: () => <Demo01GravityPlates totalDeltaKg={weightSummary.total_delta_kg} /> },
    { key: "R1 #02", round: "r1", title: "3D Topographic Descent Terrain", target: "Weight", cat: ["weight"], desc: "Wireframe canyon of your 48-week curve.", render: () => <Demo02TopoTerrain points={weightSummary.points} /> },
    { key: "R1 #03", round: "r1", title: "3D Floating Plate Builder", target: "Foods", cat: ["foods"], desc: "3D objects dropping onto a rotating plate.", render: () => <Demo03Plate3D /> },
    { key: "R1 #04", round: "r1", title: "3D Year Camera Flythrough", target: "Weight", cat: ["weight"], desc: "3D spline flythrough through −10/−20/−30/−40 gates.", render: () => <Demo04Flythrough points={weightSummary.points} /> },
    { key: "R1 #05", round: "r1", title: "3D Macro Crystal / Energy Prism", target: "Foods", cat: ["foods"], desc: "Rotating faceted crystal morphing per day.", render: () => <Demo05MacroCrystal days={foodDays} /> },
    { key: "R1 #06", round: "r1", title: "Physics Tossable Pantry Cards", target: "Foods", cat: ["foods"], desc: "Drag & drop pantry tiles into Today's Plate.", render: () => <Demo06TossableCards /> },
    { key: "R1 #07", round: "r1", title: "Teenage Engineering Vernier Scrubber", target: "Weight", cat: ["weight"], desc: "OP-1 ruler scrubber with mechanical ticks.", render: () => <Demo07VernierScrubber points={weightSummary.points} /> },
    { key: "R1 #08", round: "r1", title: "Liquid-Glass Calorie & Protein Tanks", target: "Foods", cat: ["foods"], desc: "Sloshing fluid wave tanks toward 2,000 kcal / 120g P.", render: () => <Demo08LiquidTank days={foodDays} /> },
    { key: "R1 #09", round: "r1", title: "Web Audio 'Play Your Year' Synth", target: "Weight", cat: ["weight"], desc: "5-second musical sonification of your 48 weeks.", render: () => <Demo09Sonification points={weightSummary.points} /> },
    { key: "R1 #10", round: "r1", title: "Morphing Dynamic Island Dock", target: "Both", cat: ["foods"], desc: "Spring-morphing status pill across views.", render: () => <Demo10DynamicIsland /> },
    { key: "R1 #11", round: "r1", title: "Cursor-Reactive Specular Borders", target: "Both", cat: ["weight", "foods"], desc: "Cursor-tracking 1px emerald rim glow.", render: () => <Demo11SpotlightCards /> },
    { key: "R1 #12", round: "r1", title: "Real-World Weight Equivalents", target: "Weight", cat: ["weight"], desc: "−37.2 kg as suitcases, water bottles, car tires.", render: () => <Demo12Equivalents totalDeltaKg={weightSummary.total_delta_kg} /> },
    { key: "R1 #13", round: "r1", title: "Interactive 'What-If' Pace Dial", target: "Weight", cat: ["weight"], desc: "Live pace dial bending −50 / −60 kg arrival dates.", render: () => <Demo13WhatIfDial summary={weightSummary} /> },
    { key: "R1 #14", round: "r1", title: "52-Week GitHub Momentum Heatmap", target: "Weight", cat: ["weight"], desc: "Year-long momentum heatmap.", render: () => <Demo14MomentumHeatmap points={weightSummary.points} /> },
    { key: "R1 #15", round: "r1", title: "Chapter / Era Story Markers", target: "Weight", cat: ["weight"], desc: "Documentary chapters highlighting the curve.", render: () => <Demo15EraChapters points={weightSummary.points} /> },
    { key: "R1 #16", round: "r1", title: "Mechanical Rolling Odometer", target: "Both", cat: ["weight", "foods"], desc: "Spinning split-flap numeric counters.", render: () => <Demo16Odometer /> },
    { key: "R1 #17", round: "r1", title: "Thermal Receipt + PNG Export", target: "Foods", cat: ["foods"], desc: "Dot-matrix receipt with PNG export.", render: () => <Demo17ThermalReceipt days={foodDays} /> },
    { key: "R1 #18", round: "r1", title: "24-Hour Circadian Meal Clock", target: "Foods", cat: ["foods"], desc: "Watch-face fasting arc vs eating window.", render: () => <Demo18CircadianClock /> },
    { key: "R1 #19", round: "r1", title: "Meals → Macros Sankey Ribbon", target: "Foods", cat: ["foods"], desc: "Flow from meals into protein & remaining kcal.", render: () => <Demo19SankeyFlow /> },
    { key: "R1 #20", round: "r1", title: "Dynamic 1200×630 OG Share Cards", target: "Both", cat: ["weight", "foods"], desc: "Live preview of social share cards.", render: () => <Demo20OgShareCard summary={weightSummary} days={foodDays} /> },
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
    { key: "R2 #20", round: "r2", title: "CLI Telemetry Mode", target: "Both", cat: ["weight", "foods"], desc: "htop terminal view.", render: () => <DemoR220CliTelemetry summary={weightSummary} days={foodDays} /> },
  ];

  const removedSet = new Set(removed);
  const notRemoved = allIdeas.filter((x) => !removedSet.has(x.key));

  const visible = notRemoved.filter((item) => {
    if (round === "picked") {
      if (!picks.includes(item.key)) return false;
    } else if (item.round !== round) {
      return false;
    }
    return filter === "all" || item.cat.includes(filter);
  });

  function countFor(r: Round): number {
    if (r === "picked") return notRemoved.filter((x) => picks.includes(x.key)).length;
    return notRemoved.filter((x) => x.round === r).length;
  }

  function togglePick(key: string) {
    setPicks((prev) => (prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]));
  }

  function removeForever(key: string) {
    setRemoved((prev) => (prev.includes(key) ? prev : [...prev, key]));
    setPicks((prev) => prev.filter((x) => x !== key));
  }

  async function copyPicks() {
    const names = picks
      .filter((k) => !removedSet.has(k))
      .map((k) => {
        const item = allIdeas.find((x) => x.key === k);
        return item ? `${item.key} ${item.title}` : k;
      })
      .join(", ");
    await copyTextReliably(`My mdht.me picks: ${names}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const roundMeta: Record<Round, { title: string; sub: string }> = {
    r3: { title: "Round 3 · Pure Modern Craft", sub: "16 calm, fluid, tactile evolutions of your 5 picks." },
    r4: { title: "Round 4 · Editorial & Spatial Motion", sub: "10 Linear × Apple Keynote layouts, compare views, and live planners." },
    r5: { title: "Round 5 · Light, Shaders & Micro-Physics", sub: "10 ambient fluid, lens, dot-matrix, and tactile physics prototypes." },
    r6: { title: "Round 6 · Stories, Artifacts & Utilities", sub: "10 shareable posters, story carousels, WhatsApp builders, and clean summaries." },
    r1: { title: "Round 1 · Archive", sub: "First exploration round." },
    r2: { title: "Round 2 · Archive", sub: "Hardware/retro round." },
    picked: { title: "Your Shortlist", sub: "Every component you starred across all 6 rounds." },
  };

  return (
    <div className="fl-page wide">
      <div className="fl-topbar">
        <div className="fl-crumbs">
          <Link href="/">mdht.me</Link>
          <span className="sep">/</span>
          <span className="cur">Lab ({notRemoved.length} live)</span>
        </div>

        <div className="fl-nav-group">
          <div className="fl-seg" style={{ flexWrap: "wrap" }}>
            {(
              [
                ["r3", "R3"],
                ["r4", "R4"],
                ["r5", "R5"],
                ["r6", "R6"],
                ["picked", "★ Picks"],
                ["r1", "R1"],
                ["r2", "R2"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`fl-seg-btn ${round === id ? "active" : ""}`}
                style={{ padding: "0 10px" }}
                onClick={() => {
                  setRound(id);
                  setFilter("all");
                }}
              >
                {label} <span style={{ opacity: 0.6, fontSize: "0.7rem" }}>{countFor(id)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <header className="fl-head">
        <div className="fl-title-row">
          <div>
            <h1 className="fl-title">{roundMeta[round].title}</h1>
            <p className="fl-sub">
              {roundMeta[round].sub} Hit <strong>☆ Pick</strong> to star or <strong>✕</strong> to permanently remove any component forever.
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

      {visible.length === 0 ? (
        <div className="fl-empty">
          <h2>Nothing left in this tab</h2>
          <p>Switch rounds above or restore removed components below.</p>
        </div>
      ) : (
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
                  <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                    <button
                      type="button"
                      className={`fl-btn ${picked ? "active" : ""}`}
                      style={{ height: 28, fontSize: "0.74rem" }}
                      onClick={() => togglePick(idea.key)}
                    >
                      {picked ? "★ Picked" : "☆ Pick"}
                    </button>
                    <button
                      type="button"
                      className="lab-remove-btn"
                      onClick={() => removeForever(idea.key)}
                      title="Remove component forever"
                      aria-label={`Remove ${idea.title} forever`}
                    >
                      ✕
                    </button>
                  </div>
                </div>
                {idea.render()}
              </article>
            );
          })}
        </section>
      )}

      {removed.length > 0 && (
        <div style={{ marginTop: 28, textAlign: "center", fontSize: "0.76rem", color: "var(--muted)" }}>
          {removed.length} component{removed.length === 1 ? "" : "s"} permanently hidden ·{" "}
          <button
            type="button"
            className="fl-btn subtle"
            style={{ height: 24, fontSize: "0.74rem", display: "inline-flex" }}
            onClick={() => setRemoved([])}
          >
            Restore all
          </button>
        </div>
      )}

      {picks.filter((k) => !removedSet.has(k)).length > 0 && (
        <div className="fl-plate-dock">
          <div className="fl-plate-nums">
            <strong style={{ color: "var(--fl-good)" }}>
              {picks.filter((k) => !removedSet.has(k)).length} picked:
            </strong>
            <span>{picks.filter((k) => !removedSet.has(k)).join(" · ")}</span>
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
