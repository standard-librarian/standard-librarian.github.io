<script lang="ts">
  import { copyTextReliably } from "@/lib/clipboard";

  interface Props {
    path: string;
    label?: string;
  }

  let { path, label = "Share" }: Props = $props();
  let copied = $state(false);

  async function onCopy() {
    const url = `https://mdht.me${path}`;
    const ok = await copyTextReliably(url);
    copied = ok;
    if (ok) setTimeout(() => { copied = false; }, 1800);
  }
</script>

<button type="button" class="fl-btn" onclick={onCopy} title={`Copy https://mdht.me${path}`}>
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
  </svg>
  {copied ? "Copied" : label}
</button>
{#if copied}
  <div class="fl-toast">Copied https://mdht.me{path}</div>
{/if}
