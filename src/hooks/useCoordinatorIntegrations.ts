"use client";

import { useCallback, useState } from "react";
import { fetchJsonWithTimeout, getErrorMessage } from "@/lib/http";
import type {
  ChannelDispatchResult,
  IntegrationConfigInput,
} from "@/lib/integrations";
import type { IncidentCard } from "@/lib/types";

interface ServerIntegrationStatus {
  telegramEnvConfigured: boolean;
  whatsappEnvConfigured: boolean;
}

interface IntegrationApiResponse {
  results: ChannelDispatchResult[];
}

/**
 * Manages coordinator messaging settings, connection tests, and operator-confirmed alerts.
 */
export function useCoordinatorIntegrations(
  onError: (msg: string | null) => void
) {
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
            // Keep null status on offline error
          });
      }
      return next;
    });
  }, [serverIntegrationStatus]);

  const testIntegrations = useCallback(
    async (channel: "telegram" | "whatsapp" | "both") => {
      setIsTestingIntegration(true);
      try {
        const res = await fetchJsonWithTimeout<IntegrationApiResponse>(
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
        onError(getErrorMessage(err));
      } finally {
        setIsTestingIntegration(false);
      }
    },
    [integrationConfig, onError]
  );

  const sendCoordinatorAlert = useCallback(
    async (card: IncidentCard, channel: "telegram" | "whatsapp" | "both") => {
      if (!card.location || card.verificationStatus === "needs_verification") {
        onError("Confirm a verified location before alerting coordinators.");
        return;
      }

      setIsAlertingId(card.id);
      onError(null);
      try {
        const res = await fetchJsonWithTimeout<IntegrationApiResponse>(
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
        onError(getErrorMessage(err));
      } finally {
        setIsAlertingId(null);
      }
    },
    [integrationConfig, onError]
  );

  return {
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
  };
}
