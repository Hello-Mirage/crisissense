"use client";

import { LOCALE_STRINGS } from "@/lib/constants";
import type { IncidentCard, SupportedLocale, UrgencyLevel } from "@/lib/types";

export type QueueMode = "ranked" | "verify";

interface IncidentQueueListProps {
  locale: SupportedLocale;
  mode: QueueMode;
  cards: IncidentCard[];
  selectedId: string | null;
  onSelectCard: (id: string) => void;
}

const SEVERITIES: UrgencyLevel[] = ["Critical", "High", "Medium", "Low"];

export function IncidentQueueList({
  locale,
  mode,
  cards,
  selectedId,
  onSelectCard,
}: IncidentQueueListProps) {
  const strings = LOCALE_STRINGS[locale];

  const groups: Array<{ key: string; label: string; cards: IncidentCard[] }> =
    mode === "ranked"
      ? SEVERITIES.map((sev) => ({
          key: sev,
          label: sev,
          cards: cards.filter((c) => c.urgency === sev),
        })).filter((g) => g.cards.length > 0)
      : cards.length > 0
      ? [{ key: "Vfy", label: strings.verifyTab, cards }]
      : [];

  return (
    <nav aria-label="Incident queue">
      <div className="krisis-list" role="log" aria-live="polite">
        {cards.length === 0 ? (
          <p className="py-6 text-sm italic text-[var(--mut)]">
            {strings.emptyQueue}
          </p>
        ) : (
          groups.map((group) => (
            <section key={group.key} className={`krisis-grp ${group.key}`}>
              <div className="krisis-spine" aria-hidden="true" />
              <div>
                <h2 className="krisis-flag cond">
                  <span>{group.label}</span>
                  <span>{group.cards.length}</span>
                </h2>
                <ul className="m-0 list-none p-0">
                  {group.cards.map((card) => (
                    <li key={card.id}>
                      <button
                        type="button"
                        aria-current={card.id === selectedId ? "true" : undefined}
                        onClick={() => onSelectCard(card.id)}
                        className="krisis-row"
                      >
                        <span className="flex justify-between gap-2">
                          <span
                            className={`cond text-[24px] font-semibold leading-tight ${
                              card.location ? "" : "italic text-[var(--mut)]"
                            }`}
                          >
                            {card.location ?? strings.notStated}
                          </span>
                          <span className="self-center text-sm text-[var(--mut)]">
                            {Math.round(card.confidence * 100)}%
                          </span>
                        </span>
                        <span className="block truncate text-sm text-[var(--mut)]">
                          {card.suggestedTeams[0]
                            ? `Service: ${card.suggestedTeams[0]} · `
                            : ""}
                          {card.duplicateCount > 1
                            ? `${card.duplicateCount} reports merged · `
                            : ""}
                          {card.reason}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ))
        )}
      </div>
    </nav>
  );
}
