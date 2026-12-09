"use client";

import { Mic, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { LOCALE_STRINGS } from "@/lib/constants";
import type { SupportedLocale } from "@/lib/types";

interface IntakePanelProps {
  locale: SupportedLocale;
  isSubmitting: boolean;
  onSubmitMessages: (messages: string[]) => Promise<void>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
}

export function IntakePanel({
  locale,
  isSubmitting,
  onSubmitMessages,
}: IntakePanelProps) {
  const strings = LOCALE_STRINGS[locale];
  const [text, setText] = useState("");
  const [bulkMode, setBulkMode] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const lines = bulkMode
      ? text.split(/\r?\n/).filter((line) => line.trim().length > 0)
      : [text];
    await onSubmitMessages(lines);
    setText("");
  };

  const handleVoiceInput = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Recognition = win.SpeechRecognition ?? win.webkitSpeechRecognition;

    if (!Recognition) {
      setVoiceStatus("Voice input not supported in this browser.");
      return;
    }

    setVoiceStatus("Listening...");
    const recognition = new Recognition();
    recognition.lang = locale === "hi" ? "hi-IN" : locale === "bn" ? "bn-IN" : "en-IN";
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      if (transcript) {
        setText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
      setVoiceStatus(null);
    };

    recognition.onerror = () => {
      setVoiceStatus("Voice capture failed. Please type instead.");
    };

    recognition.start();
  };

  return (
    <section aria-labelledby="intake-heading" className="krisis-card">
      <div className="flex items-center justify-between gap-2">
        <h2 id="intake-heading" className="text-lg font-semibold">
          {strings.intakeHeading}
        </h2>

        <div
          role="group"
          aria-label="Intake mode"
          className="inline-flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-700"
        >
          <button
            type="button"
            aria-pressed={!bulkMode}
            onClick={() => setBulkMode(false)}
            className={`rounded-md px-2 py-1 text-xs font-medium ${
              !bulkMode ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : ""
            }`}
          >
            {strings.singleModeLabel}
          </button>
          <button
            type="button"
            aria-pressed={bulkMode}
            onClick={() => setBulkMode(true)}
            className={`rounded-md px-2 py-1 text-xs font-medium ${
              bulkMode ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : ""
            }`}
          >
            {strings.bulkModeLabel}
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-3 space-y-3">
        <textarea
          aria-label={strings.intakeHeading}
          rows={bulkMode ? 5 : 3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            bulkMode ? strings.bulkPlaceholder : strings.intakePlaceholder
          }
          className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />

        {voiceStatus && (
          <p role="status" className="text-xs text-blue-600 dark:text-blue-400">
            {voiceStatus}
          </p>
        )}

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleVoiceInput}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <Mic className="h-3.5 w-3.5" aria-hidden="true" />
            {strings.voiceLabel}
          </button>

          <button
            type="submit"
            disabled={isSubmitting || text.trim().length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            {isSubmitting ? "Analyzing..." : strings.submitLabel}
          </button>
        </div>
      </form>
    </section>
  );
}
