import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CommandHeader } from "./CommandHeader";

describe("CommandHeader", () => {
  it("switches locales, toggles dark mode, trust panel, settings, and shows fallback notice", () => {
    const onLocaleChange = vi.fn();
    const onToggleDarkMode = vi.fn();
    const onToggleTrustPanel = vi.fn();
    const onOpenSettings = vi.fn();

    render(
      <CommandHeader
        locale="en"
        onLocaleChange={onLocaleChange}
        darkMode={false}
        onToggleDarkMode={onToggleDarkMode}
        showTrustPanel={false}
        onToggleTrustPanel={onToggleTrustPanel}
        fallbackNotice={true}
        fallbackReason="GEMINI_API_KEY not set"
        onOpenSettings={onOpenSettings}
        showSettings={false}
      />
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      /Rule-based fallback active \(GEMINI_API_KEY not set\)/i
    );

    fireEvent.click(screen.getByRole("button", { name: "हिन्दी" }));
    expect(onLocaleChange).toHaveBeenCalledWith("hi");

    fireEvent.click(screen.getByRole("button", { name: "বাংলা" }));
    expect(onLocaleChange).toHaveBeenCalledWith("bn");

    fireEvent.click(screen.getByRole("button", { name: "Trust panel" }));
    expect(onToggleTrustPanel).toHaveBeenCalledTimes(1);

    fireEvent.click(
      screen.getByRole("button", { name: /Switch light or dark/i })
    );
    expect(onToggleDarkMode).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });
});
