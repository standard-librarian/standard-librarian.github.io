<script lang="ts">
  let password = $state("");
  let error = $state("");
  let loading = $state(false);

  async function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    error = "";
    loading = true;
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        error = data.error || "Invalid password";
        return;
      }
      window.location.assign("/admin");
    } catch {
      error = "Network error";
    } finally {
      loading = false;
    }
  }
</script>

<div class="admin-login-wrap" style="max-width: 400px; margin: 80px auto; padding: 28px; background: var(--surface); border: 1px solid var(--line-strong); border-radius: 14px">
  <h1 style="margin: 0 0 8px; font-size: 1.4rem">Admin Login</h1>
  <p style="margin: 0 0 20px; color: var(--muted); font-size: 0.9rem">
    Sign in to manage posts, widgets, and food entries.
  </p>
  <form onsubmit={onSubmit} style="display: grid; gap: 14px">
    <input
      type="password"
      required
      autocomplete="current-password"
      placeholder="ADMIN_PASSWORD"
      bind:value={password}
      style="background: var(--surface-2); color: var(--ink); border: 1px solid var(--line-strong); border-radius: 8px; padding: 10px 12px; font-family: inherit; font-size: 0.95rem"
    />
    {#if error}
      <div style="color: #f87171; font-size: 0.85rem" role="alert">{error}</div>
    {/if}
    <button type="submit" class="btn primary" disabled={loading}>
      {loading ? "Signing in…" : "Sign In"}
    </button>
  </form>
</div>
