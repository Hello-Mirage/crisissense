"use client";

import { useState, type FormEvent } from "react";
import type { WorkspaceTab } from "@/hooks/useTriageDashboard";
import { LOCALE_STRINGS } from "@/lib/constants";
import type { SimulationReport } from "@/lib/simulateNight";
import type { SupportedLocale } from "@/lib/types";
import { SimulationReportBar } from "./SimulationReportBar";

interface IntakeTabProps {
  locale: SupportedLocale;
  inputText: string;
  onInputTextChange: (value: string) => void;
  isSubmitting: boolean;
  onSubmitMessages: (messages: string[]) => Promise<void>;
  onSimulateNight: () => void;
  simulationReport: SimulationReport | null;
  onDismissSimulationReport: () => void;
  rankedCount: number;
  verifyCount: number;
  onNavigateTab: (tab: WorkspaceTab) => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  onresult:
    | ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void)
    | null;
  onerror: (() => void) | null;
  start: () => void;
}

export function IntakeTab({
  locale,
  inputText,
  onInputTextChange,
  isSubmitting,
  onSubmitMessages,
  onSimulateNight,
  simulationReport,
  onDismissSimulationReport,
  rankedCount,
  verifyCount,
  onNavigateTab,
}: IntakeTabProps) {
  const strings = LOCALE_STRINGS[locale];
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const detectedLines = inputText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const isBulkDetected = detectedLines.length > 1;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (detectedLines.length === 0) return;
    await onSubmitMessages(detectedLines);
  };

  const handleVoiceInput = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Recognition = win.SpeechRecognition ?? win.webkitSpeechRecognition;

    if (!Recognition) {
      setVoiceNotice("Voice input is not supported in this browser.");
      return;
    }

    setVoiceNotice("Listening...");
    const recognition = new Recognition();
    recognition.lang =
      locale === "hi" ? "hi-IN" : locale === "bn" ? "bn-IN" : "en-IN";
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      if (transcript) {
        onInputTextChange(inputText ? `${inputText} ${transcript}` : transcript);
      }
      setVoiceNotice(null);
    };

    recognition.onerror = () => {
      setVoiceNotice("Voice capture failed. Please type instead.");
    };

    recognition.start();
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6 sm:px-7">
      <section
        aria-labelledby="intake-heading"
        className="border-2 border-[var(--ink)] bg-[var(--sheet)] p-5 sm:p-6"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="intake-heading" className="m-0 text-2xl font-bold">
              {strings.intakeHeading}
            </h2>
            <p className="m-0 text-sm text-[var(--mut)]">
              Paste a single message or multiple lines (auto-detected for bulk
              triage in Hindi, Romanized Bengali, or English).
            </p>
          </div>

          <button
            type="button"
            onClick={onSimulateNight}
            className="krisis-btn"
          >
            {strings.simulateNightLabel}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="krisis-cmd">
          <label htmlFor="citizen-intake-textarea" className="sr-only">
            {strings.intakeHeading}
          </label>
          <textarea
            id="citizen-intake-textarea"
            rows={isBulkDetected ? 7 : 4}
            value={inputText}
            onChange={(e) => onInputTextChange(e.target.value)}
            placeholder={`${strings.intakePlaceholder} (paste multiple lines for bulk)`}
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={isSubmitting || detectedLines.length === 0}
              className="krisis-btn krisis-btn-go"
            >
              {isSubmitting
                ? "Analyzing..."
                : isBulkDetected
                ? `${strings.submitLabel} (${detectedLines.length})`
                : strings.submitLabel}
            </button>

            <button
              type="button"
              onClick={handleVoiceInput}
              className="krisis-btn"
            >
              {strings.voiceLabel}
            </button>

            {inputText.length > 0 && (
              <button
                type="button"
                onClick={() => onInputTextChange("")}
                className="krisis-btn"
              >
                Clear
              </button>
            )}
          </div>
        </form>

        {voiceNotice && (
          <p role="status" className="mt-3 text-sm font-bold text-[var(--vio)]">
            {voiceNotice}
          </p>
        )}
      </section>

      {simulationReport && (
        <SimulationReportBar
          report={simulationReport}
          onDismiss={onDismissSimulationReport}
        />
      )}

      {(rankedCount > 0 || verifyCount > 0) && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-3 border border-[var(--line)] bg-[var(--sheet)] p-4"
        >
          <p className="m-0 text-sm font-bold">
            Active queue summary: {rankedCount} in {strings.rankedQueueTab},{" "}
            {verifyCount} in {strings.verifyTab}.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigateTab("ranked")}
              className="krisis-btn krisis-btn-go"
            >
              Open {strings.rankedQueueTab} ({rankedCount})
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab("verify")}
              className="krisis-btn"
            >
              Open {strings.verifyTab} ({verifyCount})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
