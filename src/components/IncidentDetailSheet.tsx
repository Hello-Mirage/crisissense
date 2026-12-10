"use client";

import { LOCALE_STRINGS } from "@/lib/constants";
import { formatUtcTime } from "@/lib/format";
import { splitEvidenceHighlights } from "@/lib/highlight";
import type { ChannelDispatchResult } from "@/lib/integrations";
import type { IncidentCard, SupportedLocale, UrgencyLevel } from "@/lib/types";
import { OperatorActionsRail } from "./OperatorActionsRail";

interface IncidentDetailSheetProps {
  card: IncidentCard | null;
  locale: SupportedLocale;
  onConfirm: (id: string) => void;
  onEdit: (
    id: string,
    updates: { location: string | null; urgency: UrgencyLevel }
  ) => void;
  onReject: (id: string) => void;
  onSendAlert?: (
    card: IncidentCard,
    channel: "telegram" | "whatsapp"
  ) => void;
  alertResults?: ChannelDispatchResult[];
  isAlerting?: boolean;
}

/**
 * Displays extracted incident details, source evidence highlights, 5-agent audit steps, and operator actions.
 */
export function IncidentDetailSheet({
  card,
  locale,
  onConfirm,
  onEdit,
  onReject,
  onSendAlert,
  alertResults = [],
  isAlerting = false,
}: IncidentDetailSheetProps) {
  const strings = LOCALE_STRINGS[locale];

  if (!card) {
    return (
      <article className="krisis-sheet" aria-live="polite">
        <p className="py-6 text-[var(--mut)]">{strings.emptyQueue}</p>
      </article>
    );
  }

  const isVerify = card.verificationStatus === "needs_verification";
  const isConfirmed =
    card.verificationStatus === "confirmed" ||
    card.verificationStatus === "edited";

  const segments = splitEvidenceHighlights(card.maskedMessage, [
    card.evidence?.location,
    card.evidence?.people,
    card.evidence?.injuries,
    card.evidence?.resources,
  ]);

  const unknownFieldCount = [
    card.location,
    card.peopleCount !== null ? String(card.peopleCount) : null,
    card.resourcesNeeded.length > 0 ? "res" : null,
  ].filter((v) => !v).length;

  const fieldRows = [
    {
      label: "Location",
      value: card.location,
      evidence: card.evidence?.location ?? null,
    },
    {
      label: "People",
      value: card.peopleCount !== null ? String(card.peopleCount) : null,
      evidence: card.evidence?.people ?? null,
    },
    {
      label: "Injuries",
      value: card.injuries,
      evidence: card.evidence?.injuries ?? null,
    },
    {
      label: "Resources",
      value:
        card.resourcesNeeded.length > 0
          ? card.resourcesNeeded.join(", ")
          : null,
      evidence: card.evidence?.resources ?? null,
    },
    {
      label: "Confidence",
      value: `${Math.round(card.confidence * 100)}% (${card.language})`,
      evidence: null,
    },
  ];

  const pipelineSteps: Array<{
    agent: string;
    state: "ok" | "hold" | "skip";
    stateLabel: string;
    detail: string;
  }> = [
      {
        agent: "Extractor",
        state: "ok",
        stateLabel: `Passed (${card.source === "gemini" ? card.modelUsed ?? "Gemini" : "Fallback"})`,
        detail: `${unknownFieldCount} of 3 key fields left unknown`,
      },
      {
        agent: "Prioritizer",
        state: "ok",
        stateLabel: "Passed",
        detail: `${card.urgency} at ${Math.round(card.confidence * 100)}% confidence`,
      },
      {
        agent: "Deduper",
        state: card.location ? "ok" : "skip",
        stateLabel: card.location ? "Passed" : "Skipped",
        detail:
          card.duplicateCount > 1
            ? `Merged ${card.duplicateCount} reports on matching location`
            : card.location
              ? "No matching active report"
              : "Skipped: no location evidence",
      },
      {
        agent: "Planner",
        state: "ok",
        stateLabel: "Passed",
        detail: "Suggestion only — never auto-dispatches",
      },
      {
        agent: "Auditor",
        state: isVerify ? "hold" : "ok",
        stateLabel: isVerify ? "Held for a person" : "Passed",
        detail: isVerify
          ? card.verificationReasons.join(" • ")
          : "Every extracted value grounded in message",
      },
    ];

  return (
    <article
      className="krisis-sheet"
      aria-live="polite"
      aria-label={`${card.urgency} incident detail`}
    >
      <div className="krisis-sheet-grid">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className={card.location ? "" : "italic text-[var(--mut)]"}>
              {card.location ?? strings.notStated}
            </h2>
            <span className={`krisis-chip ${isVerify ? "Vfy" : card.urgency}`}>
              {isVerify ? strings.needsVerificationLabel : card.urgency}
            </span>
            {isConfirmed && (
              <span className="font-bold text-[var(--ml)]">
                Confirmed by operator
              </span>
            )}
            <span className="ml-auto text-xs text-[var(--mut)]">
              {formatUtcTime(card.createdAtIso)}
            </span>
          </div>

          <p className="mt-3 max-w-[60ch] text-xl">{card.reason}</p>

          <div className="mt-4 rounded border border-[var(--line)] bg-[var(--bg)] p-3">
            <div className="text-xs font-bold uppercase tracking-wide text-[var(--mut)]">
              {strings.sugHeading} — {card.location ?? strings.notStated}
            </div>
            <ul className="my-1.5 list-disc pl-5 text-sm font-semibold">
              {card.suggestedTeams.map((team) => (
                <li key={team}>{team}</li>
              ))}
            </ul>
            <p className="m-0 text-xs text-[var(--mut)]">
              {strings.suggestionsNote}
            </p>
          </div>

          <h3>{strings.srcHeading}</h3>
          <p className="m-0 max-w-[62ch] text-[20px] leading-relaxed">
            {segments.map((seg, idx) =>
              seg.highlighted ? (
                <mark key={idx} className="krisis-mark">
                  {seg.text}
                </mark>
              ) : (
                <span key={idx}>{seg.text}</span>
              )
            )}
          </p>

          <h3>{strings.fieldsHeading}</h3>
          <dl className="m-0">
            {fieldRows.map((row) => (
              <div key={row.label} className="krisis-fr">
                <dt className="text-[var(--mut)]">{row.label}</dt>
                <dd
                  className={
                    row.value
                      ? "text-lg font-bold"
                      : "inline-block border-b-2 border-dashed border-[var(--line)] italic text-[var(--mut)]"
                  }
                >
                  {row.value ?? strings.notStated}
                </dd>
                <dd className="text-sm text-[var(--mut)]">
                  {row.value && row.evidence
                    ? `${strings.fromLabel} “${row.evidence}”`
                    : ""}
                </dd>
              </div>
            ))}
          </dl>

          {card.mergedMessages && card.mergedMessages.length > 0 && (
            <>
              <h3>
                {strings.mergedHeading} ({card.duplicateCount})
              </h3>
              <ul className="list-disc pl-5 text-sm">
                {card.mergedMessages.map((msg, idx) => (
                  <li key={idx}>{msg} (same place named)</li>
                ))}
              </ul>
            </>
          )}

          <h3>{strings.pipeHeading}</h3>
          <ol className="krisis-pipe">
            {pipelineSteps.map((step) => (
              <li
                key={step.agent}
                className={step.state === "ok" ? "" : step.state}
              >
                <b className="mr-2">{step.agent}</b>
                <span
                  className={`text-sm ${step.state === "hold"
                      ? "font-bold text-[var(--vio)]"
                      : "text-[var(--mut)]"
                    }`}
                >
                  {step.stateLabel}
                </span>
                <div>{step.detail}</div>
              </li>
            ))}
          </ol>
        </div>

        <OperatorActionsRail
          card={card}
          locale={locale}
          onConfirm={onConfirm}
          onEdit={onEdit}
          onReject={onReject}
          onSendAlert={onSendAlert}
          alertResults={alertResults}
          isAlerting={isAlerting}
        />
      </div>
    </article>
  );
}
