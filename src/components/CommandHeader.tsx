"use client";

import { useState, type FormEvent } from "react";
import { LOCALE_STRINGS } from "@/lib/constants";
import type { SupportedLocale } from "@/lib/types";

interface CommandHeaderProps {
  locale: SupportedLocale;
  onLocaleChange: (locale: SupportedLocale) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onSimulateNight: () => void;
  isSimulating: boolean;
  isSubmitting: boolean;
  onSubmitMessages: (messages: string[]) => Promise<void>;
  showTrustPanel: boolean;
  onToggleTrustPanel: () => void;
  fallbackNotice: boolean;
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

const LOCALE_OPTIONS: Array<{ code: SupportedLocale; label: string }> = [
  { code: "en", label: "EN" },
  { code: "hi", label: "हिन्दी" },
  { code: "bn", label: "বাংলা" },
];

export function CommandHeader({
  locale,
  onLocaleChange,
  darkMode,
  onToggleDarkMode,
  onSimulateNight,
  isSimulating,
  isSubmitting,
  onSubmitMessages,
  showTrustPanel,
  onToggleTrustPanel,
  fallbackNotice,
}: CommandHeaderProps) {
  const strings = LOCALE_STRINGS[locale];
  const [text, setText] = useState("");
  const [bulkMode, setBulkMode] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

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
        setText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
      setVoiceNotice(null);
    };

    recognition.onerror = () => {
      setVoiceNotice("Voice capture failed. Please type instead.");
    };

    recognition.start();
  };

  const bannerText =
    voiceNotice ??
    (fallbackNotice
      ? "AI service is not configured or unavailable. Rule-based fallback read this message — treat results with extra care."
      : null);

  return (
    <>
      <div className="krisis-note" role="note">
        {strings.disclaimer}
      </div>

      <header className="krisis-top">
        <h1 className="krisis-brand">{strings.appTitle}</h1>

        <div className="flex flex-wrap items-center gap-2">
          <div className="krisis-seg" role="group" aria-label="Language">
            {LOCALE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                lang={opt.code === "en" ? undefined : opt.code}
                aria-pressed={locale === opt.code}
                onClick={() => onLocaleChange(opt.code)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onSimulateNight}
            disabled={isSimulating}
            className="krisis-btn"
          >
            {isSimulating ? "Simulating..." : strings.simulateNightLabel}
          </button>

          <button
            type="button"
            aria-expanded={showTrustPanel}
            onClick={onToggleTrustPanel}
            className="krisis-btn"
          >
            {strings.trustPanelLabel}
          </button>

          <button
            type="button"
            aria-pressed={darkMode}
            aria-label="Switch light or dark"
            onClick={onToggleDarkMode}
            className="krisis-btn"
          >
            ◐
          </button>
        </div>
      </header>

      <section aria-label={strings.intakeHeading} className="krisis-intake-bar">
        <form onSubmit={handleSubmit} className="cmd krisis-cmd">
          <textarea
            aria-label={strings.intakeHeading}
            rows={bulkMode ? 3 : 1}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              bulkMode ? strings.bulkPlaceholder : strings.intakePlaceholder
            }
          />
          <button
            type="submit"
            disabled={isSubmitting || text.trim().length === 0}
            className="krisis-btn krisis-btn-go"
          >
            {isSubmitting ? "..." : strings.submitLabel}
          </button>
          <button
            type="button"
            onClick={handleVoiceInput}
            className="krisis-btn"
          >
            {strings.voiceLabel}
          </button>
          <button
            type="button"
            aria-pressed={bulkMode}
            onClick={() => setBulkMode((prev) => !prev)}
            className="krisis-btn"
          >
            {bulkMode ? strings.singleModeLabel : strings.bulkModeLabel}
          </button>
        </form>
      </section>

      {bannerText && (
        <p className="krisis-banner" role="status">
          {bannerText}
        </p>
      )}
    </>
  );
}
