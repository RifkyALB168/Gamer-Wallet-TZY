import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/api/v1": "http://127.0.0.1:3000",
      "/api/gamerpower": {
        target: "https://www.gamerpower.com",
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api\/gamerpower/, "/api"),
      },
      // "/api/v1" di atas sudah meneruskan /budget-plans ke backend Nest
      // (prefix global "api/v1"); tidak perlu proxy khusus di sini.
    },
  },
});
