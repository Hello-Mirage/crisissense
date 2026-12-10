"use client";

import dynamic from "next/dynamic";
import { CommandHeader } from "@/components/CommandHeader";
import { IncidentDetailSheet } from "@/components/IncidentDetailSheet";
import { IncidentQueueList } from "@/components/IncidentQueueList";
import { IntakeTab } from "@/components/IntakeTab";
import { SettingsModal } from "@/components/SettingsModal";
import { SimulationReportBar } from "@/components/SimulationReportBar";
import { TrustPanel } from "@/components/TrustPanel";
import { WorkspaceTabBar } from "@/components/WorkspaceTabBar";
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

/**
 * Root Krisis command center composing top header, 4-tab workspace, modals, and disclaimer footer.
 */
export default function HomePage() {
  const d = useTriageDashboard();
  const strings = LOCALE_STRINGS[d.locale];

  return (
    <div className="krisis-shell">
      <a href="#main-content" className="krisis-skip-link">
        Skip to main content
      </a>

      <CommandHeader
        locale={d.locale}
        onLocaleChange={d.setLocale}
        darkMode={d.darkMode}
        onToggleDarkMode={() => d.setDarkMode((prev) => !prev)}
        showTrustPanel={d.showTrustPanel}
        onToggleTrustPanel={d.toggleTrustPanel}
        fallbackNotice={d.fallbackNotice}
        fallbackReason={d.fallbackReason}
        onOpenSettings={d.toggleSettings}
        showSettings={d.showSettings}
      />

      {d.errorMessage && (
        <div role="alert" className="krisis-error-banner">
          {d.errorMessage}
        </div>
      )}

      <WorkspaceTabBar
        locale={d.locale}
        activeTab={d.workspaceTab}
        onSelectTab={d.setWorkspaceTab}
        rankedCount={d.rankedCards.length}
        verifyCount={d.verifyCards.length}
        verifiedMapCount={d.verifiedMapCount}
      />

      {d.showTrustPanel && (
        <div className="border-b border-[var(--line)] bg-[var(--sheet)] px-4 pb-5 sm:px-7">
          <div className="mx-auto max-w-3xl">
            <TrustPanel
              metrics={d.evalMetrics}
              isEvaluating={d.isEvaluating}
              onReRunEval={() => void d.runTrustEval()}
            />
          </div>
        </div>
      )}

      <main id="main-content" className="flex flex-1 flex-col">
        {d.simulationReport && (
          <SimulationReportBar
            report={d.simulationReport}
            onDismiss={() => d.setSimulationReport(null)}
          />
        )}

        {d.workspaceTab === "intake" && (
          <div id="panel-intake" role="tabpanel" aria-labelledby="tab-intake" className="flex-1">
            <IntakeTab
              locale={d.locale}
              inputText={d.intakeText}
              onInputTextChange={d.setIntakeText}
              isSubmitting={d.isSubmitting}
              onSubmitMessages={d.submitMessages}
              onSimulateNight={() => void d.runSimulateNight()}
              rankedCount={d.rankedCards.length}
              verifyCount={d.verifyCards.length}
              onNavigateTab={d.setWorkspaceTab}
            />
          </div>
        )}

        {(d.workspaceTab === "ranked" || d.workspaceTab === "verify") && (
          <div
            id={d.workspaceTab === "ranked" ? "panel-ranked" : "panel-verify"}
            role="tabpanel"
            aria-labelledby={d.workspaceTab === "ranked" ? "tab-ranked" : "tab-verify"}
            className="krisis-app"
          >
            <IncidentQueueList
              locale={d.locale}
              mode={d.workspaceTab}
              cards={d.workspaceTab === "ranked" ? d.rankedCards : d.verifyCards}
              selectedId={d.selectedCard?.id ?? null}
              onSelectCard={d.setSelectedId}
            />
            <IncidentDetailSheet
              card={d.selectedCard}
              locale={d.locale}
              onConfirm={d.confirmIncident}
              onEdit={d.editIncident}
              onReject={d.rejectIncident}
              onSendAlert={(card, channel) => void d.sendCoordinatorAlert(card, channel)}
              alertResults={d.selectedCard ? d.alertResultsByIncident[d.selectedCard.id] ?? [] : []}
              isAlerting={d.selectedCard ? d.isAlertingId === d.selectedCard.id : false}
            />
          </div>
        )}

        {d.workspaceTab === "map" && (
          <div id="panel-map" role="tabpanel" aria-labelledby="tab-map" className="flex-1 px-4 py-5 sm:px-7">
            <VerifiedMap locale={d.locale} incidents={d.queue} />
          </div>
        )}
      </main>

      {d.showSettings && (
        <SettingsModal
          config={d.integrationConfig}
          onChangeConfig={d.setIntegrationConfig}
          serverStatus={d.serverIntegrationStatus}
          testResults={d.integrationTestResults}
          isTesting={d.isTestingIntegration}
          onTestChannel={(channel) => void d.testIntegrations(channel)}
          onClose={d.toggleSettings}
        />
      )}

      <footer className="krisis-note mt-auto" role="note">
        {strings.disclaimer}
      </footer>
    </div>
  );
}
