// Shared Floating Observatory Compass HUD & Portal Drawer (Edition 07)
export function mountCompass(activePage = "home", siblingHref = "../10/index.html") {
  const ROOMS = [
    { id: "home", num: "00", en: "Observatory", ar: "المَرْصَد", sub: "3D Brass Astrolabe", href: "./index.html" },
    { id: "foods", num: "01", en: "Al-Māʾidah · Foods", ar: "المَائِدَة", sub: "GLSL Liquid Vessel", href: "./foods.html" },
    { id: "weight", num: "02", en: "Al-Mīzān · Weight", ar: "المِيزَان", sub: "3D 48-Week Canyon", href: "./weight.html" },
    { id: "posts", num: "03", en: "Al-Warrāq · Posts", ar: "الوَرَّاق", sub: "Qalam Vellum Scrolls", href: "./posts.html" },
    { id: "oss", num: "04", en: "Al-Asṭurlāb · OSS", ar: "الأَسْطُرْلَاب", sub: "3D Al-Jazarī Automata", href: "./oss.html" },
    { id: "hire", num: "05", en: "Al-Majlis · Hire", ar: "المَجْلِس", sub: "Muqarnas Scope Engine", href: "./hire.html" },
    { id: "about", num: "06", en: "Al-Khizānah · About", ar: "الخِزَانَة", sub: "3D Armillary Universe", href: "./about.html" },
    { id: "hub", num: "⇄", en: "Showdown Hub", ar: "البَوَّابَة", sub: "Compare 07 vs 10", href: "../index.html" }
  ];

  const hud = document.createElement("header");
  hud.className = "obs-hud";
  hud.innerHTML = `
    <a class="obs-pill" href="./index.html">
      <span class="obs-ar" lang="ar"><bdi dir="rtl">مقياس</bdi></span>
      <span>07 · MDHT.ME</span>
      <span class="obs-hide-sm" style="color:var(--dim)">30.04°N</span>
    </a>
    <div class="obs-right">
      <button class="obs-pill" id="open-compass" type="button">✦ Compass</button>
      <a class="obs-pill gold" href="${siblingHref}">⇄ 10</a>
    </div>
  `;
  document.body.appendChild(hud);

  const modal = document.createElement("div");
  modal.className = "compass-modal";
  modal.innerHTML = `
    <button class="obs-pill c-close" id="close-compass" type="button">✕ Close</button>
    <div class="kicker" style="margin-bottom:18px">EDITION 07 · THE LIVING OBSERVATORY · SELECT INSTRUMENT</div>
    <div class="compass-grid">
      ${ROOMS.map(r => `
        <a class="c-item ${r.id === activePage ? "on" : ""}" href="${r.href}">
          <div>
            <span class="c-num">${r.num}</span>
            <div class="c-en">${r.en}</div>
            <div style="font-size:10px;color:var(--muted);margin-top:2px;letter-spacing:0.1em">${r.sub}</div>
          </div>
          <span class="c-ar" lang="ar"><bdi dir="rtl">${r.ar}</bdi></span>
        </a>
      `).join("")}
    </div>
  `;
  document.body.appendChild(modal);

  hud.querySelector("#open-compass").addEventListener("click", () => modal.classList.add("open"));
  modal.querySelector("#close-compass").addEventListener("click", () => modal.classList.remove("open"));
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") modal.classList.remove("open"); });
}
