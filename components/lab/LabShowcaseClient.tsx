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

type Round = "r2" | "r1";
type Category = "all" | "hardware" | "material" | "audio" | "print" | "tufte" | "weight" | "foods";

interface IdeaSpec {
  key: string; // e.g. "R2 #01" or "R1 #07"
  round: Round;
  num: number;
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
  const [round, setRound] = useState<Round>("r2");
  const [filter, setFilter] = useState<Category>("all");
  const [picks, setPicks] = useState<string[]>([
    "R1 #07",
    "R1 #08",
    "R1 #09",
    "R1 #17",
    "R1 #19",
  ]);
  const [copied, setCopied] = useState(false);

  const round2Ideas: IdeaSpec[] = [
    {
      key: "R2 #01",
      round: "r2",
      num: 1,
      title: "Tektronix Phosphor Oscilloscope",
      target: "Weight",
      cat: ["hardware", "weight"],
      desc: "CRT vector beam of weekly velocity dΔ/dt with rotary GAIN & TIME/DIV knobs.",
      render: () => <DemoR201Oscilloscope points={weightSummary.points} />,
    },
    {
      key: "R2 #02",
      round: "r2",
      num: 2,
      title: "Solari Split-Flap Departure Board",
      target: "Foods",
      cat: ["hardware", "foods"],
      desc: "Electromechanical airport board flipping every tile with subtle plastic clacks.",
      render: () => <DemoR202SplitFlap days={foodDays} />,
    },
    {
      key: "R2 #03",
      round: "r2",
      num: 3,
      title: "Braun / Swiss Mechanical Chronograph",
      target: "Foods",
      cat: ["hardware", "foods"],
      desc: "Coaxial watch dial with Calorie Fuel & Protein Torque subdials + mechanical date window.",
      render: () => <DemoR203Chronograph days={foodDays} />,
    },
    {
      key: "R2 #04",
      round: "r2",
      num: 4,
      title: "Nagra Analog VU Momentum Meters",
      target: "Weight",
      cat: ["hardware", "weight"],
      desc: "Twin backlit needle meters for Weekly Velocity and Consistency SNR with damped swing.",
      render: () => <DemoR204VuMeters points={weightSummary.points} />,
    },
    {
      key: "R2 #05",
      round: "r2",
      num: 5,
      title: "Graduated Chemistry Burette & Pipette",
      target: "Foods",
      cat: ["material", "foods"],
      desc: "Drip meals into a borosilicate tube — meniscus & color shift by protein-to-calorie purity.",
      render: () => <DemoR205Burette />,
    },
    {
      key: "R2 #06",
      round: "r2",
      num: 6,
      title: "Stratified Calorie Hourglass",
      target: "Foods",
      cat: ["material", "foods"],
      desc: "Remaining budget in top bulb pours into colored geological meal strata below.",
      render: () => <DemoR206Hourglass />,
    },
    {
      key: "R2 #07",
      round: "r2",
      num: 7,
      title: "Apothecary Balance Scale",
      target: "Foods",
      cat: ["material", "foods"],
      desc: "Graphite pendulum beam weighing each day against the 2,000 kcal counterweight.",
      render: () => <DemoR207BalanceScale days={foodDays} />,
    },
    {
      key: "R2 #08",
      round: "r2",
      num: 8,
      title: "Infrared Thermal-Signature Week Strip",
      target: "Foods",
      cat: ["material", "foods"],
      desc: "FLIR false-color strip exposing lean high-protein days (emerald) vs dense days (amber).",
      render: () => <DemoR208ThermalStrip days={foodDays} />,
    },
    {
      key: "R2 #09",
      round: "r2",
      num: 9,
      title: "TR-808 / Pocket Operator Step Sequencer",
      target: "Foods",
      cat: ["audio", "foods"],
      desc: "Live 7-day × 4-track beat grid — hear the regularity & protein rhythm of your week.",
      render: () => <DemoR209StepSequencer />,
    },
    {
      key: "R2 #10",
      round: "r2",
      num: 10,
      title: "Spinning 33 RPM Vinyl Year Disc",
      target: "Weight",
      cat: ["audio", "weight"],
      desc: "48 weeks etched as a tightening emerald vinyl groove with movable tonearm.",
      render: () => <DemoR210VinylDisc points={weightSummary.points} />,
    },
    {
      key: "R2 #11",
      round: "r2",
      num: 11,
      title: "Braun / Walkman Cassette Tape Deck",
      target: "Weight",
      cat: ["audio", "hardware", "weight"],
      desc: "Spinning dual-spool voice-log deck with << REW and FF >> across your 48 weeks.",
      render: () => <DemoR211CassetteDeck points={weightSummary.points} />,
    },
    {
      key: "R2 #12",
      round: "r2",
      num: 12,
      title: "Tear-Off Perforated Boarding Pass",
      target: "Foods",
      cat: ["print", "foods"],
      desc: "Shinkansen-style 7-day pass — click the perforated right stub to physically tear & copy link.",
      render: () => <DemoR212BoardingPass />,
    },
    {
      key: "R2 #13",
      round: "r2",
      num: 13,
      title: "Weekly 'Nutrition Facts' Label + PNG",
      target: "Foods",
      cat: ["print", "foods"],
      desc: "Iconic black-and-white FDA label for your entire week with real 1-click PNG export.",
      render: () => <DemoR213NutritionFacts days={foodDays} />,
    },
    {
      key: "R2 #14",
      round: "r2",
      num: 14,
      title: "IBM 80-Column Progress Punch Card",
      target: "Weight",
      cat: ["print", "weight"],
      desc: "35 relative check-ins punched as real rectangular holes letting #000 shine through.",
      render: () => <DemoR214PunchCard summary={weightSummary} />,
    },
    {
      key: "R2 #15",
      round: "r2",
      num: 15,
      title: "35mm Darkroom Contact Sheet + Loupe",
      target: "Foods",
      cat: ["print", "foods"],
      desc: "Film contact sheet with grease-pencil elite picks & a cursor-tracking optical magnifier loupe.",
      render: () => <DemoR215ContactSheet />,
    },
    {
      key: "R2 #16",
      round: "r2",
      num: 16,
      title: "Braided Protein-Density River",
      target: "Foods",
      cat: ["tufte", "foods"],
      desc: "Continuous Tufte streamgraph: graphite outer calorie river with glowing emerald protein core.",
      render: () => <DemoR216ProteinRiver days={foodDays} />,
    },
    {
      key: "R2 #17",
      round: "r2",
      num: 17,
      title: "Control-Theory Phase-Space Portrait",
      target: "Weight",
      cat: ["tufte", "weight"],
      desc: "Dynamical systems plot of Cumulative Δ kg vs Weekly Velocity dΔ/dt (100% shift-invariant).",
      render: () => <DemoR217PhaseSpace points={weightSummary.points} />,
    },
    {
      key: "R2 #18",
      round: "r2",
      num: 18,
      title: "Pareto Efficiency Frontier Scatter",
      target: "Foods",
      cat: ["tufte", "foods"],
      desc: "Calories vs Protein scatter with the diagonal ≥10g P / 100 kcal Elite Cut Frontier.",
      render: () => <DemoR218ParetoFrontier days={foodDays} />,
    },
    {
      key: "R2 #19",
      round: "r2",
      num: 19,
      title: "Tufte Small-Multiples Meal-Slot Matrix",
      target: "Foods",
      cat: ["tufte", "foods"],
      desc: "4 aligned hairline sparklines (Morning, Breakfast, Lunch, Evening) exposing variance instantly.",
      render: () => <DemoR219SmallMultiples />,
    },
    {
      key: "R2 #20",
      round: "r2",
      num: 20,
      title: "Live htop / Braille Terminal Telemetry",
      target: "Both",
      cat: ["tufte", "weight", "foods"],
      desc: "Native CLI mode matching your homepage terminal with Unicode sparklines & curl snippet.",
      render: () => <DemoR220CliTelemetry summary={weightSummary} days={foodDays} />,
    },
  ];

