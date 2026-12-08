import react from "@vitejs/plugin-react";
import stylex from "@stylexjs/unplugin/vite";
import { defineConfig } from "vite";

export default defineConfig({
  define: {
    __LLAMAFLOW_API_URL__: JSON.stringify(process.env.VITE_API_URL || ""),
  },
  plugins: [
    stylex({
      useCSSLayers: true,
    }),
    react(),
  ],
  server: {
    port: 5173,
    proxy: {
      "/graphql": "http://127.0.0.1:8000",
      "/api": "http://127.0.0.1:8000",
      "/health": "http://127.0.0.1:8000",
    },
  },
});
