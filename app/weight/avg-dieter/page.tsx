import type { Metadata } from "next";
import Link from "next/link";
import {
  avgDieterDeltaAtWeek,
  buildPublicWeightProgress,
  loadMergedWeights,
  type WeightProgressPoint,
} from "@/lib/weights";
import "@/components/food-log.css";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "The Average Dieter Benchmark · Weight Progress",
  description:
    "Clinical trial benchmarks, mathematical curve, week-by-week comparison, and honest caveats behind the vs Avg Dieter ratio.",
};

const CLINICAL_TRIALS = [
  {
    name: "Self-Guided Commercial Diets",
    citation: "Dansinger et al., JAMA (2005) — Atkins, Zone, WW, Ornish",
    peak6m: "−3.5 to −5.0 kg",
    at12m: "−2.1 to −3.3 kg",
    at12mVal: -2.8,
    note: "Intention-to-treat across all enrollees (~40–50% drop out by month 12).",
  },
  {
    name: "80-Trial Weight-Loss Meta-Analysis",
    citation: "Franz et al., J. Am. Diet. Assoc. (2007), n = 26,455",
    peak6m: "−5.0 to −8.5 kg",
    at12m: "−4.5 to −6.5 kg",
    at12mVal: -5.5,
    note: "Diet-only & diet+exercise clinical interventions; peaks at 6 mo then drifts up.",
  },
  {
    name: "Diabetes Prevention Program (DPP)",
    citation: "Knowler et al., NEJM (2002) — Intensive Lifestyle Arm",
    peak6m: "−7.0 kg",
    at12m: "−6.7 kg",
    at12mVal: -6.7,
    note: "16 one-on-one coaching sessions + ongoing monthly support; gold-standard benchmark.",
  },
  {
    name: "Look AHEAD Intensive Lifestyle",
    citation: "Look AHEAD Research Group, Diabetes Care (2007), n = 5,145",
    peak6m: "−8.8 kg",
    at12m: "−8.6 kg",
    at12mVal: -8.6,
    note: "High-intensity clinical program with structured meal replacements & coaches.",
  },
];

function fmtDelta(v: number): string {
  if (Math.abs(v) < 0.05) return "0.0 kg";
  return `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(1)} kg`;
}

