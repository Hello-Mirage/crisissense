import type { ExtractedReport, UrgencyLevel } from "../types";

/**
 * Planner Agent: generates priority-ordered team and resource suggestions (suggestions only, never auto-dispatch).
 */
export function planSuggestedTeams(
  extracted: ExtractedReport,
  urgency: UrgencyLevel,
  isPrankOrSuspicious: boolean
): string[] {
  if (isPrankOrSuspicious) {
    return ["Operator Verification Desk (Hold Dispatch)"];
  }

  const teams: string[] = [];
  const resourcesLower = extracted.resourcesNeeded.join(" ").toLowerCase();

  if (
    urgency === "Critical" ||
    resourcesLower.includes("boat") ||
    resourcesLower.includes("rescue")
  ) {
    teams.push("1. NDRF Swift-Water / Rescue Boat Unit");
  }

  if (extracted.injuries || resourcesLower.includes("medical") || resourcesLower.includes("ambulance")) {
    teams.push(`${teams.length + 1}. 108 Medical & Trauma Ambulance`);
  }

  if (resourcesLower.includes("food") || resourcesLower.includes("water")) {
    teams.push(`${teams.length + 1}. Municipal Relief & Drinking Water Van`);
  }

  if (resourcesLower.includes("power") || resourcesLower.includes("generator")) {
    teams.push(`${teams.length + 1}. Utility & Emergency Generator Crew`);
  }

  if (teams.length === 0) {
    teams.push("1. Local Control Room Field Scout");
  }

  return teams;
}
