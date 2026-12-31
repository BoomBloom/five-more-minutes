import { defineConfig } from "vite";

// Relative links, so the built game works from any folder on any host.
// Two pages: the game, and how it was made.
export default defineConfig({ base: "./", build: { rolldownOptions: { input: ["index.html", "how/index.html"] } } });
