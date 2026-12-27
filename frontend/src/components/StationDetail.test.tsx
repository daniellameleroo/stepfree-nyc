import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { mockApi, parkPlaceComplex, renderWithQuery } from "../test/helpers";
import StationDetail from "./StationDetail";

const history = [
  { month: "2025-07-01", elevator_uptime: 0.792, unscheduled_outages: 4, entrapments: 0 },
  { month: "2025-08-01", elevator_uptime: 0.95, unscheduled_outages: 1, entrapments: 0 },
];
const [parkPlace, ...others] = parkPlaceComplex;

describe("StationDetail", () => {
  it("explains where the step-free stops are in a shared station complex", async () => {
    mockApi({ "/api/stations/624/history": history });
    renderWithQuery(<StationDetail station={parkPlace} complexStops={others} onClose={() => {}} />);
    expect(screen.getByText(/These platforms are not step-free/)).toHaveTextContent(
      "Cortlandt St (R W), World Trade Center (E)",
    );
    expect(screen.queryByText(/Chambers St \(A C\)/)).not.toBeInTheDocument(); // not step-free, so not suggested
  });

  it("shows elevators and escalators separately", async () => {
    mockApi({ "/api/stations/624/history": history });
    renderWithQuery(<StationDetail station={parkPlace} complexStops={others} onClose={() => {}} />);
    expect(screen.getByText(/Elevators in this station complex/)).toHaveTextContent("94.6%");
    expect(screen.getByText(/Escalators in this station complex/)).toHaveTextContent("98.8%");
  });

  it("moves focus to the panel so keyboard users land on it", () => {
    mockApi({ "/api/stations/624/history": history });
    renderWithQuery(<StationDetail station={parkPlace} complexStops={others} onClose={() => {}} />);
    expect(screen.getByRole("region", { name: "Park Place" })).toHaveFocus();
  });

  it("has no accessibility violations once the chart has loaded", async () => {
    mockApi({ "/api/stations/624/history": history });
    const { container } = renderWithQuery(<StationDetail station={parkPlace} complexStops={others} onClose={() => {}} />);
    await screen.findByText(/The worst month was/);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("closes with the Close button or the Escape key", async () => {
    mockApi({ "/api/stations/624/history": history });
    const onClose = vi.fn();
    renderWithQuery(<StationDetail station={parkPlace} complexStops={others} onClose={onClose} />);
    await userEvent.click(screen.getByRole("button", { name: "Close Park Place" }));
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