function nearestPointAtWeek(points: WeightProgressPoint[], targetWk: number): WeightProgressPoint | null {
  if (points.length === 0) return null;
  let best = points[0];
  let bestDist = Math.abs(points[0].wk - targetWk);
  for (const p of points) {
    const d = Math.abs(p.wk - targetWk);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

export default async function AvgDieterPage() {
  const entries = await loadMergedWeights();
  const summary = buildPublicWeightProgress(entries);
  const { points, total_weeks: totalWeeks } = summary;

  // Compute benchmark peak across 0..totalWeeks
  let avgPeak = 0;
  let avgPeakWk = 0;
  for (let w = 0; w <= Math.max(48, totalWeeks); w += 0.5) {
    const v = avgDieterDeltaAtWeek(w);
    if (v < avgPeak) {
      avgPeak = v;
      avgPeakWk = w;
    }
  }

  const checkpoints = [4, 8, 12, 20, 24, 36, Math.round(totalWeeks)]
    .filter((w, i, arr) => w <= Math.ceil(totalWeeks) && arr.indexOf(w) === i)
    .map((wk) => {
      const actual = nearestPointAtWeek(points, wk);
      const bench = Math.round(avgDieterDeltaAtWeek(wk) * 10) / 10;
      const actualDelta = actual?.delta_kg ?? 0;
      const spread = Math.round((actualDelta - bench) * 10) / 10;
      const ratio = bench < 0 ? Math.round(Math.abs(actualDelta / bench) * 10) / 10 : null;
      return { wk, actualWk: actual?.wk ?? wk, actualDelta, bench, spread, ratio };
    });

  // Comparison SVG geometry (Week 0 -> max(48, totalWeeks))
  const W = 900;
  const H = 260;
  const padL = 20;
  const padR = 56;
  const padT = 22;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxWk = Math.max(48, totalWeeks);
  const minY = Math.floor((Math.min(summary.peak_delta_kg, -42) - 4) / 10) * 10;
  const maxY = 2;

  const xOf = (wk: number) => padL + (wk / Math.max(1, maxWk)) * plotW;
  const yOf = (delta: number) => padT + ((maxY - delta) / Math.max(1, maxY - minY)) * plotH;

  const actualPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.wk).toFixed(1)},${yOf(p.delta_kg).toFixed(1)}`)
    .join(" ");

  const avgSamples: { wk: number; v: number }[] = [];
  for (let w = 0; w <= maxWk; w += 1) {
    avgSamples.push({ wk: w, v: avgDieterDeltaAtWeek(w) });
  }
  const avgPath = avgSamples
    .map((s, i) => `${i === 0 ? "M" : "L"}${xOf(s.wk).toFixed(1)},${yOf(s.v).toFixed(1)}`)
    .join(" ");

  // Shaded divergence ribbon between Avg Dieter and This Log
  const spreadArea =
    points.length > 1
      ? [
          ...points.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.wk).toFixed(1)},${yOf(p.delta_kg).toFixed(1)}`),
          ...[...points]
            .reverse()
            .map((p) => `L${xOf(p.wk).toFixed(1)},${yOf(avgDieterDeltaAtWeek(p.wk)).toFixed(1)}`),
          "Z",
        ].join(" ")
      : "";

  const yRails: number[] = [];
  for (let v = 0; v >= minY; v -= 10) yRails.push(v);
  const xTicks = [0, 8, 16, 24, 32, 40, 48].filter((w) => w <= maxWk);

  const spreadEnd = Math.round((summary.total_delta_kg - summary.avg_dieter_end_delta_kg) * 10) / 10;

  return (
    <div className="fl-page">
      <div className="fl-topbar">
        <div className="fl-crumbs">
          <Link href="/">mdht.me</Link>
          <span className="sep">/</span>
          <Link href="/weight">Weight</Link>
          <span className="sep">/</span>
          <span className="cur">Avg Dieter</span>
        </div>

        <div className="fl-nav-group">
          <Link className="fl-btn active" href="/weight">
            ← Back to Weight
          </Link>
          <Link className="fl-btn" href="/foods/latest">
            Latest 7d Food
          </Link>
        </div>
      </div>

      <header className="fl-head">
        <div className="fl-title-row">
          <h1 className="fl-title">The Average Dieter Benchmark</h1>
          <span className="fl-tag blue">{summary.vs_avg_ratio.toFixed(1)}× at Wk {totalWeeks}</span>
        </div>
        <p className="fl-sub">
          Where the <strong>{fmtDelta(summary.avg_dieter_end_delta_kg)}</strong> curve comes from, how it compares to peer-reviewed weight-loss trials, and the honest caveats behind comparing raw kilograms.
        </p>
      </header>

      {/* 3-stat comparison */}
      <section className="fl-stat-strip">
        <div className="fl-stat-cell">
          <span className="fl-stat-label">This Log (Wk {totalWeeks})</span>
          <span className="fl-stat-val" style={{ color: "var(--fl-good)" }}>
            {fmtDelta(summary.total_delta_kg)}
          </span>
          <span className="fl-stat-sub">Peak {fmtDelta(summary.peak_delta_kg)} · relative Δ only</span>
        </div>

        <div className="fl-stat-cell">
          <span className="fl-stat-label">Avg Clinical Dieter</span>
          <span className="fl-stat-val">{fmtDelta(summary.avg_dieter_end_delta_kg)}</span>
          <span className="fl-stat-sub">
            Peaks {fmtDelta(avgPeak)} at Wk {Math.round(avgPeakWk)}, then regains
          </span>
        </div>

        <div className="fl-stat-cell">
          <span className="fl-stat-label">Divergence</span>
          <span className="fl-stat-val" style={{ color: "var(--fl-blue)" }}>
            {summary.vs_avg_ratio.toFixed(1)}×
          </span>
          <span className="fl-stat-sub">{fmtDelta(spreadEnd)} ahead of clinical average</span>
        </div>
      </section>

      {/* Visual Comparison: This Log vs Avg Dieter Model & 12-mo Clinical Trial Anchors */}
      <section className="wt-diagram" aria-label="Comparison curve between this log and the average dieter">
        <div className="wt-head">
          <span className="wt-eyebrow">Week 0 → {Math.round(maxWk)} · Divergence Curve (Δ kg)</span>
          <span className="wt-telemetry">
            White = This Log · Dashed = Avg Dieter Model · Dots = 12-mo Clinical Trials
          </span>
        </div>

        <div className="wt-screen">
          <svg
            className="wt-svg"
            style={{ cursor: "default" }}
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label="Weight loss comparison between this log and average clinical dieter"
          >
            {yRails.map((v) => {
              const y = yOf(v);
              return (
                <g key={v}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={W - padR}
                    y2={y}
                    stroke={v === 0 ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.06)"}
                    strokeDasharray={v === 0 ? undefined : "2 5"}
                  />
                  <text
                    x={W - padR + 10}
                    y={y + 3.5}
                    fill="#666666"
                    fontSize="10.5"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  >
                    {v === 0 ? "0" : `−${Math.abs(v)}`}
                  </text>
                </g>
              );
            })}

            {xTicks.map((w) => (
              <text
                key={w}
                x={xOf(w)}
                y={H - 8}
                textAnchor="middle"
                fill="#595959"
                fontSize="10.5"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                Wk {w}
              </text>
            ))}

            {/* Shaded divergence gap */}
            {spreadArea && <path d={spreadArea} fill="rgba(74, 222, 128, 0.08)" />}

            {/* Avg dieter model curve */}
            <path
              d={avgPath}
              fill="none"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="1.6"
              strokeDasharray="4 4"
            />

            {/* Peak regain inflection marker on avg dieter curve */}
            <circle cx={xOf(avgPeakWk)} cy={yOf(avgPeak)} r="3" fill="#a3a3a3" />
            <text
              x={xOf(avgPeakWk)}
              y={yOf(avgPeak) + 15}
              textAnchor="middle"
              fill="#a3a3a3"
              fontSize="9.8"
              fontFamily="var(--font-sans), sans-serif"
            >
              Avg peak ({fmtDelta(avgPeak)} · Wk {Math.round(avgPeakWk)})
            </text>

            {/* 12-month clinical trial anchor dots on right edge */}
            {CLINICAL_TRIALS.map((t) => (
              <circle
                key={t.name}
                cx={xOf(Math.min(maxWk, 48))}
                cy={yOf(t.at12mVal)}
                r="2.8"
                fill="#60a5fa"
                opacity="0.8"
              />
            ))}

            {/* This log curve */}
            {actualPath && (
              <path
                d={actualPath}
                fill="none"
                stroke="#f5f5f5"
                strokeWidth="2.3"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}

            {/* End labels */}
            {points.length > 0 && (
              <>
                <circle
                  cx={xOf(points[points.length - 1].wk)}
                  cy={yOf(points[points.length - 1].delta_kg)}
                  r="4"
                  fill="#4ade80"
                  stroke="#050505"
                  strokeWidth="1.5"
                />
                <text
                  x={xOf(points[points.length - 1].wk) - 8}
                  y={yOf(points[points.length - 1].delta_kg) - 10}
                  textAnchor="end"
                  fill="#4ade80"
                  fontSize="10.5"
                  fontWeight="600"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  This log ({fmtDelta(summary.total_delta_kg)})
                </text>
              </>
            )}
          </svg>
        </div>
      </section>

      {/* Week-by-Week Checkpoint Comparison */}
      <section className="ad-section">
        <div className="fl-section-head">
          <h2 className="fl-section-title">Stage-by-Stage Comparison</h2>
        </div>
        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>
                <th>Stage</th>
                <th>This Log</th>
                <th>Avg Dieter</th>
                <th>Spread</th>
                <th>Multiple</th>
              </tr>
            </thead>
            <tbody>
              {checkpoints.map((row) => (
                <tr key={row.wk}>
                  <td>Week {row.wk}</td>
                  <td className="good">{fmtDelta(row.actualDelta)}</td>
                  <td className="muted">{fmtDelta(row.bench)}</td>
                  <td className="good">{fmtDelta(row.spread)}</td>
                  <td>{row.ratio ? `${row.ratio.toFixed(1)}×` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Peer-Reviewed Clinical Trials */}
      <section className="ad-section">
        <div className="fl-section-head">
          <h2 className="fl-section-title">What Clinical Trials Actually Show (12 Months)</h2>
        </div>
        <div className="ad-trials-grid">
          {CLINICAL_TRIALS.map((trial) => (
            <article key={trial.name} className="ad-card">
              <div className="ad-card-top">
                <strong>{trial.name}</strong>
                <span className="fl-tag blue">{trial.at12m}</span>
              </div>
              <p className="ad-cite">{trial.citation}</p>
              <div className="ad-card-meta">
                <span>6-mo peak: {trial.peak6m}</span>
                <span>12-mo net: {trial.at12m}</span>
              </div>
              <p className="ad-note">{trial.note}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Formula + Honest Caveats */}
      <section className="ad-two-col">
        <div className="ad-card">
          <strong>Benchmark Formula</strong>
          <p className="ad-note" style={{ marginTop: 6 }}>
            A purely elapsed-time, shift-invariant curve modeled on the typical behavioral weight-loss trajectory (Hall &amp; Kahan 2018; DPP / Franz et al. 2007): rapid loss in months 1–5 followed by gradual metabolic/adherence drift after week 20.
          </p>
          <pre className="ing-pre" style={{ marginTop: 10 }}>
{`loss(wk)   = -10.2 × (1 - e^(-wk / 10.5))
regain(wk) =  0.115 × max(0, wk - 20)
avg(wk)    = min(0, loss(wk) + regain(wk))

At Week 48: -10.1 + 3.2 = -6.9 kg`}
          </pre>
        </div>

        <div className="ad-card">
          <strong>Is &ldquo;{summary.vs_avg_ratio.toFixed(1)}×&rdquo; Actually Accurate?</strong>
          <ul className="ad-list">
            <li>
              <strong>Yes for raw kilograms vs coached clinical trials:</strong>{" "}
              <code>−6.9 kg</code> at ~11 months lands right on the Diabetes Prevention Program (<code>−6.7 kg</code>) and the upper end of the Franz et al. 80-trial meta-analysis (<code>−4.5 to −6.5 kg</code>). Against typical self-guided dieters (<code>−2 to −3 kg</code>), the gap is even wider.
            </li>
            <li>
              <strong>One honest caveat (starting weight scaling):</strong>{" "}
              Most clinical trials enroll participants around 90–105 kg (~7% body-weight loss). Because <code>/weight</code> intentionally hides absolute starting weight, this comparison is strictly in <strong>raw Δ kg</strong>. Starting from a higher baseline yields more raw kg per percentage point lost — so percentage-wise the multiple is smaller than the raw-kg multiple, even though both are far ahead of average.
            </li>
            <li>
              <strong>Why the curve bends up after Week 20:</strong>{" "}
              Across nearly all long-term lifestyle studies, average weight loss bottoms out around month 5–6 before ~30–35% of lost weight returns by month 12 (Hall &amp; Kahan, <em>Med. Clin. North Am.</em> 2018).
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
