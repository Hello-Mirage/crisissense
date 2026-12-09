"use client";

import dynamic from "next/dynamic";
import { AdminLoginGate } from "@/components/AdminLoginGate";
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
      <div className="flex h-60 items-center justify-center border border-[var(--line)] text-sm text-[var(--mut)]">
        Loading verified map...
      </div>
    ),
  }
);

export default function HomePage() {
  const {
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

  if (!operatorName) {
    return (
      <AdminLoginGate
        onLogin={loginOperator}
        isAuthenticating={isAuthenticating}
        authError={authError}
      />
    );
  }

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
        operatorName={operatorName}
        onOpenSettings={toggleSettings}
        showSettings={showSettings}
        onLogout={logoutOperator}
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

        <aside className="krisis-side">
          <VerifiedMap locale={locale} incidents={queue} />
          {showTrustPanel && (
            <TrustPanel
              metrics={evalMetrics}
              isEvaluating={isEvaluating}
              onReRunEval={() => void runTrustEval()}
            />
          )}
        </aside>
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
        {LOCALE_STRINGS[locale].disclaimer}
      </footer>
    </div>
  );
}
