import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CommandHeader } from "./CommandHeader";

describe("CommandHeader", () => {
  it("switches locales, toggles dark mode, triggers simulate night and trust panel", () => {
    const onLocaleChange = vi.fn();
    const onToggleDarkMode = vi.fn();
    const onSimulateNight = vi.fn();
    const onToggleTrustPanel = vi.fn();

    render(
      <CommandHeader
        locale="en"
        onLocaleChange={onLocaleChange}
        darkMode={false}
        onToggleDarkMode={onToggleDarkMode}
        onSimulateNight={onSimulateNight}
        isSimulating={false}
        showTrustPanel={false}
        onToggleTrustPanel={onToggleTrustPanel}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "हिन्दी" }));
    expect(onLocaleChange).toHaveBeenCalledWith("hi");

    fireEvent.click(screen.getByRole("button", { name: "বাংলা" }));
    expect(onLocaleChange).toHaveBeenCalledWith("bn");

    fireEvent.click(screen.getByRole("button", { name: /Simulate Night/i }));
    expect(onSimulateNight).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /Trust & Eval/i }));
    expect(onToggleTrustPanel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /Toggle dark mode/i }));
    expect(onToggleDarkMode).toHaveBeenCalledTimes(1);
  });
});
