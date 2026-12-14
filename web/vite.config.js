import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  // Never embed the production OAuth client in a preview, even if it is
  // present in the caller's environment. Production is an explicit opt-in.
  define: process.env.VITE_RELEASE_CHANNEL === "production" ? {} : {
    "import.meta.env.VITE_GOOGLE_CLIENT_ID": JSON.stringify(""),
    "import.meta.env.VITE_RELEASE_CHANNEL": JSON.stringify("staging"),
  },
  server: {
    host: "127.0.0.1",
    port: 4174,
    strictPort: true,
    watch: {
      ignored: ["**/public/processor/**", "**/.chrome-*/**"],
    },
  },
  preview: {
    host: "127.0.0.1",
    port: 4174,
    strictPort: true,
  },
  build: {
    target: "es2022",
    rolldownOptions: { input: { app: "index.html", recovery: "recovery.html" } },
  },
});
