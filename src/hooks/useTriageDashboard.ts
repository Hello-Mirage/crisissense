"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { TrustEvalMetrics } from "@/lib/evalDataset";
import { fetchJsonWithTimeout, getErrorMessage } from "@/lib/http";
import { resolveVerifiedCoordinates } from "@/lib/locations";
import { mergeIncidentIntoQueue } from "@/lib/pipeline/deduper";
import { SIMULATE_NIGHT_MESSAGES } from "@/lib/simulateNight";
import type { IncidentCard, SupportedLocale, UrgencyLevel } from "@/lib/types";

export type QueueFilter = "all" | "needs_verification" | UrgencyLevel;

interface TriageApiResponse {
  queue: IncidentCard[];
  processedCount: number;
  mergedCount: number;
}

export function useTriageDashboard() {
  const [locale, setLocale] = useState<SupportedLocale>("en");
  const [darkMode, setDarkMode] = useState(false);
  const [queue, setQueue] = useState<IncidentCard[]>([]);
  const [filter, setFilter] = useState<QueueFilter>("all");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showTrustPanel, setShowTrustPanel] = useState(false);
  const [evalMetrics, setEvalMetrics] = useState<TrustEvalMetrics | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      darkMode ? "dark" : "light"
    );
  }, [darkMode]);

  const submitMessages = useCallback(async (messages: string[]) => {
    const cleaned = messages.map((m) => m.trim()).filter((m) => m.length > 0);
    if (cleaned.length === 0) {
      setErrorMessage("Please enter at least one citizen message.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const result = await fetchJsonWithTimeout<TriageApiResponse>(
        "/api/triage",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: cleaned }),
        }
      );

      setQueue((prev) => {
        let nextQueue = [...prev];
        for (const card of result.queue) {
          nextQueue = mergeIncidentIntoQueue(nextQueue, card).queue;
        }
        return nextQueue;
      });
    } catch (err: unknown) {
      setErrorMessage(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const runSimulateNight = useCallback(async () => {
    setIsSimulating(true);
    setErrorMessage(null);
    try {
      const replayTexts = SIMULATE_NIGHT_MESSAGES.map((item) => item.text);
      const result = await fetchJsonWithTimeout<TriageApiResponse>(
        "/api/triage",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: replayTexts }),
        }
      );

      setQueue((prev) => {
        let nextQueue = [...prev];
        for (const card of result.queue) {
          nextQueue = mergeIncidentIntoQueue(nextQueue, card).queue;
        }
        return nextQueue;
      });
    } catch (err: unknown) {
      setErrorMessage(getErrorMessage(err));
    } finally {
      setIsSimulating(false);
    }
  }, []);

  const runTrustEval = useCallback(async () => {
    setIsEvaluating(true);
    setErrorMessage(null);
    try {
      const metrics = await fetchJsonWithTimeout<TrustEvalMetrics>("/api/eval");
      setEvalMetrics(metrics);
    } catch (err: unknown) {
      setErrorMessage(getErrorMessage(err));
    } finally {
      setIsEvaluating(false);
    }
  }, []);

  const toggleTrustPanel = useCallback(() => {
    setShowTrustPanel((prev) => {
      const next = !prev;
      if (next && !evalMetrics) {
        void runTrustEval();
      }
      return next;
    });
  }, [evalMetrics, runTrustEval]);

  const confirmIncident = useCallback((id: string) => {
    setQueue((prev) =>
      prev.map((card) =>
        card.id === id
          ? {
              ...card,
              verificationStatus: "confirmed",
              coordinates: resolveVerifiedCoordinates(card.location),
            }
          : card
      )
    );
  }, []);

  const editIncident = useCallback(
    (id: string, updates: { location: string | null; urgency: UrgencyLevel }) => {
      setQueue((prev) =>
        prev.map((card) =>
          card.id === id
            ? {
                ...card,
                location: updates.location,
                urgency: updates.urgency,
                verificationStatus: "edited",
                coordinates: resolveVerifiedCoordinates(updates.location),
              }
            : card
        )
      );
    },
    []
  );

  const rejectIncident = useCallback((id: string) => {
    setQueue((prev) =>
      prev.map((card) =>
        card.id === id
          ? {
              ...card,
              verificationStatus: "rejected",
              coordinates: null,
            }
          : card
      )
    );
  }, []);

  const filteredQueue = useMemo(() => {
    return queue.filter((card) => {
      if (filter === "all") return card.verificationStatus !== "rejected";
      if (filter === "needs_verification") {
        return card.verificationStatus === "needs_verification";
      }
      return card.urgency === filter && card.verificationStatus !== "rejected";
    });
  }, [queue, filter]);

  return {
    locale,
    setLocale,
    darkMode,
    setDarkMode,
    queue,
    filteredQueue,
    filter,
    setFilter,
    isSubmitting,
    isSimulating,
    errorMessage,
    showTrustPanel,
    toggleTrustPanel,
    evalMetrics,
    isEvaluating,
    runTrustEval,
    submitMessages,
    runSimulateNight,
    confirmIncident,
    editIncident,
    rejectIncident,
  };
}
