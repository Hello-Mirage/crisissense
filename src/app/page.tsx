"use client";

import dynamic from "next/dynamic";
import type { KeyboardEvent } from "react";
import { CommandHeader } from "@/components/CommandHeader";
import { IncidentDetailSheet } from "@/components/IncidentDetailSheet";
import { IncidentQueueList } from "@/components/IncidentQueueList";
import { IntakeTab } from "@/components/IntakeTab";
import { SettingsModal } from "@/components/SettingsModal";
import { SimulationReportBar } from "@/components/SimulationReportBar";
import { TrustPanel } from "@/components/TrustPanel";
import {
  useTriageDashboard,
  type WorkspaceTab,
} from "@/hooks/useTriageDashboard";
import { LOCALE_STRINGS } from "@/lib/constants";

const VerifiedMap = dynamic(
  () => import("@/components/VerifiedMap").then((mod) => mod.VerifiedMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[460px] items-center justify-center border border-[var(--line)] bg-[var(--sheet)] text-sm text-[var(--mut)]">
        Loading verified map...
      </div>
    ),
  }
);

const WORKSPACE_ORDER: WorkspaceTab[] = ["intake", "ranked", "verify", "map"];

export default function HomePage() {
  const {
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
  } = useTriageDashboard();

  const strings = LOCALE_STRINGS[locale];

  const handleTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = WORKSPACE_ORDER.indexOf(workspaceTab);
    if (e.key === "ArrowRight") {
      setWorkspaceTab(WORKSPACE_ORDER[(idx + 1) % WORKSPACE_ORDER.length]!);
    } else if (e.key === "ArrowLeft") {
      setWorkspaceTab(
        WORKSPACE_ORDER[
          (idx - 1 + WORKSPACE_ORDER.length) % WORKSPACE_ORDER.length
        ]!
      );
    }
  };

  return (
    <div className="krisis-shell">
      <a href="#main-content" className="krisis-skip-link">
        Skip to main content
      </a>

      <CommandHeader
        locale={locale}
        onLocaleChange={setLocale}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        showTrustPanel={showTrustPanel}
        onToggleTrustPanel={toggleTrustPanel}
        fallbackNotice={fallbackNotice}
        fallbackReason={fallbackReason}
        onOpenSettings={toggleSettings}
        showSettings={showSettings}
      />

      {errorMessage && (
        <div role="alert" className="krisis-error-banner">
          {errorMessage}
        </div>
      )}

      <nav
        aria-label="Primary workspace navigation"
        className="border-b border-[var(--line)] bg-[var(--sheet)] px-4 sm:px-7"
      >
        <div
          className="krisis-tabs"
          role="tablist"
          aria-label="Krisis sections"
          onKeyDown={handleTabKeyDown}
        >
          <button
            id="tab-intake"
            type="button"
            role="tab"
            aria-selected={workspaceTab === "intake"}
            aria-controls="panel-intake"
            onClick={() => setWorkspaceTab("intake")}
          >
            {strings.intakeTab}
          </button>

          <button
            id="tab-ranked"
            type="button"
            role="tab"
            aria-selected={workspaceTab === "ranked"}
            aria-controls="panel-ranked"
            onClick={() => setWorkspaceTab("ranked")}
          >
            <span>{strings.rankedQueueTab}</span>
            <span className="krisis-cnt">{rankedCards.length}</span>
          </button>

          <button
            id="tab-verify"
            type="button"
            role="tab"
            aria-selected={workspaceTab === "verify"}
            aria-controls="panel-verify"
            onClick={() => setWorkspaceTab("verify")}
          >
            <span>{strings.verifyTab}</span>
            <span className="krisis-cnt">{verifyCards.length}</span>
          </button>

          <button
            id="tab-map"
            type="button"
            role="tab"
            aria-selected={workspaceTab === "map"}
            aria-controls="panel-map"
            onClick={() => setWorkspaceTab("map")}
          >
            <span>{strings.mapHeading}</span>
            <span className="krisis-cnt">{verifiedMapCount}</span>
          </button>
        </div>
      </nav>

      {showTrustPanel && (
        <div className="border-b border-[var(--line)] bg-[var(--sheet)] px-4 pb-5 sm:px-7">
          <div className="mx-auto max-w-3xl">
            <TrustPanel
              metrics={evalMetrics}
              isEvaluating={isEvaluating}
              onReRunEval={() => void runTrustEval()}
            />
          </div>
        </div>
      )}

      <main id="main-content" className="flex flex-1 flex-col">
        {simulationReport && (
          <SimulationReportBar
            report={simulationReport}
            onDismiss={() => setSimulationReport(null)}
          />
        )}

        {workspaceTab === "intake" && (
          <div
            id="panel-intake"
            role="tabpanel"
            aria-labelledby="tab-intake"
            className="flex-1"
          >
            <IntakeTab
              locale={locale}
              inputText={intakeText}
              onInputTextChange={setIntakeText}
              isSubmitting={isSubmitting}
              onSubmitMessages={submitMessages}
              onSimulateNight={() => void runSimulateNight()}
              rankedCount={rankedCards.length}
              verifyCount={verifyCards.length}
              onNavigateTab={setWorkspaceTab}
            />
          </div>
        )}

        {(workspaceTab === "ranked" || workspaceTab === "verify") && (
          <div
            id={workspaceTab === "ranked" ? "panel-ranked" : "panel-verify"}
            role="tabpanel"
            aria-labelledby={
              workspaceTab === "ranked" ? "tab-ranked" : "tab-verify"
            }
            className="krisis-app"
          >
            <IncidentQueueList
              locale={locale}
              mode={workspaceTab}
              cards={workspaceTab === "ranked" ? rankedCards : verifyCards}
              selectedId={selectedCard?.id ?? null}
              onSelectCard={setSelectedId}
            />

            <IncidentDetailSheet
              card={selectedCard}
              locale={locale}
              onConfirm={confirmIncident}
              onEdit={editIncident}
              onReject={rejectIncident}
              onSendAlert={(card, channel) =>
                void sendCoordinatorAlert(card, channel)
              }
              alertResults={
                selectedCard ? alertResultsByIncident[selectedCard.id] ?? [] : []
              }
              isAlerting={selectedCard ? isAlertingId === selectedCard.id : false}
            />
          </div>
        )}

        {workspaceTab === "map" && (
          <div
            id="panel-map"
            role="tabpanel"
            aria-labelledby="tab-map"
            className="flex-1 px-4 py-5 sm:px-7"
          >
            <VerifiedMap locale={locale} incidents={queue} />
          </div>
        )}
      </main>

      {showSettings && (
        <SettingsModal
          config={integrationConfig}
          onChangeConfig={setIntegrationConfig}
          serverStatus={serverIntegrationStatus}
          testResults={integrationTestResults}
          isTesting={isTestingIntegration}
          onTestChannel={(channel) => void testIntegrations(channel)}
          onClose={toggleSettings}
        />
      )}

      <footer className="krisis-note mt-auto" role="note">
        {strings.disclaimer}
      </footer>
    </div>
  );
}
