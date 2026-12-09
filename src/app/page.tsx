"use client";

import dynamic from "next/dynamic";
import { CommandHeader } from "@/components/CommandHeader";
import { IncidentDetailSheet } from "@/components/IncidentDetailSheet";
import { IncidentQueueList } from "@/components/IncidentQueueList";
import { SimulationReportBar } from "@/components/SimulationReportBar";
import { TrustPanel } from "@/components/TrustPanel";
import { useTriageDashboard } from "@/hooks/useTriageDashboard";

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
  } = useTriageDashboard();

  return (
    <div className="krisis-shell">
      <CommandHeader
        locale={locale}
        onLocaleChange={setLocale}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onSimulateNight={() => void runSimulateNight()}
        isSimulating={isSimulating}
        isSubmitting={isSubmitting}
        onSubmitMessages={submitMessages}
        showTrustPanel={showTrustPanel}
        onToggleTrustPanel={toggleTrustPanel}
        fallbackNotice={fallbackNotice}
        inputText={intakeText}
        onInputTextChange={setIntakeText}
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

      <footer className="border-t border-[var(--line)] px-6 py-4 text-center text-xs text-[var(--mut)]">
        Krisis — Decision-support prototype. AI suggestions only; never auto-dispatches.
      </footer>
    </div>
  );
}
