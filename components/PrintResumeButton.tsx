"use client";

export function PrintResumeButton() {
  return (
    <button
      type="button"
      className="btn ghost no-print"
      onClick={() => window.print()}
      style={{ padding: "6px 14px", fontSize: "0.84rem" }}
    >
      Print / Save PDF
    </button>
  );
}
