"use client";

import dynamic from "next/dynamic";
import { CommandHeader } from "@/components/CommandHeader";
import { IncidentDetailSheet } from "@/components/IncidentDetailSheet";
import { IncidentQueueList } from "@/components/IncidentQueueList";
import { SettingsModal } from "@/components/SettingsModal";
import { SimulationReportBar } from "@/components/SimulationReportBar";
import { TrustPanel } from "@/components/TrustPanel";
import { useTriageDashboard } from "@/hooks/useTriageDashboard";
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

export default function HomePage() {
  const {
    locale,
    setLocale,
    darkMode,
    setDarkMode,
    workspaceView,
    setWorkspaceView,
    verifiedMapCount,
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

  return (
    <div className="krisis-shell">
      <CommandHeader
        locale={locale}
        onLocaleChange={setLocale}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onSimulateNight={runSimulateNight}
        isSimulating={isSimulating}
        isSubmitting={isSubmitting}
        onSubmitMessages={submitMessages}
        showTrustPanel={showTrustPanel}
        onToggleTrustPanel={toggleTrustPanel}
        fallbackNotice={fallbackNotice}
        inputText={intakeText}
        onInputTextChange={setIntakeText}
        onOpenSettings={toggleSettings}
        showSettings={showSettings}
      />

      {simulationReport && (
        <SimulationReportBar
          report={simulationReport}
          onDismiss={() => setSimulationReport(null)}
        />
      )}

      {errorMessage && (
        <div role="alert" className="krisis-error-banner">
          {errorMessage}
        </div>
      )}

      <div className="border-b border-[var(--line)] px-4 sm:px-7">
        <div className="krisis-tabs !mb-0 !border-b-0" role="tablist" aria-label="Workspace view">
          <button
            type="button"
            role="tab"
            aria-selected={workspaceView === "console"}
            onClick={() => setWorkspaceView("console")}
          >
            {strings.consoleTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={workspaceView === "map"}
            onClick={() => setWorkspaceView("map")}
          >
            <span>{strings.mapHeading}</span>
            <span className="krisis-cnt">{verifiedMapCount}</span>
          </button>
        </div>
      </div>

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

      {workspaceView === "console" ? (
        <main className="krisis-app">
          <IncidentQueueList
            locale={locale}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            rankedCards={rankedCards}
            verifyCards={verifyCards}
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
        </main>
      ) : (
        <main className="flex-1 px-4 py-5 sm:px-7">
          <VerifiedMap locale={locale} incidents={queue} />
        </main>
      )}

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
