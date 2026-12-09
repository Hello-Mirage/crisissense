import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CommandHeader } from "./CommandHeader";

describe("CommandHeader", () => {
  it("submits messages, handles voice input, switches locales, and triggers controls", async () => {
    const onLocaleChange = vi.fn();
    const onToggleDarkMode = vi.fn();
    const onSimulateNight = vi.fn();
    const onSubmitMessages = vi.fn().mockResolvedValue(undefined);
    const onToggleTrustPanel = vi.fn();

    render(
      <CommandHeader
        locale="en"
        onLocaleChange={onLocaleChange}
        darkMode={false}
        onToggleDarkMode={onToggleDarkMode}
        onSimulateNight={onSimulateNight}
        isSimulating={false}
        isSubmitting={false}
        onSubmitMessages={onSubmitMessages}
        showTrustPanel={false}
        onToggleTrustPanel={onToggleTrustPanel}
        fallbackNotice={true}
      />
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      /Rule-based fallback/i
    );

    const textarea = screen.getByRole("textbox", { name: /Citizen message/i });
    fireEvent.change(textarea, { target: { value: "Flood at Howrah" } });
    fireEvent.click(screen.getByRole("button", { name: "Analyze" }));

    await waitFor(() => {
      expect(onSubmitMessages).toHaveBeenCalledWith(["Flood at Howrah"]);
    });

    fireEvent.click(screen.getByRole("button", { name: "Bulk" }));
    fireEvent.change(textarea, { target: { value: "Line 1\nLine 2" } });
    fireEvent.click(screen.getByRole("button", { name: "Analyze" }));

    await waitFor(() => {
      expect(onSubmitMessages).toHaveBeenCalledWith(["Line 1", "Line 2"]);
    });

    // Unsupported voice
    fireEvent.click(screen.getByRole("button", { name: "Voice" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      /Voice input is not supported/i
    );

    // Supported voice
    const mockInstance: {
      lang: string;
      interimResults: boolean;
      onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onerror: (() => void) | null;
      start: () => void;
    } = {
      lang: "",
      interimResults: false,
      onresult: null,
      onerror: null,
      start: () => {},
    };

    (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition =
      function SpeechRecognitionMock() {
        return mockInstance;
      };

    fireEvent.click(screen.getByRole("button", { name: "Voice" }));
    act(() => {
      mockInstance.onresult?.({
        results: [[{ transcript: "Help at Salt Lake" }]],
      });
    });
    expect(textarea).toHaveValue("Help at Salt Lake");

    fireEvent.click(screen.getByRole("button", { name: "Voice" }));
    act(() => {
      mockInstance.onerror?.();
    });
    expect(screen.getByRole("status")).toHaveTextContent(/Voice capture failed/i);
    delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;

    fireEvent.click(screen.getByRole("button", { name: "हिन्दी" }));
    expect(onLocaleChange).toHaveBeenCalledWith("hi");

    fireEvent.click(screen.getByRole("button", { name: "Simulate night" }));
    expect(onSimulateNight).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Trust panel" }));
    expect(onToggleTrustPanel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /Switch light or dark/i }));
    expect(onToggleDarkMode).toHaveBeenCalledTimes(1);
  });
});
