import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/api/gamerpower": {
        target: "https://www.gamerpower.com",
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api\/gamerpower/, "/api"),
      },
      "/api/budget-plans": {
        // API rencana anggaran sendiri (backend Nest). Di production umumnya
        // VITE_API_BASE_URL menunjuk langsung ke host API; proxy ini hanya
        // untuk pengembangan lokal tanpa CORS.
        target: "http://localhost:3000",
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
