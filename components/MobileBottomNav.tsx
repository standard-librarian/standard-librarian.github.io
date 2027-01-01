"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function MobileBottomNav() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/foods") {
      return (
        pathname.startsWith("/foods") ||
        pathname.startsWith("/days") ||
        pathname.startsWith("/this-week") ||
        pathname.startsWith("/last-week") ||
        /^\/\d{4}\/\d{2}\/\d{2}/.test(pathname)
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <nav className="mobile-tabbar" aria-label="Mobile quick navigation">
      <Link href="/" className={`mobile-tab ${isActive("/") ? "active" : ""}`}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V20h14V9.5" />
        </svg>
        <span>Home</span>
      </Link>

      <Link href="/posts" className={`mobile-tab ${isActive("/posts") ? "active" : ""}`}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 5h16M4 12h16M4 19h10" />
        </svg>
        <span>Posts</span>
      </Link>

      <Link href="/foods" className={`mobile-tab ${isActive("/foods") ? "active" : ""}`}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M8 12h8M12 8v8" />
        </svg>
        <span>Foods</span>
      </Link>

      <Link href="/weight" className={`mobile-tab ${isActive("/weight") ? "active" : ""}`}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 17l6-6 4 4 8-8" />
          <path d="M16 7h5v5" />
        </svg>
        <span>Weight</span>
      </Link>

      <button
        type="button"
        className="mobile-tab"
        onClick={() => window.dispatchEvent(new Event("cmdk:open"))}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <span>Search</span>
      </button>
    </nav>
  );
}
