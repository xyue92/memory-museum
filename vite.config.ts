import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Pure front-end SPA. Content is private, so no SEO / SSR — React + Phaser only.
export default defineConfig({
  plugins: [react()],
  server: { host: true }, // also expose on the LAN for phone testing
});
