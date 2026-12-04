import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "**/*.{crt,pem}",
        "**/.git/**",
        "**/db.json",
        "**/scripts/**",
      ],
    },
    proxy: {
      "/api": {
        target: process.env.MDMS_API_URL || "http://127.0.0.1:3000",
        rewrite: (path) => path.slice(4),
      },
    },
  },
});
