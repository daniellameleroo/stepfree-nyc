import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "leaflet/dist/leaflet.css";
import "./index.css";
import App from "./App.tsx";

// TanStack Query caches API responses, so each dataset is fetched once and shared
const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 10 * 60 * 1000 } }, // data stays fresh for 10 minutes
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
