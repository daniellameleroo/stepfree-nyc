import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import DisplaySettings from "./DisplaySettings";

describe("DisplaySettings", () => {
  it("has no accessibility violations when open", async () => {
    const { container } = render(<DisplaySettings />);
    await userEvent.click(screen.getByText("Text and contrast"));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("changes text size and contrast, and remembers them", async () => {
    render(<DisplaySettings />);
    await userEvent.click(screen.getByText("Text and contrast"));
    await userEvent.click(screen.getByRole("radio", { name: "Larger" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "High contrast" }));

    expect(document.documentElement.dataset.text).toBe("larger");
    expect(document.documentElement.dataset.contrast).toBe("high");
    expect(localStorage.getItem("sf-text")).toBe("larger");
    expect(localStorage.getItem("sf-contrast")).toBe("high");
  });

  it("starts with the saved settings", () => {
    localStorage.setItem("sf-text", "large");
    render(<DisplaySettings />);
    expect(screen.getByRole("radio", { name: "Large", hidden: true })).toBeChecked();
  });
});
