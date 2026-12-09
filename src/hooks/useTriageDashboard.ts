"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { QueueTab } from "@/components/IncidentQueueList";
import type { TrustEvalMetrics } from "@/lib/evalDataset";
import { fetchJsonWithTimeout, getErrorMessage } from "@/lib/http";
import { resolveVerifiedCoordinates } from "@/lib/locations";
import { mergeIncidentIntoQueue, sortQueueByPriority } from "@/lib/pipeline/deduper";
import {
  evaluateSimulationResult,
  SIMULATE_NIGHT_MESSAGES,
  type SimulationReport,
} from "@/lib/simulateNight";
import type { IncidentCard, SupportedLocale, UrgencyLevel } from "@/lib/types";

interface TriageApiResponse {
  queue: IncidentCard[];
  processedCount: number;
  mergedCount: number;
}

export function useTriageDashboard() {
  const [locale, setLocale] = useState<SupportedLocale>("en");
  const [darkMode, setDarkMode] = useState(false);
  const [queue, setQueue] = useState<IncidentCard[]>([]);
  const [activeTab, setActiveTab] = useState<QueueTab>("ranked");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [intakeText, setIntakeText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationReport, setSimulationReport] =
    useState<SimulationReport | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState(false);
  const [showTrustPanel, setShowTrustPanel] = useState(false);
  const [evalMetrics, setEvalMetrics] = useState<TrustEvalMetrics | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      darkMode ? "dark" : "light"
    );
  }, [darkMode]);

  const liveCards = useMemo(
    () => queue.filter((c) => c.verificationStatus !== "rejected"),
    [queue]
  );

  const rankedCards = useMemo(
    () =>
      sortQueueByPriority(
        liveCards.filter((c) => c.verificationStatus !== "needs_verification")
      ),
    [liveCards]
  );

  const verifyCards = useMemo(
    () =>
      [...liveCards]
        .filter((c) => c.verificationStatus === "needs_verification")
        .sort((a, b) => b.confidence - a.confidence),
    [liveCards]
  );

  const currentList = activeTab === "ranked" ? rankedCards : verifyCards;

  const selectedCard = useMemo(() => {
    const found = currentList.find((c) => c.id === selectedId);
    return found ?? currentList[0] ?? null;
  }, [currentList, selectedId]);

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
        },
        35_000
      );

      setFallbackNotice(result.queue.some((c) => c.source === "fallback"));

      setQueue((prev) => {
        let nextQueue = [...prev];
        for (const card of result.queue) {
          nextQueue = mergeIncidentIntoQueue(nextQueue, card).queue;
        }
        return nextQueue;
      });

      const first = result.queue[0];
      if (first) {
        setSelectedId(first.id);
        if (first.verificationStatus === "needs_verification") {
          setActiveTab("verify");
        }
      }
    } catch (err: unknown) {
      setErrorMessage(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const runSimulateNight = useCallback(async () => {
    const replayTexts = SIMULATE_NIGHT_MESSAGES.map((item) => item.text);
    // Paste the realistic test messages straight into the citizen intake box
    setIntakeText(replayTexts.join("\n"));
    setIsSimulating(true);
    setSimulationReport(null);
    setErrorMessage(null);
    try {
      const result = await fetchJsonWithTimeout<TriageApiResponse>(
        "/api/triage",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: replayTexts }),
        },
        35_000
      );

      setFallbackNotice(result.queue.some((c) => c.source === "fallback"));
      setSimulationReport(evaluateSimulationResult(result.queue));

      setQueue((prev) => {
        let nextQueue = [...prev];
        for (const card of result.queue) {
          nextQueue = mergeIncidentIntoQueue(nextQueue, card).queue;
        }
        return nextQueue;
      });
      setIntakeText("");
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
      const metrics = await fetchJsonWithTimeout<TrustEvalMetrics>(
        "/api/eval",
        {},
        35_000
      );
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

  // Keyboard shortcuts: j/k to navigate queue, c/r to confirm/reject selected card
  useEffect(() => {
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
        setSelectedId(currentList[idx + 1]!.id);
      } else if (e.key === "k" && idx > 0 && currentList[idx - 1]) {
        setSelectedId(currentList[idx - 1]!.id);
      } else if (selectedCard) {
        if (e.key === "c" && selectedCard.location) {
          confirmIncident(selectedCard.id);
        } else if (e.key === "r") {
          rejectIncident(selectedCard.id);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentList, selectedCard, confirmIncident, rejectIncident]);

  return {
    locale,
    setLocale,
    darkMode,
    setDarkMode,
    queue,
    activeTab,
    setActiveTab,
    rankedCards,
    verifyCards,
    selectedCard,
    setSelectedId,
    intakeText,
    setIntakeText,
    isSubmitting,
    isSimulating,
    simulationReport,
    setSimulationReport,
    errorMessage,
    fallbackNotice,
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
