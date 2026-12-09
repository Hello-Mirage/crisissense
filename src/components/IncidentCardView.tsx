"use client";

import { AlertTriangle, Check, Edit3, MapPin, Users, X } from "lucide-react";
import { useState } from "react";
import { LOCALE_STRINGS, URGENCY_CONFIG } from "@/lib/constants";
import { formatUtcTime } from "@/lib/format";
import type { IncidentCard, SupportedLocale, UrgencyLevel } from "@/lib/types";

interface IncidentCardViewProps {
  card: IncidentCard;
  locale: SupportedLocale;
  onConfirm: (id: string) => void;
  onEdit: (
    id: string,
    updates: { location: string | null; urgency: UrgencyLevel }
  ) => void;
  onReject: (id: string) => void;
}

export function IncidentCardView({
  card,
  locale,
  onConfirm,
  onEdit,
  onReject,
}: IncidentCardViewProps) {
  const strings = LOCALE_STRINGS[locale];
  const urgencyMeta = URGENCY_CONFIG[card.urgency];
  const [isEditing, setIsEditing] = useState(false);
  const [editLocation, setEditLocation] = useState(card.location ?? "");
  const [editUrgency, setEditUrgency] = useState<UrgencyLevel>(card.urgency);

  const handleSaveEdit = () => {
    const trimmedLoc = editLocation.trim();
    onEdit(card.id, {
      location: trimmedLoc.length > 0 ? trimmedLoc : null,
      urgency: editUrgency,
    });
    setIsEditing(false);
  };

  return (
    <article
      className="krisis-card space-y-3"
      aria-label={`${card.urgency} incident card`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${urgencyMeta.badgeClass}`}
          >
            {card.urgency}
          </span>
          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {card.language}
          </span>
          <span className="text-xs text-slate-500">
            Confidence: {Math.round(card.confidence * 100)}%
          </span>
          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-400">
            {card.source === "gemini"
              ? `Gemini (${card.modelUsed ?? "ai"})`
              : "Fallback Engine"}
          </span>
          {card.duplicateCount > 1 && (
            <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-semibold text-purple-800">
              Merged ×{card.duplicateCount}
            </span>
          )}
        </div>

        <span className="text-xs text-slate-500">
          {formatUtcTime(card.createdAtIso)}
        </span>
      </div>

      {card.verificationStatus === "needs_verification" && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="font-semibold">{strings.needsVerificationLabel}:</span>
          <span>{card.verificationReasons.join(" • ")}</span>
        </div>
      )}

      <p className="text-sm font-semibold">{card.reason}</p>

      <blockquote className="rounded-lg bg-slate-50 p-2.5 text-sm text-slate-700 dark:bg-slate-950 dark:text-slate-300">
        {card.maskedMessage}
      </blockquote>

      <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          <strong>Location:</strong> {card.location ?? strings.unknownLocation}
        </span>
        <span className="inline-flex items-center gap-1">
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          <strong>People:</strong>{" "}
          {card.peopleCount !== null ? card.peopleCount : "Unknown"}
        </span>
        {card.injuries && (
          <span>
            <strong>Injuries:</strong> {card.injuries}
          </span>
        )}
      </div>

      {card.resourcesNeeded.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {card.resourcesNeeded.map((res) => (
            <span
              key={res}
              className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-950 dark:text-blue-200"
            >
              {res}
            </span>
          ))}
        </div>
      )}

      <div className="rounded-lg border border-slate-200 p-2.5 text-xs dark:border-slate-800">
        <p className="font-semibold text-slate-700 dark:text-slate-300">
          {strings.suggestionsNote}
        </p>
        <ul className="mt-1 list-inside list-disc text-slate-600 dark:text-slate-400">
          {card.suggestedTeams.map((team) => (
            <li key={team}>{team}</li>
          ))}
        </ul>
      </div>

      {isEditing ? (
        <div className="flex flex-wrap items-end gap-2 rounded-lg border border-slate-200 p-2.5 dark:border-slate-700">
          <label className="flex flex-col text-xs">
            Location
            <input
              type="text"
              value={editLocation}
              onChange={(e) => setEditLocation(e.target.value)}
              placeholder="Verified location"
              className="mt-1 rounded border border-slate-300 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
          <label className="flex flex-col text-xs">
            Urgency
            <select
              value={editUrgency}
              onChange={(e) => setEditUrgency(e.target.value as UrgencyLevel)}
              className="mt-1 rounded border border-slate-300 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </label>
          <button
            type="button"
            onClick={handleSaveEdit}
            className="rounded bg-blue-600 px-3 py-1 text-xs font-semibold text-white"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="rounded border border-slate-300 px-3 py-1 text-xs"
          >
            Cancel
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => onConfirm(card.id)}
            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            {strings.confirmLabel}
          </button>
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            {strings.editLabel}
          </button>
          <button
            type="button"
            onClick={() => onReject(card.id)}
            className="inline-flex items-center gap-1 rounded-md border border-red-300 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            {strings.rejectLabel}
          </button>
          <span className="ml-auto text-xs font-medium capitalize text-slate-500">
            Status: {card.verificationStatus.replace("_", " ")}
          </span>
        </div>
      )}
    </article>
  );
}
