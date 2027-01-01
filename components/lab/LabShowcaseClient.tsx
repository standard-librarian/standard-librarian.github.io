"use client";

import { useState } from "react";
import Link from "next/link";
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

type Category = "all" | "3d" | "tactile" | "weight" | "foods";

interface IdeaSpec {
  id: number;
  title: string;
  target: "Weight" | "Foods" | "Both";
  cat: ("3d" | "tactile" | "weight" | "foods")[];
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
  const [filter, setFilter] = useState<Category>("all");
  const [picks, setPicks] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);

  const ideas: IdeaSpec[] = [
    {
      id: 1,
      title: "3D Gravity-Shed Weight Plates",
      target: "Weight",
      cat: ["3d", "weight"],
      desc: "37 real 1 kg matte-black Olympic plates dropping with gravity & bounce.",
      render: () => <Demo01GravityPlates totalDeltaKg={weightSummary.total_delta_kg} />,
    },
    {
      id: 2,
      title: "3D Topographic Descent Terrain",
      target: "Weight",
      cat: ["3d", "weight"],
      desc: "Your 48-week progress curve rendered as an orbitable wireframe canyon.",
      render: () => <Demo02TopoTerrain points={weightSummary.points} />,
    },
    {
      id: 3,
      title: "3D Floating Plate Builder",
      target: "Foods",
      cat: ["3d", "foods"],
      desc: "Tap pantry staples to drop 3D objects onto a rotating ceramic plate with macro ring.",
      render: () => <Demo03Plate3D />,
    },
    {
      id: 4,
      title: "3D Year Camera Flythrough",
      target: "Weight",
      cat: ["3d", "weight"],
      desc: "Scrub a 3D camera down your spline through −10 / −20 / −30 / −40 kg gates.",
      render: () => <Demo04Flythrough points={weightSummary.points} />,
    },
    {
      id: 5,
      title: "3D Macro Crystal / Energy Prism",
      target: "Foods",
      cat: ["3d", "foods"],
      desc: "Rotating faceted crystal that morphs height & emerald glow per day's kcal & protein.",
      render: () => <Demo05MacroCrystal days={foodDays} />,
    },
    {
      id: 6,
      title: "Physics Tossable Pantry Cards",
      target: "Foods",
      cat: ["3d", "tactile", "foods"],
      desc: "Drag & drop pantry tiles with spring tilt into Today's Plate to auto-total macros.",
      render: () => <Demo06TossableCards />,
    },
    {
      id: 7,
      title: "Teenage Engineering Vernier Scrubber",
      target: "Weight",
      cat: ["tactile", "weight"],
      desc: "OP-1 style ruler scrubber across all 35 check-ins with Web Audio mechanical ticks.",
      render: () => <Demo07VernierScrubber points={weightSummary.points} />,
    },
    {
      id: 8,
      title: "Liquid-Glass Calorie & Protein Tanks",
      target: "Foods",
      cat: ["tactile", "foods"],
      desc: "Live fluid wave tanks that slosh with cursor motion as they fill toward 2,000 kcal / 120g P.",
      render: () => <Demo08LiquidTank days={foodDays} />,
    },
    {
      id: 9,
      title: "Web Audio 'Play Your Year' Synth",
      target: "Weight",
      cat: ["tactile", "weight"],
      desc: "Sonifies 48 weeks in 5 seconds — pitch climbs with momentum + harmonic chime on −10 kg milestones.",
      render: () => <Demo09Sonification points={weightSummary.points} />,
    },
    {
      id: 10,
      title: "Morphing Dynamic Island Dock",
      target: "Both",
      cat: ["tactile", "foods"],
      desc: "Spring-morphing status pill switching smoothly between Summary, Day Focus, Plate, and Copied.",
      render: () => <Demo10DynamicIsland />,
    },
    {
      id: 11,
      title: "Cursor-Reactive Specular Borders",
      target: "Both",
      cat: ["tactile", "weight", "foods"],
      desc: "Anodized #000 cards whose 1px emerald rim and surface glow track cursor coordinates.",
      render: () => <Demo11SpotlightCards />,
    },
    {
      id: 12,
      title: "Real-World Weight Equivalents",
      target: "Weight",
      cat: ["weight"],
      desc: "Translates −37.2 kg shed into suitcases, 2L water bottles, car tires, or bowling balls.",
      render: () => <Demo12Equivalents totalDeltaKg={weightSummary.total_delta_kg} />,
    },
    {
      id: 13,
      title: "Interactive 'What-If' Pace Dial",
      target: "Weight",
      cat: ["weight"],
      desc: "Drag weekly pace (−0.4 ↔ −1.5 kg/wk) to bend the curve & live −50 / −60 kg arrival dates.",
      render: () => <Demo13WhatIfDial summary={weightSummary} />,
    },
    {
      id: 14,
      title: "52-Week GitHub Momentum Heatmap",
      target: "Weight",
      cat: ["weight"],
      desc: "Full-year contribution grid where every week glows emerald on drops or amber on rebounds.",
      render: () => <Demo14MomentumHeatmap points={weightSummary.points} />,
    },
    {
      id: 15,
      title: "Chapter / Era Story Markers",
      target: "Weight",
      cat: ["weight"],
      desc: "Documentary timeline chapters (Launch Sprint, Peak Low, Dec Comeback) highlighting the curve.",
      render: () => <Demo15EraChapters points={weightSummary.points} />,
    },
    {
      id: 16,
      title: "Mechanical Rolling Odometer",
      target: "Both",
      cat: ["tactile", "weight", "foods"],
      desc: "Smoothly spinning split-flap / odometer counters whenever stats or ranges switch.",
      render: () => <Demo16Odometer />,
    },
    {
      id: 17,
      title: "Thermal Receipt + PNG Export",
      target: "Foods",
      cat: ["foods"],
      desc: "Dot-matrix nutrition receipt with barcode & working 1-click PNG export for WhatsApp/Stories.",
      render: () => <Demo17ThermalReceipt days={foodDays} />,
    },
    {
      id: 18,
      title: "24-Hour Circadian Meal Clock",
      target: "Foods",
      cat: ["foods"],
      desc: "Dark watch-face ring comparing fasting arc vs 12:30–20:00 eating window with clickable meal dots.",
      render: () => <Demo18CircadianClock />,
    },
    {
      id: 19,
      title: "Meals → Macros Sankey Ribbon",
      target: "Foods",
      cat: ["foods"],
      desc: "Minimal SVG flow showing which meals actually carry your daily protein & calories.",
      render: () => <Demo19SankeyFlow />,
    },
    {
      id: 20,
      title: "Dynamic 1200×630 OG Share Cards",
      target: "Both",
      cat: ["weight", "foods"],
      desc: "Live preview of auto-generated WhatsApp/X/iMessage preview cards for /weight & /foods/latest.",
      render: () => <Demo20OgShareCard summary={weightSummary} days={foodDays} />,
    },
  ];

  const visible = ideas.filter((item) => filter === "all" || item.cat.includes(filter));

  function togglePick(id: number) {
    setPicks((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].sort((a, b) => a - b)
    );
  }

  async function copyPicks() {
    const names = picks
      .map((id) => {
        const item = ideas.find((x) => x.id === id);
        return item ? `#${item.id} ${item.title}` : `#${id}`;
      })
      .join(", ");
    const text = `My mdht.me picks: ${names}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // fallback ignore
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="fl-page wide">
      <div className="fl-topbar">
        <div className="fl-crumbs">
          <Link href="/">mdht.me</Link>
          <span className="sep">/</span>
          <span className="cur">Creative Lab (20 Live Prototypes)</span>
        </div>

        <div className="fl-nav-group">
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
            <h1 className="fl-title">20 Creative Prototypes</h1>
            <p className="fl-sub">
              Every single idea below is live and wired to your real progress-only weight &amp; food data.
              Play with them, click <strong>★ Pick</strong> on your favorites, then copy your shortlist.
            </p>
          </div>

          <div className="fl-seg">
            {(
              [
                ["all", "All 20"],
                ["3d", "3D"],
                ["tactile", "Tactile"],
                ["weight", "Weight"],
                ["foods", "Foods"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`fl-seg-btn ${filter === k ? "active" : ""}`}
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
          const picked = picks.includes(idea.id);
          return (
            <article key={idea.id} className={`lab-card ${picked ? "picked" : ""}`}>
              <div className="lab-card-head">
                <div>
                  <div className="lab-card-num">
                    #{String(idea.id).padStart(2, "0")} · {idea.target}
                  </div>
                  <h2 className="lab-card-title">{idea.title}</h2>
                  <p className="lab-card-desc">{idea.desc}</p>
                </div>
                <button
                  type="button"
                  className={`fl-btn ${picked ? "active" : ""}`}
                  style={{ height: 28, fontSize: "0.74rem", flexShrink: 0 }}
                  onClick={() => togglePick(idea.id)}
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
            <strong style={{ color: "var(--fl-good)" }}>
              {picks.length} picked:
            </strong>
            <span>{picks.map((id) => `#${id}`).join(" · ")}</span>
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
