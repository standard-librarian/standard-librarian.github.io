import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "Hire Medhat Mohammed — Backend & AI Systems Consulting";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function HireOpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 72px",
          background: "linear-gradient(135deg, #030712 0%, #0a1410 60%, #09090b 100%)",
          color: "#f8fafc",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "10px 18px",
              borderRadius: 999,
              border: "1px solid rgba(74,222,128,0.45)",
              background: "rgba(34,197,94,0.12)",
              color: "#4ade80",
              fontSize: 20,
              fontWeight: 600,
            }}
          >
            <span>● Available for Sprints &amp; Retainers</span>
          </div>
          <div style={{ display: "flex", fontSize: 22, color: "#94a3b8" }}>mdht.me/hire</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              fontSize: 62,
              fontWeight: 700,
              letterSpacing: "-0.03em",
              lineHeight: 1.08,
            }}
          >
            Production Go Backends, AI Agents &amp; Custom MCP Servers.
          </div>
          <div style={{ fontSize: 28, color: "#cbd5e1", lineHeight: 1.35 }}>
            Medhat Mohammed · Senior Backend &amp; AI Systems Engineer · Cairo (GMT+2 · EU / GCC / US East)
          </div>
        </div>

        <div style={{ display: "flex", gap: 16 }}>
          {[
            "2-Week AI/MCP Sprints",
            "Go Microservices & Payments",
            "AWS → SFTPGo Savings",
            "3-Day Audits",
          ].map((item) => (
            <div
              key={item}
              style={{
                display: "flex",
                padding: "10px 18px",
                borderRadius: 10,
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.14)",
                fontSize: 19,
                color: "#f1f5f9",
              }}
            >
              {item}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
