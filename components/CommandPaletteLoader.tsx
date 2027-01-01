"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const LazyCommandPalette = dynamic(
  () => import("@/components/CommandPalette").then((m) => m.CommandPalette),
  { ssr: false }
);

/**
 * Ultra-lightweight (< 0.5 KB) shell mounted in RootLayout.
 * Defers loading CommandPalette + Fuse.js until the user presses Cmd/Ctrl+K or clicks Search.
 */
export function CommandPaletteLoader() {
  const [activated, setActivated] = useState(false);

  useEffect(() => {
    if (activated) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setActivated(true);
      }
    };
    const onOpen = () => setActivated(true);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("cmdk:open", onOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("cmdk:open", onOpen);
    };
  }, [activated]);

  if (!activated) return null;
  return <LazyCommandPalette defaultOpen />;
}
