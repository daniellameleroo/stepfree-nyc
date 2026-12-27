import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { mockApi, renderWithQuery } from "../test/helpers";
import BoroughTrend from "./BoroughTrend";

const months = (borough: string, values: Record<number, number>) =>
  Object.entries(values).map(([year, availability]) => ({ month: `${year}-01-01`, borough, availability }));

const trend = [
  ...months("Bronx", { 2025: 0.963, 2026: 0.949 }),
  ...months("Manhattan", { 2025: 0.979, 2026: 0.982 }),
  ...months("Systemwide", { 2025: 0.978, 2026: 0.99 }), // highest, but it's the average, not a borough
];

describe("BoroughTrend", () => {
  it("names the lowest and highest borough, never the citywide average", async () => {
    mockApi({ "/api/boroughs/trend": trend });
    renderWithQuery(<BoroughTrend />);
    const summary = await screen.findByText(/was lowest at/);
    expect(summary).toHaveTextContent("Bronx was lowest at 94.9%");
    expect(summary).toHaveTextContent("Manhattan was highest at 98.2%");
  });

  it("highlights the borough that improved least and labels every line, including the average", async () => {
    mockApi({ "/api/boroughs/trend": trend });
    const { container } = renderWithQuery(<BoroughTrend />);
    await screen.findByText(/was lowest at/);
    expect(container.querySelector(".label-focus")).toHaveTextContent("Bronx 94.9%");
    expect(container.querySelector(".line-chart")).toHaveTextContent("Citywide average");
  });

  it("has no accessibility violations", async () => {
    mockApi({ "/api/boroughs/trend": trend });
    const { container } = renderWithQuery(<BoroughTrend />);
    await screen.findByText(/was lowest at/);
    expect(await axe(container)).toHaveNoViolations();
  });
});
