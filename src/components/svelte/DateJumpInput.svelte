<script lang="ts">
  interface Props {
    currentDate: string;
  }

  let { currentDate }: Props = $props();
  let val = $state(currentDate);

  function onChange(e: Event) {
    const next = (e.currentTarget as HTMLInputElement).value;
    val = next;
    if (/^\d{4}-\d{2}-\d{2}$/.test(next)) {
      const [y, m, d] = next.split("-");
      window.location.assign(`/${y}/${m}/${d}`);
    }
  }
</script>

<input
  type="date"
  class="fl-date-input"
  value={val}
  onchange={onChange}
  aria-label="Jump to date"
/>
