import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

/** Kehityksessä `/api` ja `/kuvat` ohjataan Expressille (arkkitehtuuri.md, Teknologiat; tuotannossa nginx). */
const api = process.env["API_INTERNAL_URL"] ?? "http://127.0.0.1:3001";

export default defineConfig({
  plugins: [reactRouter()],
  server: {
    port: 5173,
    proxy: { "/api": api, "/kuvat": api },
  },
});
