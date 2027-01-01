import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "Mdht — Backend & AI Systems Engineer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #040406 0%, #0d1117 55%, #111827 100%)",
          color: "#f5f5f5",
          fontFamily: "system-ui, -apple-system, sans-serif",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontSize: 22,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#a3a3a3",
            }}
          >
            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: 999,
                background: "#4ade80",
              }}
            />
            <span>mdht.me</span>
          </div>
          <div
            style={{
              display: "flex",
              padding: "8px 16px",
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,0.16)",
              background: "rgba(255,255,255,0.04)",
              fontSize: 18,
              color: "#d4d4d4",
            }}
          >
            MCP: mdht.me/api/mcp
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              fontSize: 84,
              fontWeight: 700,
              letterSpacing: "-0.04em",
              lineHeight: 1.02,
            }}
          >
            Mdht
          </div>
          <div
            style={{
              fontSize: 32,
              color: "#b4b4b4",
              lineHeight: 1.35,
              maxWidth: 920,
            }}
          >
            Backend &amp; AI systems engineer. Go microservices, custom MCP servers,
            interactive explainers, and open-source infrastructure.
          </div>
        </div>

        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          {["Go", "AI Agents", "MCP", "Distributed Systems", "Open Source"].map((pill) => (
            <div
              key={pill}
              style={{
                display: "flex",
                padding: "8px 18px",
                borderRadius: 8,
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.12)",
                fontSize: 20,
                color: "#e5e5e5",
              }}
            >
              {pill}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
