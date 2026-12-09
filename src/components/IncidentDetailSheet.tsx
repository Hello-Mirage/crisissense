"use client";

import { useEffect, useState } from "react";
import { LOCALE_STRINGS } from "@/lib/constants";
import { formatUtcTime } from "@/lib/format";
import { splitEvidenceHighlights } from "@/lib/highlight";
import type { ChannelDispatchResult } from "@/lib/integrations";
import type { IncidentCard, SupportedLocale, UrgencyLevel } from "@/lib/types";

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
  const [isEditing, setIsEditing] = useState(false);
  const [editLocation, setEditLocation] = useState("");
  const [editUrgency, setEditUrgency] = useState<UrgencyLevel>("High");

  useEffect(() => {
    setIsEditing(false);
    if (card) {
      setEditLocation(card.location ?? "");
      setEditUrgency(card.urgency);
    }
  }, [card]);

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

  const fieldRows: Array<{ label: string; value: string | null; evidence: string | null }> = [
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

  const handleSave = () => {
    const trimmed = editLocation.trim();
    onEdit(card.id, {
      location: trimmed.length > 0 ? trimmed : null,
      urgency: editUrgency,
    });
    setIsEditing(false);
  };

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
                  className={`text-sm ${
                    step.state === "hold"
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

        <aside
          aria-label="Operator actions"
          className="krisis-actions-rail"
        >
          <div className="text-xs font-bold uppercase tracking-wide text-[var(--mut)]">
            Operator Actions
          </div>

          <button
            type="button"
            onClick={() => {
              if (card.location) {
                onConfirm(card.id);
              } else {
                setIsEditing(true);
              }
            }}
            className="krisis-btn krisis-btn-go w-full justify-between"
          >
            <span>{strings.confirmLabel}</span>
            <kbd className="krisis-kbd">c</kbd>
          </button>

          <button
            type="button"
            onClick={() => setIsEditing((prev) => !prev)}
            className="krisis-btn w-full justify-between"
          >
            <span>{strings.editLabel}</span>
            <kbd className="krisis-kbd">e</kbd>
          </button>

          <button
            type="button"
            onClick={() => onReject(card.id)}
            className="krisis-btn krisis-btn-bad w-full justify-between"
          >
            <span>{strings.rejectLabel}</span>
            <kbd className="krisis-kbd">r</kbd>
          </button>

          {isEditing && (
            <div className="flex flex-col gap-2 border-t border-[var(--line)] pt-2">
              <input
                type="text"
                aria-label="Confirmed location"
                placeholder="Confirmed location"
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
              />
              <select
                aria-label="Urgency"
                value={editUrgency}
                onChange={(e) => setEditUrgency(e.target.value as UrgencyLevel)}
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  className="krisis-btn krisis-btn-go flex-1"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="krisis-btn flex-1"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {onSendAlert && (
            <div className="flex flex-col gap-2 border-t border-[var(--line)] pt-2">
              <div className="text-xs font-bold uppercase tracking-wide text-[var(--mut)]">
                Coordinator Alerts
              </div>
              <button
                type="button"
                disabled={isAlerting || isVerify || !card.location}
                onClick={() => onSendAlert(card, "telegram")}
                className="krisis-btn w-full"
              >
                {isAlerting ? "Sending..." : "Telegram Alert"}
              </button>
              <button
                type="button"
                disabled={isAlerting || isVerify || !card.location}
                onClick={() => onSendAlert(card, "whatsapp")}
                className="krisis-btn w-full"
              >
                {isAlerting ? "Sending..." : "WhatsApp Alert"}
              </button>
            </div>
          )}

          {alertResults.length > 0 && (
            <div
              role="status"
              className="space-y-2 rounded border border-[var(--ml)] bg-[var(--mark)] p-2.5 text-xs"
            >
              {alertResults.map((res) => (
                <div key={res.channel}>
                  <strong className="uppercase">{res.channel}:</strong>{" "}
                  {res.detail}
                  <pre className="mt-1 whitespace-pre-wrap">
                    {res.previewText}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </article>
  );
}
