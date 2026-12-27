import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { mockApi, renderWithQuery } from "../test/helpers";
import LeastReliable from "./LeastReliable";

const ranking = {
  period_start: "2025-12-01",
  period_end: "2026-11-01",
  stations: [
    { complex_id: 604, name: "161 St-Yankee Stadium", borough: "Bronx", elevator_uptime: 0.5694, unscheduled_outages: 53, entrapments: 5, elevators: 5 },
    { complex_id: 434, name: "3 Av-149 St", borough: "Bronx", elevator_uptime: 0.8292, unscheduled_outages: 80, entrapments: 33, elevators: 2 },
  ],
};

describe("LeastReliable", () => {
  it("leads with the worst station in plain language", async () => {
    mockApi({ "/api/rankings/least-reliable": ranking });
    renderWithQuery(<LeastReliable />);
    expect(await screen.findByRole("heading", { level: 2 })).toHaveTextContent(
      "161 St-Yankee Stadium's elevators were out 43% of the last year",
    );
    expect(screen.getByText(/days a month/)).toHaveTextContent("about 13 days a month");
  });

  it("has no accessibility violations", async () => {
    mockApi({ "/api/rankings/least-reliable": ranking });
    const { container } = renderWithQuery(<LeastReliable />);
    await screen.findByRole("heading", { level: 2 });
    expect(await axe(container)).toHaveNoViolations();
  });
});
