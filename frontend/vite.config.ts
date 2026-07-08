import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Some Stellar Wallets Kit modules reference Node's `global` in the browser.
  define: { global: "globalThis" },
});
