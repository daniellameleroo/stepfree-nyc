import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ReliabilityBadge from "./ReliabilityBadge";

describe("ReliabilityBadge", () => {
  it("shows a word and a number, and hides the icon from screen readers", () => {
    const { container } = render(<ReliabilityBadge uptime={0.714} />);
    expect(screen.getByText("Unreliable")).toBeInTheDocument();
    expect(screen.getByText("71.4%")).toBeInTheDocument();
    expect(container.querySelector(".reliability-icon")).toHaveAttribute("aria-hidden", "true");
  });

  it("says what is missing when there is no data", () => {
    render(<ReliabilityBadge uptime={null} empty="No escalators" />);
    expect(screen.getByText("No escalators")).toBeInTheDocument();
  });
});
