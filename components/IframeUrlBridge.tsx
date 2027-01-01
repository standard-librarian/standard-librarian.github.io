"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

function IframeUrlBridgeInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const search = searchParams.toString();

  useEffect(() => {
    if (typeof window === "undefined" || window.self === window.top) return;

    const query = search ? `?${search}` : "";
    const hash = window.location.hash || "";
    const path = `${pathname}${query}${hash}`;

    const send = () => {
      try {
        window.parent.postMessage(
          { type: "mdht:nav", path, title: document.title },
          "*"
        );
      } catch {
        // ignore cross-origin restrictions
      }
    };

    send();
    // Send once more after title settles on async route transitions
    const t = window.setTimeout(send, 120);
    return () => window.clearTimeout(t);
  }, [pathname, search]);

  useEffect(() => {
    if (typeof window === "undefined" || window.self === window.top) return;

    function onMessage(event: MessageEvent) {
      const data = event.data;
      if (!data || typeof data !== "object") return;
      if (
        data.type === "mdht:parent-pop" &&
        typeof data.path === "string" &&
        data.path.startsWith("/")
      ) {
        router.replace(data.path);
      }
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [router]);

  return null;
}

/**
 * Syncs client-side Next.js route changes with a parent host shell (e.g. mdht.me iframe)
 * so the browser URL bar, document title, and Back/Forward buttons stay accurate.
 * Complete no-op when running directly on the top-level origin.
 */
export function IframeUrlBridge() {
  return (
    <Suspense fallback={null}>
      <IframeUrlBridgeInner />
    </Suspense>
  );
}
