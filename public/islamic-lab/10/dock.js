// Edition 10 Floating Pit-Board Dock (Zero Right-Edge Clipping on iPhone 13 Pro Max!)
export function mountPitDock(activeId = "home", siblingHref = "../07/index.html") {
  const ITEMS = [
    { id: "home", lbl: '<span class="pit-prefix">10 · </span>Arena', href: "./index.html" },
    { id: "foods", lbl: "Foods", href: "./foods.html" },
    { id: "weight", lbl: "Weight", href: "./weight.html" },
    { id: "posts", lbl: "Posts", href: "./posts.html" },
    { id: "oss", lbl: "OSS", href: "./oss.html" },
    { id: "hire", lbl: "Hire", href: "./hire.html" },
    { id: "about", lbl: "About", href: "./about.html" }
  ];

  const nav = document.createElement("nav");
  nav.className = "pit-dock";
  nav.setAttribute("aria-label", "Edition 10 Pit-Board Navigation");
  nav.innerHTML =
    ITEMS.map(it => `<a class="pit-link ${it.id === activeId ? "on" : ""}" href="${it.href}">${it.lbl}</a>`).join("") +
    `<span class="pit-sep"></span>` +
    `<a class="pit-link" href="../index.html">Hub</a>` +
    `<a class="pit-link" style="color:var(--accent)" href="${siblingHref}">⇄07</a>`;
  document.body.appendChild(nav);
}
