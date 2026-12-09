"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { TrustEvalMetrics } from "@/lib/evalDataset";
import { fetchJsonWithTimeout, getErrorMessage } from "@/lib/http";
import type {
  ChannelDispatchResult,
  IntegrationConfigInput,
} from "@/lib/integrations";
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

export type WorkspaceTab = "intake" | "ranked" | "verify" | "map";

interface TriageApiResponse {
  queue: IncidentCard[];
  processedCount: number;
  mergedCount: number;
  fallbackReason?: string;
}

interface ServerIntegrationStatus {
  telegramEnvConfigured: boolean;
  whatsappEnvConfigured: boolean;
}

interface IntegrationTestApiResponse {
  results: ChannelDispatchResult[];
}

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

  // Settings & WhatsApp / Telegram integration state (kept in memory only)
  const [showSettings, setShowSettings] = useState(false);
  const [integrationConfig, setIntegrationConfig] =
    useState<IntegrationConfigInput>({});
  const [serverIntegrationStatus, setServerIntegrationStatus] =
    useState<ServerIntegrationStatus | null>(null);
  const [integrationTestResults, setIntegrationTestResults] = useState<
    ChannelDispatchResult[]
  >([]);
  const [isTestingIntegration, setIsTestingIntegration] = useState(false);
  const [alertResultsByIncident, setAlertResultsByIncident] = useState<
    Record<string, ChannelDispatchResult[]>
  >({});
  const [isAlertingId, setIsAlertingId] = useState<string | null>(null);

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
    // Paste into the box, run analysis automatically, and shift to the Ranked queue tab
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

  const toggleSettings = useCallback(() => {
    setShowSettings((prev) => {
      const next = !prev;
      if (next && !serverIntegrationStatus) {
        void fetchJsonWithTimeout<ServerIntegrationStatus>(
          "/api/integrations",
          {},
          10_000
        )
          .then(setServerIntegrationStatus)
          .catch(() => {
            // ignore offline error
          });
      }
      return next;
    });
  }, [serverIntegrationStatus]);

  const testIntegrations = useCallback(
    async (channel: "telegram" | "whatsapp" | "both") => {
      setIsTestingIntegration(true);
      try {
        const res = await fetchJsonWithTimeout<IntegrationTestApiResponse>(
          "/api/integrations",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "test",
              channel,
              config: integrationConfig,
            }),
          },
          15_000
        );
        setIntegrationTestResults(res.results);
      } catch (err: unknown) {
        setErrorMessage(getErrorMessage(err));
      } finally {
        setIsTestingIntegration(false);
      }
    },
    [integrationConfig]
  );

  const sendCoordinatorAlert = useCallback(
    async (card: IncidentCard, channel: "telegram" | "whatsapp" | "both") => {
      if (!card.location || card.verificationStatus === "needs_verification") {
        setErrorMessage("Confirm a verified location before alerting coordinators.");
        return;
      }

      setIsAlertingId(card.id);
      setErrorMessage(null);
      try {
        const res = await fetchJsonWithTimeout<IntegrationTestApiResponse>(
          "/api/integrations",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "alert",
              channel,
              config: integrationConfig,
              incident: {
                incidentId: card.id,
                urgency: card.urgency,
                location: card.location,
                peopleCount: card.peopleCount,
                reason: card.reason,
                suggestedTeams: card.suggestedTeams,
                maskedMessage: card.maskedMessage,
              },
            }),
          },
          15_000
        );
        setAlertResultsByIncident((prev) => ({
          ...prev,
          [card.id]: res.results,
        }));
      } catch (err: unknown) {
        setErrorMessage(getErrorMessage(err));
      } finally {
        setIsAlertingId(null);
      }
    },
    [integrationConfig]
  );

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

  useEffect(() => {
    if (showSettings || (workspaceTab !== "ranked" && workspaceTab !== "verify")) {
      return;
    }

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
  }, [
    showSettings,
    workspaceTab,
    currentList,
    selectedCard,
    confirmIncident,
    rejectIncident,
  ]);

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
    showSettings,
    toggleSettings,
    integrationConfig,
    setIntegrationConfig,
    serverIntegrationStatus,
    integrationTestResults,
    isTestingIntegration,
    testIntegrations,
    alertResultsByIncident,
    isAlertingId,
    sendCoordinatorAlert,
    submitMessages,
    runSimulateNight,
    confirmIncident,
    editIncident,
    rejectIncident,
  };
}
