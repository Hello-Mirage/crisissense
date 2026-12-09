"use client";

import { LOCALE_STRINGS } from "@/lib/constants";
import type { SupportedLocale } from "@/lib/types";

interface CommandHeaderProps {
  locale: SupportedLocale;
  onLocaleChange: (locale: SupportedLocale) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  showTrustPanel: boolean;
  onToggleTrustPanel: () => void;
  fallbackNotice: boolean;
  fallbackReason?: string | null;
  onOpenSettings?: () => void;
  showSettings?: boolean;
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
  showTrustPanel,
  onToggleTrustPanel,
  fallbackNotice,
  fallbackReason,
  onOpenSettings,
  showSettings = false,
}: CommandHeaderProps) {
  const strings = LOCALE_STRINGS[locale];

  return (
    <>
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

          {onOpenSettings && (
            <button
              type="button"
              aria-expanded={showSettings}
              onClick={onOpenSettings}
              className="krisis-btn"
            >
              {strings.settingsLabel}
            </button>
          )}
        </div>
      </header>

      {fallbackNotice && (
        <p className="krisis-banner" role="status">
          Rule-based fallback active
          {fallbackReason ? ` (${fallbackReason})` : ""} — treat results with
          extra care.
        </p>
      )}
    </>
  );
}
