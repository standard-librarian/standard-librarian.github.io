import { ImageResponse } from "next/og";
import { buildPublicWeightProgress, loadMergedWeights } from "@/lib/weights";

export const runtime = "nodejs";
export const revalidate = 300;
export const alt = "Relative Weight Progress — mdht.me/weight";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function WeightOpenGraphImage() {
  const entries = await loadMergedWeights().catch(() => []);
  const summary = buildPublicWeightProgress(entries);

  const deltaSign = summary.total_delta_kg > 0 ? "+" : "−";
  const deltaText = `${deltaSign}${Math.abs(summary.total_delta_kg).toFixed(1)} kg`;
  const peakText = `−${Math.abs(summary.peak_delta_kg).toFixed(1)} kg peak`;

  // Build shift-invariant SVG sparkline purely from relative delta_kg
  const pts = summary.points;
  const w = 1040;
  const h = 190;
  const minD = Math.min(0, ...pts.map((p) => p.delta_kg)) - 1;
  const maxD = Math.max(0, ...pts.map((p) => p.delta_kg)) + 1;
  const spanD = Math.max(1, maxD - minD);
  const pathPoints = pts.map((p, i) => {
    const x = pts.length > 1 ? (i / (pts.length - 1)) * w : 0;
    const y = h - ((p.delta_kg - minD) / spanD) * h;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const polyline = pathPoints.join(" ");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 72px",
          background: "linear-gradient(155deg, #040507 0%, #0b1215 60%, #05080b 100%)",
          color: "#f5f5f5",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: 22, color: "#94a3b8", letterSpacing: "0.08em" }}>
            MDHT.ME / WEIGHT · RELATIVE PROGRESS
          </div>
          <div
            style={{
              display: "flex",
              padding: "8px 16px",
              borderRadius: 999,
              border: "1px solid rgba(52,211,153,0.4)",
              background: "rgba(16,185,129,0.12)",
              color: "#34d399",
              fontSize: 20,
            }}
          >
            {`${summary.total_weeks} wks · ${summary.count} check-ins`}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "baseline", gap: 28 }}>
          <div style={{ fontSize: 96, fontWeight: 700, letterSpacing: "-0.04em", color: "#34d399" }}>
            {deltaText}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ fontSize: 28, color: "#e2e8f0" }}>{peakText}</div>
            <div style={{ fontSize: 22, color: "#94a3b8" }}>
              {`${summary.overall_rate_wk} kg/wk avg · ${summary.win_pct}% down check-ins`}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            padding: "16px 8px",
            borderRadius: 16,
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
            {polyline ? (
              <polyline
                fill="none"
                stroke="#34d399"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polyline}
              />
            ) : null}
          </svg>
        </div>
      </div>
    ),
    { ...size }
  );
}
