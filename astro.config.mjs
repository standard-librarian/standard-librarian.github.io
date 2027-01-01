import { defineConfig } from "astro/config";
import vercel from "@astrojs/vercel";
import svelte from "@astrojs/svelte";

export default defineConfig({
  site: "https://mdht.me",
  output: "server",
  adapter: vercel({
    webAnalytics: { enabled: true },
  }),
  integrations: [svelte()],
  redirects: {
    "/weights": "/weight",
    "/food": "/foods",
    "/macros": "/foods",
    "/log": "/days",
    "/diary": "/days",
    "/7d": "/foods/latest",
    "/latest-foods": "/foods/latest",
  },
  vite: {
    resolve: {
      alias: {
        "@": new URL("./", import.meta.url).pathname,
        "@libsql/isomorphic-ws": new URL(
          "./node_modules/@libsql/isomorphic-ws/web.mjs",
          import.meta.url
        ).pathname,
      },
    },
    ssr: {
      noExternal: [
        "@libsql/client",
        "@libsql/hrana-client",
        "@libsql/isomorphic-ws",
        "@libsql/core",
      ],
    },
  },
});