  const round1Ideas: IdeaSpec[] = [
    { key: "R1 #01", round: "r1", num: 1, title: "3D Gravity-Shed Weight Plates", target: "Weight", cat: ["weight"], desc: "37 physical 1 kg plates dropping with bounce.", render: () => <Demo01GravityPlates totalDeltaKg={weightSummary.total_delta_kg} /> },
    { key: "R1 #02", round: "r1", num: 2, title: "3D Topographic Descent Terrain", target: "Weight", cat: ["weight"], desc: "Wireframe canyon of your 48-week curve.", render: () => <Demo02TopoTerrain points={weightSummary.points} /> },
    { key: "R1 #03", round: "r1", num: 3, title: "3D Floating Plate Builder", target: "Foods", cat: ["foods"], desc: "3D objects dropping onto a rotating plate.", render: () => <Demo03Plate3D /> },
    { key: "R1 #04", round: "r1", num: 4, title: "3D Year Camera Flythrough", target: "Weight", cat: ["weight"], desc: "3D spline flythrough through −10/−20/−30/−40 gates.", render: () => <Demo04Flythrough points={weightSummary.points} /> },
    { key: "R1 #05", round: "r1", num: 5, title: "3D Macro Crystal / Energy Prism", target: "Foods", cat: ["foods"], desc: "Rotating faceted crystal morphing per day.", render: () => <Demo05MacroCrystal days={foodDays} /> },
    { key: "R1 #06", round: "r1", num: 6, title: "Physics Tossable Pantry Cards", target: "Foods", cat: ["foods"], desc: "Drag & drop pantry tiles into Today's Plate.", render: () => <Demo06TossableCards /> },
    { key: "R1 #07", round: "r1", num: 7, title: "Teenage Engineering Vernier Scrubber", target: "Weight", cat: ["hardware", "weight"], desc: "OP-1 ruler scrubber with mechanical ticks.", render: () => <Demo07VernierScrubber points={weightSummary.points} /> },
    { key: "R1 #08", round: "r1", num: 8, title: "Liquid-Glass Calorie & Protein Tanks", target: "Foods", cat: ["material", "foods"], desc: "Sloshing fluid wave tanks toward 2,000 kcal / 120g P.", render: () => <Demo08LiquidTank days={foodDays} /> },
    { key: "R1 #09", round: "r1", num: 9, title: "Web Audio 'Play Your Year' Synth", target: "Weight", cat: ["audio", "weight"], desc: "5-second musical sonification of your 48 weeks.", render: () => <Demo09Sonification points={weightSummary.points} /> },
    { key: "R1 #10", round: "r1", num: 10, title: "Morphing Dynamic Island Dock", target: "Both", cat: ["foods"], desc: "Spring-morphing status pill across views.", render: () => <Demo10DynamicIsland /> },
    { key: "R1 #11", round: "r1", num: 11, title: "Cursor-Reactive Specular Borders", target: "Both", cat: ["weight", "foods"], desc: "Cursor-tracking 1px emerald rim glow.", render: () => <Demo11SpotlightCards /> },
    { key: "R1 #12", round: "r1", num: 12, title: "Real-World Weight Equivalents", target: "Weight", cat: ["weight"], desc: "−37.2 kg as suitcases, water bottles, car tires.", render: () => <Demo12Equivalents totalDeltaKg={weightSummary.total_delta_kg} /> },
    { key: "R1 #13", round: "r1", num: 13, title: "Interactive 'What-If' Pace Dial", target: "Weight", cat: ["weight"], desc: "Live pace dial bending −50 / −60 kg arrival dates.", render: () => <Demo13WhatIfDial summary={weightSummary} /> },
    { key: "R1 #14", round: "r1", num: 14, title: "52-Week GitHub Momentum Heatmap", target: "Weight", cat: ["weight"], desc: "Year-long momentum heatmap.", render: () => <Demo14MomentumHeatmap points={weightSummary.points} /> },
    { key: "R1 #15", round: "r1", num: 15, title: "Chapter / Era Story Markers", target: "Weight", cat: ["weight"], desc: "Documentary chapters highlighting the curve.", render: () => <Demo15EraChapters points={weightSummary.points} /> },
    { key: "R1 #16", round: "r1", num: 16, title: "Mechanical Rolling Odometer", target: "Both", cat: ["hardware", "weight", "foods"], desc: "Spinning split-flap numeric counters.", render: () => <Demo16Odometer /> },
    { key: "R1 #17", round: "r1", num: 17, title: "Thermal Receipt + PNG Export", target: "Foods", cat: ["print", "foods"], desc: "Dot-matrix receipt with PNG export.", render: () => <Demo17ThermalReceipt days={foodDays} /> },
    { key: "R1 #18", round: "r1", num: 18, title: "24-Hour Circadian Meal Clock", target: "Foods", cat: ["foods"], desc: "Watch-face fasting arc vs eating window.", render: () => <Demo18CircadianClock /> },
    { key: "R1 #19", round: "r1", num: 19, title: "Meals → Macros Sankey Ribbon", target: "Foods", cat: ["tufte", "foods"], desc: "Flow from meals into protein & remaining kcal.", render: () => <Demo19SankeyFlow /> },
    { key: "R1 #20", round: "r1", num: 20, title: "Dynamic 1200×630 OG Share Cards", target: "Both", cat: ["weight", "foods"], desc: "Live preview of social share cards.", render: () => <Demo20OgShareCard summary={weightSummary} days={foodDays} /> },
  ];

