"use client";

import { useEffect } from "react";
import type { IncidentCard } from "@/lib/types";

interface QueueShortcutOptions {
  enabled: boolean;
  currentList: IncidentCard[];
  selectedCard: IncidentCard | null;
  onSelectId: (id: string) => void;
  onConfirm: (id: string) => void;
  onReject: (id: string) => void;
}

/**
 * Registers operator keyboard shortcuts (j/k navigation, c confirm, r reject) when queue views are active.
 */
export function useQueueShortcuts({
  enabled,
  currentList,
  selectedCard,
  onSelectId,
  onConfirm,
  onReject,
}: QueueShortcutOptions) {
  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (/INPUT|TEXTAREA|SELECT/.test(target.tagName) || e.ctrlKey || e.metaKey)
      ) {
        return;
      }

      const idx = currentList.findIndex((c) => c.id === selectedCard?.id);
      if (e.key === "j" && idx >= 0 && currentList[idx + 1]) {
        onSelectId(currentList[idx + 1]!.id);
      } else if (e.key === "k" && idx > 0 && currentList[idx - 1]) {
        onSelectId(currentList[idx - 1]!.id);
      } else if (selectedCard) {
        if (e.key === "c" && selectedCard.location) {
          onConfirm(selectedCard.id);
        } else if (e.key === "r") {
          onReject(selectedCard.id);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled, currentList, selectedCard, onSelectId, onConfirm, onReject]);
}
