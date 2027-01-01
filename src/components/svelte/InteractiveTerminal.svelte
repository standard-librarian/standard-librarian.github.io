<script lang="ts">
  import { onMount } from "svelte";
  import "@/src/styles/demo-system.css";

  interface Props {
    commands: Record<string, string>;
    prompt?: string;
    autoplay?: boolean;
  }

  let { commands, prompt = "$", autoplay = false }: Props = $props();

  const entries = $derived(Object.entries(commands));
  let history = $state<{ input: string; output: string }[]>(
    (() => {
      const initial = Object.entries(commands);
      return autoplay && initial.length > 0
        ? [{ input: initial[0][0], output: initial[0][1] }]
        : [];
    })()
  );
  let draft = $state("");
  let scrollEl = $state<HTMLDivElement | null>(null);

  onMount(() => {
    if (!autoplay || entries.length === 0) return;

    let cmdIdx = entries.length > 1 ? 1 : 0;
    let charIdx = 0;
    let timer: ReturnType<typeof setTimeout>;

    const scrollBottom = () => {
      if (scrollEl) scrollEl.scrollTop = scrollEl.scrollHeight;
    };

    function typeNext() {
      const [input] = entries[cmdIdx];
      charIdx += 1;
      draft = input.slice(0, charIdx);
      scrollBottom();
      if (charIdx < input.length) {
        timer = setTimeout(typeNext, 50);
      } else {
        timer = setTimeout(commitCmd, 260);
      }
    }

    function commitCmd() {
      const [input, output] = entries[cmdIdx];
      draft = "";
      history = [...history, { input, output }];
      scrollBottom();
      charIdx = 0;
      cmdIdx += 1;
      if (cmdIdx < entries.length) {
        timer = setTimeout(typeNext, 850);
      } else {
        timer = setTimeout(() => {
          history = [];
          cmdIdx = 0;
          timer = setTimeout(typeNext, 450);
        }, 1800);
      }
    }

    timer = setTimeout(typeNext, 900);
    return () => clearTimeout(timer);
  });
</script>

<div class="terminal" aria-label="Interactive engineering terminal">
  <div class="terminal-bar">
    <span class="terminal-dot"></span>
    <span class="terminal-dot"></span>
    <span class="terminal-dot"></span>
  </div>
  <div class="terminal-body" bind:this={scrollEl}>
    {#each history as entry, idx (idx)}
      <div class="terminal-entry">
        {#if entry.input}
          <div class="terminal-line">
            <span class="terminal-prompt">{prompt}</span>
            <span>{entry.input}</span>
          </div>
        {/if}
        <pre class="terminal-output">{entry.output}</pre>
      </div>
    {/each}
    <div class="terminal-line">
      <span class="terminal-prompt">{prompt}</span>
      <span>{draft}<span class="terminal-cursor"></span></span>
    </div>
  </div>
</div>
