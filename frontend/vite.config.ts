import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Send /api requests to the StepFree FastAPI server
      "/api": "http://localhost:8001",
    },
  },
});