import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { station } from "../test/helpers";
import BoroughChart from "./BoroughChart";

const stations = [
  station({ stop_id: "1", borough: "Manhattan", ada: 1 }),
  station({ stop_id: "2", borough: "Manhattan", ada: 0 }),
  station({ stop_id: "3", borough: "Brooklyn", ada: 1 }),
  station({ stop_id: "4", borough: "Brooklyn", ada: 0 }),
  station({ stop_id: "5", borough: "Brooklyn", ada: 0 }),
  station({ stop_id: "6", borough: "Brooklyn", ada: 2 }),
];

describe("BoroughChart", () => {
  it("names the boroughs with the most and fewest step-free stops", () => {
    render(<BoroughChart stations={stations} />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "Manhattan has the most step-free stops. Brooklyn has the fewest.",
    );
    expect(screen.getByText(/of Manhattan stops/)).toHaveTextContent("50% of Manhattan stops");
  });

  it("draws one bar per borough, ranked, with the chart hidden from screen readers", () => {
    const { container } = render(<BoroughChart stations={stations} />);
    const names = [...container.querySelectorAll(".stackbars-row:not(.stackbars-axis) .stackbars-name")].map(
      (n) => n.firstChild?.textContent,
    );
    expect(names).toEqual(["Manhattan", "Brooklyn"]);
    expect(container.querySelector(".stackbars-body")).toHaveAttribute("aria-hidden", "true");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<BoroughChart stations={stations} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
