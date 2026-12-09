import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { IntakePanel } from "./IntakePanel";

describe("IntakePanel", () => {
  it("submits single and bulk messages and handles unsupported voice input", async () => {
    const onSubmitMessages = vi.fn().mockResolvedValue(undefined);

    render(
      <IntakePanel
        locale="en"
        isSubmitting={false}
        onSubmitMessages={onSubmitMessages}
      />
    );

    const textarea = screen.getByRole("textbox", { name: /Citizen Report Intake/i });
    fireEvent.change(textarea, { target: { value: "Flood at Howrah" } });
    fireEvent.click(screen.getByRole("button", { name: /Analyze Report/i }));

    await waitFor(() => {
      expect(onSubmitMessages).toHaveBeenCalledWith(["Flood at Howrah"]);
    });

    fireEvent.click(screen.getByRole("button", { name: /Bulk Mode/i }));
    fireEvent.change(textarea, { target: { value: "Line 1\nLine 2" } });
    fireEvent.click(screen.getByRole("button", { name: /Analyze Report/i }));

    await waitFor(() => {
      expect(onSubmitMessages).toHaveBeenCalledWith(["Line 1", "Line 2"]);
    });

    fireEvent.click(screen.getByRole("button", { name: /Single Mode/i }));

    fireEvent.click(screen.getByRole("button", { name: /Voice Input/i }));
    expect(screen.getByRole("status")).toHaveTextContent(
      /Voice input not supported/i
    );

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

    fireEvent.click(screen.getByRole("button", { name: /Voice Input/i }));
    expect(screen.getByRole("status")).toHaveTextContent(/Listening/i);

    act(() => {
      mockInstance.onresult?.({
        results: [[{ transcript: "Help at Salt Lake" }]],
      });
    });
    expect(textarea).toHaveValue("Help at Salt Lake");

    fireEvent.click(screen.getByRole("button", { name: /Voice Input/i }));
    act(() => {
      mockInstance.onerror?.();
    });
    expect(screen.getByRole("status")).toHaveTextContent(/Voice capture failed/i);

    delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
  });
});
