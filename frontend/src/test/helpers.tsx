import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { vi } from "vitest";
import type { Station } from "../api";

// A fresh React Query client per test, with no retries, so tests are fast and independent
export function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

// Makes fetch() return fake API answers: { "/api/boroughs/trend": [...] }
export function mockApi(routes: Record<string, unknown>) {
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const path = String(input);
    const key = Object.keys(routes).find((r) => path.startsWith(r));
    if (!key) return new Response(JSON.stringify({ detail: "Not found" }), { status: 404 });
    return new Response(JSON.stringify(routes[key]), { status: 200 });
  });
}

export function station(overrides: Partial<Station>): Station {
  return {
    stop_id: "000", complex_id: 1, name: "Test St", borough: "Manhattan", routes: "1",
    latitude: 40.7, longitude: -74.0, ada: 1, ada_label: "Fully accessible", ada_notes: null,
    elevator_uptime: 0.97, escalator_uptime: null, ...overrides,
  };
}

// Real stops from the Park Place complex, with made-up uptime
export const parkPlaceComplex: Station[] = [
  station({ stop_id: "228", complex_id: 624, name: "Park Place", routes: "2 3", ada: 0, ada_label: "Not accessible", elevator_uptime: 0.946, escalator_uptime: 0.988 }),
  station({ stop_id: "A36", complex_id: 624, name: "Chambers St", routes: "A C", ada: 0, ada_label: "Not accessible", elevator_uptime: 0.946, escalator_uptime: 0.988 }),
  station({ stop_id: "R25", complex_id: 624, name: "Cortlandt St", routes: "R W", elevator_uptime: 0.946, escalator_uptime: 0.988 }),
  station({ stop_id: "E01", complex_id: 624, name: "World Trade Center", routes: "E", elevator_uptime: 0.946, escalator_uptime: 0.988 }),
];
