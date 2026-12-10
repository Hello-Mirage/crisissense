"use client";

import { useEffect, useState } from "react";
import { LOCALE_STRINGS } from "@/lib/constants";
import type { ChannelDispatchResult } from "@/lib/integrations";
import type { IncidentCard, SupportedLocale, UrgencyLevel } from "@/lib/types";

interface OperatorActionsRailProps {
  card: IncidentCard;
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
 * Sticky right-side action rail for human-in-the-loop Confirm/Edit/Reject and optional coordinator alerts.
 */
export function OperatorActionsRail({
  card,
  locale,
  onConfirm,
  onEdit,
  onReject,
  onSendAlert,
  alertResults = [],
  isAlerting = false,
}: OperatorActionsRailProps) {
  const strings = LOCALE_STRINGS[locale];
  const [isEditing, setIsEditing] = useState(false);
  const [editLocation, setEditLocation] = useState(card.location ?? "");
  const [editUrgency, setEditUrgency] = useState<UrgencyLevel>(card.urgency);

  useEffect(() => {
    setIsEditing(false);
    setEditLocation(card.location ?? "");
    setEditUrgency(card.urgency);
  }, [card]);

  const isVerify = card.verificationStatus === "needs_verification";

  const handleSave = () => {
    const trimmed = editLocation.trim();
    onEdit(card.id, {
      location: trimmed.length > 0 ? trimmed : null,
      urgency: editUrgency,
    });
    setIsEditing(false);
  };

  return (
    <aside aria-label="Operator actions" className="krisis-actions-rail">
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
              <strong className="uppercase">{res.channel}:</strong> {res.detail}
              <pre className="mt-1 whitespace-pre-wrap">{res.previewText}</pre>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
