"use client";

import { Moon, Play, ShieldCheck, Sun } from "lucide-react";
import { LOCALE_STRINGS } from "@/lib/constants";
import type { SupportedLocale } from "@/lib/types";

interface CommandHeaderProps {
  locale: SupportedLocale;
  onLocaleChange: (locale: SupportedLocale) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onSimulateNight: () => void;
  isSimulating: boolean;
  showTrustPanel: boolean;
  onToggleTrustPanel: () => void;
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
  showTrustPanel,
  onToggleTrustPanel,
}: CommandHeaderProps) {
  const strings = LOCALE_STRINGS[locale];

  return (
    <>
      <div className="krisis-disclaimer" role="note">
        {strings.disclaimer}
      </div>

      <header className="border-b border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              {strings.appTitle}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {strings.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Language selector"
              className="inline-flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-700"
            >
              {LOCALE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  aria-pressed={locale === opt.code}
                  onClick={() => onLocaleChange(opt.code)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                    locale === opt.code
                      ? "bg-blue-600 text-white"
                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onSimulateNight}
              disabled={isSimulating}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              {isSimulating ? "Simulating..." : strings.simulateNightLabel}
            </button>

            <button
              type="button"
              aria-expanded={showTrustPanel}
              onClick={onToggleTrustPanel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {strings.trustPanelLabel}
            </button>

            <button
              type="button"
              aria-pressed={darkMode}
              aria-label="Toggle dark mode"
              onClick={onToggleDarkMode}
              className="inline-flex items-center rounded-lg border border-slate-300 p-1.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              {darkMode ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
