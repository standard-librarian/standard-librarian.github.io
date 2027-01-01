"use client";

import { useEffect, useState } from "react";
import "./post-article.css";

let initialized = false;
let counter = 0;

export function MermaidDiagram({ chart }: { chart: string }) {
  const [svg, setSvg] = useState("");

  useEffect(() => {
    let cancelled = false;
    const id = `mermaid-${++counter}`;

    async function renderChart() {
      const [{ default: mermaid }] = await Promise.all([
        import("mermaid"),
        document.fonts.ready,
      ]);
      if (cancelled) return;

      if (!initialized) {
        mermaid.initialize({
          startOnLoad: false,
          look: "handDrawn",
          theme: "dark",
          themeVariables: {
            background: "#000000",
            mainBkg: "#0c0c0c",
            primaryColor: "#1e1e2e",
            primaryTextColor: "#cdd6f4",
            primaryBorderColor: "#585b70",
            lineColor: "#a6adc8",
            secondaryColor: "#181825",
            tertiaryColor: "#11111b",
            nodeBorder: "#585b70",
            clusterBkg: "#0c0c0c",
            titleColor: "#cdd6f4",
            edgeLabelBackground: "#0c0c0c",
            fontFamily: "'Excalifont', 'Virgil', ui-sans-serif, system-ui, sans-serif",
            fontSize: "14px",
          },
        });
        initialized = true;
      }

      try {
        const res = await mermaid.render(id, chart);
        if (!cancelled) setSvg(res.svg);
      } catch {
        // ignore invalid mermaid syntax
      }
    }

    renderChart();
    return () => {
      cancelled = true;
    };
  }, [chart]);

  if (!svg) {
    return (
      <div
        className="mermaid-placeholder"
        style={{
          display: "grid",
          placeItems: "center",
          color: "var(--muted)",
          fontSize: "0.78rem",
          letterSpacing: "0.04em",
        }}
      >
        Rendering diagram…
      </div>
    );
  }
  return <div className="mermaid-wrap" dangerouslySetInnerHTML={{ __html: svg }} />;
}
