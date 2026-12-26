import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { station } from "../test/helpers";
import StationList from "./StationList";

const stations = [
  station({ stop_id: "1", name: "161 St-Yankee Stadium", borough: "Bronx", elevator_uptime: 0.569, escalator_uptime: 0.9 }),
  station({ stop_id: "2", name: "Times Sq-42 St", elevator_uptime: 0.89, escalator_uptime: 0.7 }),
  station({ stop_id: "3", name: "Park Place", ada: 0, ada_label: "Not accessible", elevator_uptime: null }),
];

const rowNames = () =>
  screen.getAllByRole("row").slice(1).map((row) => within(row).getByRole("rowheader").textContent);

describe("StationList", () => {
  it("has no accessibility violations", async () => {
    const { container } = render(<StationList stations={stations} selectedComplexId={null} onSelect={() => {}} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("filters by name and announces the new count", async () => {
    render(<StationList stations={stations} selectedComplexId={null} onSelect={() => {}} />);
    await userEvent.type(screen.getByLabelText("Station name"), "times");
    expect(rowNames()).toEqual(["Times Sq-42 St"]);
    expect(screen.getByRole("status")).toHaveTextContent("1 station");
  });

  it("sorts by escalator uptime, worst first, and tells screen readers the sort", async () => {
    render(<StationList stations={stations} selectedComplexId={null} onSelect={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: "Escalator uptime" }));
    expect(rowNames()).toEqual(["Times Sq-42 St", "161 St-Yankee Stadium", "Park Place"]);
    expect(screen.getByRole("columnheader", { name: "Escalator uptime" })).toHaveAttribute("aria-sort", "ascending");
  });

  it("opens a station from its Details button", async () => {
    const onSelect = vi.fn();
    render(<StationList stations={stations} selectedComplexId={null} onSelect={onSelect} />);
    await userEvent.click(screen.getByRole("button", { name: "Show details for Park Place" }));
    expect(onSelect).toHaveBeenCalledWith(stations[2]);
  });
});
