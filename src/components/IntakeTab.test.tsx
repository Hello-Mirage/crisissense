import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { IntakeTab } from "./IntakeTab";

describe("IntakeTab", () => {
  it("supports single/bulk auto-detection, voice input, clear, simulate night, and queue jumps", async () => {
    const onInputTextChange = vi.fn();
    const onSubmitMessages = vi.fn().mockResolvedValue(undefined);
    const onSimulateNight = vi.fn();
    const onNavigateTab = vi.fn();

    const { rerender } = render(
      <IntakeTab
        locale="en"
        inputText=""
        onInputTextChange={onInputTextChange}
        isSubmitting={false}
        onSubmitMessages={onSubmitMessages}
        onSimulateNight={onSimulateNight}
        simulationReport={null}
        onDismissSimulationReport={vi.fn()}
        rankedCount={2}
        verifyCount={1}
        onNavigateTab={onNavigateTab}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Simulate night" }));
    expect(onSimulateNight).toHaveBeenCalledTimes(1);

    // Unsupported voice
    fireEvent.click(screen.getByRole("button", { name: "Voice" }));
    expect(screen.getByText(/Voice input is not supported/i)).toBeInTheDocument();

    // Supported voice
    const mockInstance: {
      lang: string;
      interimResults: boolean;
      onresult:
        | ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void)
        | null;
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
    expect(onInputTextChange).toHaveBeenCalledWith("Help at Salt Lake");

    fireEvent.click(screen.getByRole("button", { name: "Voice" }));
    act(() => {
      mockInstance.onerror?.();
    });
    expect(screen.getByText(/Voice capture failed/i)).toBeInTheDocument();
    delete (window as unknown as { SpeechRecognition?: unknown })
      .SpeechRecognition;

    // Multi-line bulk auto-detection & submit
    rerender(
      <IntakeTab
        locale="en"
        inputText={"Line 1\nLine 2"}
        onInputTextChange={onInputTextChange}
        isSubmitting={false}
        onSubmitMessages={onSubmitMessages}
        onSimulateNight={onSimulateNight}
        simulationReport={null}
        onDismissSimulationReport={vi.fn()}
        rankedCount={2}
        verifyCount={1}
        onNavigateTab={onNavigateTab}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Analyze (2)" }));
    await waitFor(() => {
      expect(onSubmitMessages).toHaveBeenCalledWith(["Line 1", "Line 2"]);
    });

    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onInputTextChange).toHaveBeenCalledWith("");

    fireEvent.click(screen.getByRole("button", { name: /Open Ranked queue/i }));
    expect(onNavigateTab).toHaveBeenCalledWith("ranked");

    fireEvent.click(
      screen.getByRole("button", { name: /Open Needs verification/i })
    );
    expect(onNavigateTab).toHaveBeenCalledWith("verify");
  });
});
