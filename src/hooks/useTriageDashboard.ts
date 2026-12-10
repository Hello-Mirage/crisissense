"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { TrustEvalMetrics } from "@/lib/evalDataset";
import { fetchJsonWithTimeout, getErrorMessage } from "@/lib/http";
import { resolveVerifiedCoordinates } from "@/lib/locations";
import {
  mergeIncidentIntoQueue,
  sortQueueByPriority,
} from "@/lib/pipeline/deduper";
import { runTriageBatch } from "@/lib/pipeline/orchestrator";
import {
  evaluateSimulationResult,
  SIMULATE_NIGHT_MESSAGES,
  type SimulationReport,
} from "@/lib/simulateNight";
import type { IncidentCard, SupportedLocale, UrgencyLevel } from "@/lib/types";
import { useCoordinatorIntegrations } from "./useCoordinatorIntegrations";
import { useQueueShortcuts } from "./useQueueShortcuts";

export type WorkspaceTab = "intake" | "ranked" | "verify" | "map";

interface TriageApiResponse {
  queue: IncidentCard[];
  processedCount: number;
  mergedCount: number;
  fallbackReason?: string;
}

/**
 * Orchestrates dashboard state, AI triage, simulation verification, and operator actions.
 */
export function useTriageDashboard() {
  const [locale, setLocale] = useState<SupportedLocale>("en");
  const [darkMode, setDarkMode] = useState(false);
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>("intake");
  const [queue, setQueue] = useState<IncidentCard[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [intakeText, setIntakeText] = useState("");
  const [pendingSimulationCheck, setPendingSimulationCheck] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [simulationReport, setSimulationReport] =
    useState<SimulationReport | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState(false);
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);
  const [showTrustPanel, setShowTrustPanel] = useState(false);
  const [evalMetrics, setEvalMetrics] = useState<TrustEvalMetrics | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  const integrations = useCoordinatorIntegrations(setErrorMessage);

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

  const verifiedMapCount = useMemo(
    () =>
      liveCards.filter(
        (c) =>
          c.coordinates !== null &&
          (c.verificationStatus === "auto_verified" ||
            c.verificationStatus === "confirmed" ||
            c.verificationStatus === "edited")
      ).length,
    [liveCards]
  );

  const currentList = workspaceTab === "verify" ? verifyCards : rankedCards;

  const selectedCard = useMemo(() => {
    const found = currentList.find((c) => c.id === selectedId);
    return found ?? currentList[0] ?? null;
  }, [currentList, selectedId]);

  const applyTriageResult = useCallback(
    (result: TriageApiResponse, isSimulation: boolean = false) => {
      const usedFallback = result.queue.some((c) => c.source === "fallback");
      setFallbackNotice(usedFallback);
      setFallbackReason(usedFallback ? result.fallbackReason ?? null : null);

      if (isSimulation || pendingSimulationCheck) {
        setSimulationReport(evaluateSimulationResult(result.queue));
        setPendingSimulationCheck(false);
      }

      setQueue((prev) => {
        let nextQueue = [...prev];
        for (const card of result.queue) {
          nextQueue = mergeIncidentIntoQueue(nextQueue, card).queue;
        }
        return nextQueue;
      });

      const hasRanked = result.queue.some(
        (c) =>
          c.verificationStatus !== "needs_verification" &&
          c.verificationStatus !== "rejected"
      );
      const first = result.queue[0];
      if (first) {
        setSelectedId(first.id);
        setWorkspaceTab(
          hasRanked
            ? "ranked"
            : first.verificationStatus === "needs_verification"
              ? "verify"
              : "ranked"
        );
      }
    },
    [pendingSimulationCheck]
  );

  const submitMessages = useCallback(
    async (messages: string[], isSimulation: boolean = false) => {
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
        applyTriageResult(result, isSimulation);
        setIntakeText("");
      } catch (err: unknown) {
        const offlineBatch = await runTriageBatch(cleaned);
        applyTriageResult(offlineBatch, isSimulation);
        setFallbackNotice(true);
        setErrorMessage(
          `Upstream AI request failed (${getErrorMessage(err)}); switched to offline deterministic fallback.`
        );
        setIntakeText("");
      } finally {
        setIsSubmitting(false);
      }
    },
    [applyTriageResult]
  );

  const runSimulateNight = useCallback(async () => {
    const replayTexts = SIMULATE_NIGHT_MESSAGES.map((item) => item.text);
    setIntakeText(replayTexts.join("\n"));
    setPendingSimulationCheck(true);
    setSimulationReport(null);
    setErrorMessage(null);
    await submitMessages(replayTexts, true);
  }, [submitMessages]);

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

  useQueueShortcuts({
    enabled:
      !integrations.showSettings &&
      (workspaceTab === "ranked" || workspaceTab === "verify"),
    currentList,
    selectedCard,
    onSelectId: setSelectedId,
    onConfirm: confirmIncident,
    onReject: rejectIncident,
  });

  return {
    locale,
    setLocale,
    darkMode,
    setDarkMode,
    workspaceTab,
    setWorkspaceTab,
    verifiedMapCount,
    queue,
    rankedCards,
    verifyCards,
    selectedCard,
    setSelectedId,
    intakeText,
    setIntakeText,
    isSubmitting,
    simulationReport,
    setSimulationReport,
    errorMessage,
    fallbackNotice,
    fallbackReason,
    showTrustPanel,
    toggleTrustPanel,
    evalMetrics,
    isEvaluating,
    runTrustEval,
    ...integrations,
    submitMessages,
    runSimulateNight,
    confirmIncident,
    editIncident,
    rejectIncident,
  };
}