  const allIdeas = [...round2Ideas, ...round1Ideas];
  const activePool = round === "r2" ? round2Ideas : round1Ideas;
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
    const text = `My mdht.me picks: ${names}`;
    await copyTextReliably(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="fl-page wide">
      <div className="fl-topbar">
        <div className="fl-crumbs">
          <Link href="/">mdht.me</Link>
          <span className="sep">/</span>
          <span className="cur">Creative Lab · 40 Live Prototypes</span>
        </div>

        <div className="fl-nav-group">
          <div className="fl-seg">
            <button
              type="button"
              className={`fl-seg-btn ${round === "r2" ? "active" : ""}`}
              onClick={() => {
                setRound("r2");
                setFilter("all");
              }}
            >
              Round 2 (20 New)
            </button>
            <button
              type="button"
              className={`fl-seg-btn ${round === "r1" ? "active" : ""}`}
              onClick={() => {
                setRound("r1");
                setFilter("all");
              }}
            >
              Round 1 (20)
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
              {round === "r2" ? "Round 2 · Hardware, Print & Tufte" : "Round 1 · 3D & Tactile"}
            </h1>
            <p className="fl-sub">
              {round === "r2"
                ? "20 deeper prototypes evolved from your 5 picks — Teenage Engineering instruments, lab glassware, analog print ephemera, audio machines, and Tufte diagrams."
                : "Your original 20 prototypes (your 5 picks are pre-starred)."}
            </p>
          </div>

          <div className="fl-filter-row" style={{ marginBottom: 0 }}>
            {(
              round === "r2"
                ? ([
                    ["all", "All 20"],
                    ["hardware", "Hardware"],
                    ["material", "Lab / Physics"],
                    ["audio", "Audio"],
                    ["print", "Print"],
                    ["tufte", "Tufte / CLI"],
                  ] as const)
                : ([
                    ["all", "All 20"],
                    ["weight", "Weight"],
                    ["foods", "Foods"],
                  ] as const)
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
