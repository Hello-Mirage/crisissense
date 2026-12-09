"use client";

import dynamic from "next/dynamic";
import { CommandHeader } from "@/components/CommandHeader";
import { IntakePanel } from "@/components/IntakePanel";
import { PriorityQueue } from "@/components/PriorityQueue";
import { TrustPanel } from "@/components/TrustPanel";
import { useTriageDashboard } from "@/hooks/useTriageDashboard";

const VerifiedMap = dynamic(
  () => import("@/components/VerifiedMap").then((mod) => mod.VerifiedMap),
  {
    ssr: false,
    loading: () => (
      <div className="krisis-card flex h-64 items-center justify-center text-sm text-slate-500">
        Loading verified incident map...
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
    filteredQueue,
    filter,
    setFilter,
    isSubmitting,
    isSimulating,
    errorMessage,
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
        showTrustPanel={showTrustPanel}
        onToggleTrustPanel={toggleTrustPanel}
      />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 p-4 sm:p-6">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100"
          >
            {errorMessage}
          </div>
        )}

        {showTrustPanel && (
          <TrustPanel
            metrics={evalMetrics}
            isEvaluating={isEvaluating}
            onReRunEval={() => void runTrustEval()}
          />
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <aside className="space-y-6 lg:col-span-1">
            <IntakePanel
              locale={locale}
              isSubmitting={isSubmitting}
              onSubmitMessages={submitMessages}
            />
            <VerifiedMap locale={locale} incidents={queue} />
          </aside>

          <div className="lg:col-span-2">
            <PriorityQueue
              locale={locale}
              cards={filteredQueue}
              allCardsCount={queue.length}
              filter={filter}
              onFilterChange={setFilter}
              onConfirm={confirmIncident}
              onEdit={editIncident}
              onReject={rejectIncident}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 px-6 py-4 text-center text-xs text-slate-500 dark:border-slate-800">
        Krisis — Decision-Support Prototype. AI suggestions only; never auto-dispatches.
      </footer>
    </div>
  );
}
