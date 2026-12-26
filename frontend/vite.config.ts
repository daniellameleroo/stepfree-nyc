/// <reference types="vitest/config" />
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
  test: {
    environment: "jsdom", // a fake browser, so components can render in tests
    setupFiles: "./src/test/setup.ts",
  },
});