"use client";

import type { KeyboardEvent } from "react";
import type { WorkspaceTab } from "@/hooks/useTriageDashboard";
import { LOCALE_STRINGS } from "@/lib/constants";
import type { SupportedLocale } from "@/lib/types";

interface WorkspaceTabBarProps {
  locale: SupportedLocale;
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  rankedCount: number;
  verifyCount: number;
  verifiedMapCount: number;
}

const WORKSPACE_ORDER: WorkspaceTab[] = ["intake", "ranked", "verify", "map"];

/**
 * Accessible top-level WAI-ARIA tablist for switching between Intake, Queues, and Verified Map.
 */
export function WorkspaceTabBar({
  locale,
  activeTab,
  onSelectTab,
  rankedCount,
  verifyCount,
  verifiedMapCount,
}: WorkspaceTabBarProps) {
  const strings = LOCALE_STRINGS[locale];

  const handleTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = WORKSPACE_ORDER.indexOf(activeTab);
    if (e.key === "ArrowRight") {
      onSelectTab(WORKSPACE_ORDER[(idx + 1) % WORKSPACE_ORDER.length]!);
    } else if (e.key === "ArrowLeft") {
      onSelectTab(
        WORKSPACE_ORDER[
          (idx - 1 + WORKSPACE_ORDER.length) % WORKSPACE_ORDER.length
        ]!
      );
    }
  };

  return (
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
          aria-selected={activeTab === "intake"}
          aria-controls="panel-intake"
          onClick={() => onSelectTab("intake")}
        >
          {strings.intakeTab}
        </button>

        <button
          id="tab-ranked"
          type="button"
          role="tab"
          aria-selected={activeTab === "ranked"}
          aria-controls="panel-ranked"
          onClick={() => onSelectTab("ranked")}
        >
          <span>{strings.rankedQueueTab}</span>
          <span className="krisis-cnt">{rankedCount}</span>
        </button>

        <button
          id="tab-verify"
          type="button"
          role="tab"
          aria-selected={activeTab === "verify"}
          aria-controls="panel-verify"
          onClick={() => onSelectTab("verify")}
        >
          <span>{strings.verifyTab}</span>
          <span className="krisis-cnt">{verifyCount}</span>
        </button>

        <button
          id="tab-map"
          type="button"
          role="tab"
          aria-selected={activeTab === "map"}
          aria-controls="panel-map"
          onClick={() => onSelectTab("map")}
        >
          <span>{strings.mapHeading}</span>
          <span className="krisis-cnt">{verifiedMapCount}</span>
        </button>
      </div>
    </nav>
  );
}
