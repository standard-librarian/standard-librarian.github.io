<script lang="ts">
  interface ShelfBook {
    id: string;
    code: string;
    title: string;
    shortTitle: string;
    author: string;
    arabic?: string;
    topic: string;
    tone: string;
    accent: string;
    note: string;
  }

  const BOOKS: ShelfBook[] = [
    {
      id: "isagoge",
      code: "01",
      title: "Isagoge (Al-Īsāghūjī)",
      shortTitle: "ISAGOGE",
      author: "Athīr al-Dīn al-Abharī",
      arabic: "إيساغوجي — الأبهري",
      topic: "Classical Logic",
      tone: "#18140d",
      accent: "#e4c078",
      note: "The sharpest 10-page primer on predicables, definitions, and syllogistic proof ever written. The discipline behind every clean type system.",
    },
    {
      id: "aposd",
      code: "02",
      title: "A Philosophy of Software Design",
      shortTitle: "APOSD",
      author: "John Ousterhout",
      topic: "Architecture",
      tone: "#0d1612",
      accent: "#4ade80",
      note: "Deep modules, narrow interfaces, and defining errors out of existence. The guiding principle behind this entire Astro + Svelte + Go stack.",
    },
    {
      id: "ddia",
      code: "03",
      title: "Designing Data-Intensive Applications",
      shortTitle: "DDIA",
      author: "Martin Kleppmann",
      topic: "Distributed Systems",
      tone: "#10141c",
      accent: "#60a5fa",
      note: "Replication logs, consensus, idempotent sagas, and why distributed state always fails in the boundary cases.",
    },
    {
      id: "ctfp",
      code: "04",
      title: "Category Theory for Programmers",
      shortTitle: "CATEGORY",
      author: "Bartosz Milewski",
      topic: "Mathematics",
      tone: "#16111c",
      accent: "#c084fc",
      note: "Composition as the essence of programming — functors, monoids, and algebraic invariants without losing intuition.",
    },
    {
      id: "ficciones",
      code: "05",
      title: "Ficciones — The Library of Babel",
      shortTitle: "FICCIONES",
      author: "Jorge Luis Borges",
      topic: "Literature",
      tone: "#1a1212",
      accent: "#f87171",
      note: "The origin of standard-librarian: infinite hexagonal galleries, indexes of indexes, and the quiet humor of trying to catalog everything.",
    },
    {
      id: "sullam",
      code: "06",
      title: "Al-Sullam al-Munawraq",
      shortTitle: "AL-SULLAM",
      author: "Abd al-Rahman al-Akhdari",
      arabic: "السلم المنورق — الأخضري",
      topic: "Classical Logic",
      tone: "#171410",
      accent: "#fbbf24",
      note: "Formal logic compressed into rhythmic Arabic verse — proof that rigorous technical knowledge can also be memorable craft.",
    },
  ];

  let activeId = $state(BOOKS[0].id);
  const selected = $derived(BOOKS.find((b) => b.id === activeId) ?? BOOKS[0]);
</script>

<div class="lib-shell">
  <div class="lib-shelf" role="tablist" aria-label="Curated library spines">
    {#each BOOKS as book (book.id)}
      <button
        type="button"
        role="tab"
        aria-selected={activeId === book.id}
        class={`lib-spine ${activeId === book.id ? "is-active" : ""}`}
        style={`--sp-bg: ${book.tone}; --sp-accent: ${book.accent};`}
        onclick={() => { activeId = book.id; }}
      >
        <span class="lib-sp-code">{book.code}</span>
        <span class="lib-sp-title">{book.shortTitle}</span>
        <span class="lib-sp-bar" aria-hidden="true"></span>
      </button>
    {/each}
  </div>

  <div class="lib-detail spotlight-card" style={`--sp-accent: ${selected.accent};`}>
    <div class="lib-detail-top">
      <span class="lib-topic">{selected.code} // {selected.topic}</span>
      {#if selected.arabic}
        <span class="lib-ar" lang="ar" dir="rtl">{selected.arabic}</span>
      {/if}
    </div>
    <h3 class="lib-detail-title">{selected.title}</h3>
    <p class="lib-detail-author">{selected.author}</p>
    <p class="lib-detail-note">{selected.note}</p>
  </div>
</div>
