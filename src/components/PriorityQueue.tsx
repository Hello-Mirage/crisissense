"use client";

import type { QueueFilter } from "@/hooks/useTriageDashboard";
import { LOCALE_STRINGS } from "@/lib/constants";
import type { IncidentCard, SupportedLocale } from "@/lib/types";
import { IncidentCardView } from "./IncidentCardView";

interface PriorityQueueProps {
  locale: SupportedLocale;
  cards: IncidentCard[];
  allCardsCount: number;
  filter: QueueFilter;
  onFilterChange: (filter: QueueFilter) => void;
  onConfirm: (id: string) => void;
  onEdit: (
    id: string,
    updates: { location: string | null; urgency: IncidentCard["urgency"] }
  ) => void;
  onReject: (id: string) => void;
}

const FILTER_OPTIONS: Array<{ value: QueueFilter; label: string }> = [
  { value: "all", label: "All Active" },
  { value: "needs_verification", label: "Needs Verification" },
  { value: "Critical", label: "Critical" },
  { value: "High", label: "High" },
  { value: "Medium", label: "Medium" },
  { value: "Low", label: "Low" },
];

export function PriorityQueue({
  locale,
  cards,
  allCardsCount,
  filter,
  onFilterChange,
  onConfirm,
  onEdit,
  onReject,
}: PriorityQueueProps) {
  const strings = LOCALE_STRINGS[locale];

  return (
    <section aria-labelledby="queue-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="queue-heading" className="text-lg font-semibold">
          {strings.queueHeading} ({cards.length}/{allCardsCount})
        </h2>

        <div role="group" aria-label="Priority filters" className="flex flex-wrap gap-1.5">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={filter === opt.value}
              onClick={() => onFilterChange(opt.value)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                filter === opt.value
                  ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                  : "border border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div role="log" aria-live="polite" className="space-y-3">
        {cards.length === 0 ? (
          <div className="krisis-card text-center text-sm text-slate-500">
            {strings.emptyQueue}
          </div>
        ) : (
          cards.map((card) => (
            <IncidentCardView
              key={card.id}
              card={card}
              locale={locale}
              onConfirm={onConfirm}
              onEdit={onEdit}
              onReject={onReject}
            />
          ))
        )}
      </div>
    </section>
  );
}
