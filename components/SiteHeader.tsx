"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/posts", label: "Posts" },
  { href: "/foods", label: "Foods" },
  { href: "/weight", label: "Weight" },
  { href: "/oss", label: "OSS" },
  { href: "/about", label: "About" },
  { href: "/resume", label: "Resume" },
  { href: "/hire", label: "Hire" },
];

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="site-header">
      <div className="container">
        <div className="nav-shell">
          <Link className="logo" href="/">
            Mdht
          </Link>
          <nav className="nav-links" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={active ? "is-active" : undefined}
                  style={
                    item.href === "/hire"
                      ? { color: active ? "#4ade80" : "#86efac" }
                      : undefined
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <button
            className="search-trigger"
            type="button"
            onClick={() => window.dispatchEvent(new Event("cmdk:open"))}
            aria-label="Search site"
          >
            <svg className="search-icon" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <circle cx="6.5" cy="6.5" r="5" stroke="currentColor" strokeWidth="1.5" />
              <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <span className="search-label">Search</span>
            <span className="search-keys">
              <kbd className="search-key">⌘</kbd>
              <kbd className="search-key">K</kbd>
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
