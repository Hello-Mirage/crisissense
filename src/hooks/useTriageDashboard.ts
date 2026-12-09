"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { QueueTab } from "@/components/IncidentQueueList";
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

interface TriageApiResponse {
  queue: IncidentCard[];
  processedCount: number;
  mergedCount: number;
}

interface AuthApiResponse {
  authenticated: boolean;
  operatorName: string;
  role: string;
}

interface ServerIntegrationStatus {
  telegramEnvConfigured: boolean;
  whatsappEnvConfigured: boolean;
}

interface IntegrationTestApiResponse {
  results: ChannelDispatchResult[];
}

const SESSION_OPERATOR_KEY = "krisis_operator_name";

export function useTriageDashboard() {
  const [operatorName, setOperatorName] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const [locale, setLocale] = useState<SupportedLocale>("en");
  const [darkMode, setDarkMode] = useState(false);
  const [queue, setQueue] = useState<IncidentCard[]>([]);
  const [activeTab, setActiveTab] = useState<QueueTab>("ranked");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [intakeText, setIntakeText] = useState("");
  const [pendingSimulationCheck, setPendingSimulationCheck] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [simulationReport, setSimulationReport] =
    useState<SimulationReport | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState(false);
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
    try {
      const saved = window.sessionStorage.getItem(SESSION_OPERATOR_KEY);
      if (saved) {
        setOperatorName(saved);
      }
    } catch {
      // sessionStorage unavailable
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      darkMode ? "dark" : "light"
    );
  }, [darkMode]);

  const loginOperator = useCallback(
    async (name: string, passcode: string) => {
      setIsAuthenticating(true);
      setAuthError(null);
      try {
        const res = await fetchJsonWithTimeout<AuthApiResponse>(
          "/api/auth",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ operatorName: name, passcode }),
          },
          10_000
        );
        if (res.authenticated) {
          setOperatorName(res.operatorName);
          try {
            window.sessionStorage.setItem(SESSION_OPERATOR_KEY, res.operatorName);
          } catch {
            // ignore
          }
        }
      } catch (err: unknown) {
        setAuthError(getErrorMessage(err));
      } finally {
        setIsAuthenticating(false);
      }
    },
    []
  );

  const logoutOperator = useCallback(() => {
    setOperatorName(null);
    setShowSettings(false);
    setIntegrationConfig({});
    setIntegrationTestResults([]);
    try {
      window.sessionStorage.removeItem(SESSION_OPERATOR_KEY);
    } catch {
      // ignore
    }
  }, []);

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

  const applyTriageResult = useCallback(
    (result: TriageApiResponse) => {
      setFallbackNotice(result.queue.some((c) => c.source === "fallback"));

      if (pendingSimulationCheck) {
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

      const first = result.queue[0];
      if (first) {
        setSelectedId(first.id);
        if (first.verificationStatus === "needs_verification") {
          setActiveTab("verify");
        }
      }
    },
    [pendingSimulationCheck]
  );

  const submitMessages = useCallback(
    async (messages: string[]) => {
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
        applyTriageResult(result);
        setIntakeText("");
      } catch (err: unknown) {
        // Offline / API failure fallback: run deterministic triage locally so Simulate Night & intake never fail
        const offlineBatch = await runTriageBatch(cleaned);
        applyTriageResult(offlineBatch);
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

  const runSimulateNight = useCallback(() => {
    const replayTexts = SIMULATE_NIGHT_MESSAGES.map((item) => item.text);
    setIntakeText(replayTexts.join("\n"));
    setPendingSimulationCheck(true);
    setSimulationReport(null);
    setErrorMessage(null);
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
            // keep null status on offline error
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
    if (!operatorName || showSettings) return;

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
    operatorName,
    showSettings,
    currentList,
    selectedCard,
    confirmIncident,
    rejectIncident,
  ]);

  return {
    operatorName,
    authError,
    isAuthenticating,
    loginOperator,
    logoutOperator,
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
    isSimulating: false,
    simulationReport,
    setSimulationReport,
    errorMessage,
    fallbackNotice,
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
