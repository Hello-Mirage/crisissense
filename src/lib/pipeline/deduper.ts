import { URGENCY_CONFIG } from "../constants";
import type { IncidentCard } from "../types";

/**
 * Deduper Agent: merges duplicate reports of the same incident ONLY when location evidence is present.
 * Never merges reports with null location.
 */
export function mergeIncidentIntoQueue(
  existingQueue: IncidentCard[],
  incoming: IncidentCard
): { queue: IncidentCard[]; mergedIntoId: string | null } {
  if (!incoming.location) {
    const next = sortQueueByPriority([incoming, ...existingQueue]);
    return { queue: next, mergedIntoId: null };
  }

  const incomingLoc = incoming.location.toLowerCase().trim();

  const matchIndex = existingQueue.findIndex((card) => {
    if (!card.location || card.verificationStatus === "rejected") {
      return false;
    }
    const existingLoc = card.location.toLowerCase().trim();
    const sameLocation =
      existingLoc === incomingLoc ||
      existingLoc.includes(incomingLoc) ||
      incomingLoc.includes(existingLoc);

    return sameLocation && card.urgency === incoming.urgency;
  });

  if (matchIndex === -1) {
    const next = sortQueueByPriority([incoming, ...existingQueue]);
    return { queue: next, mergedIntoId: null };
  }

  const target = existingQueue[matchIndex]!;
  const mergedCard: IncidentCard = {
    ...target,
    duplicateCount: target.duplicateCount + 1,
    mergedReportIds: [...target.mergedReportIds, incoming.id],
    mergedMessages: [...(target.mergedMessages ?? []), incoming.maskedMessage],
    peopleCount:
      target.peopleCount !== null && incoming.peopleCount !== null
        ? Math.max(target.peopleCount, incoming.peopleCount)
        : target.peopleCount ?? incoming.peopleCount,
    resourcesNeeded: Array.from(
      new Set([...target.resourcesNeeded, ...incoming.resourcesNeeded])
    ),
  };

  const updated = existingQueue.map((card, idx) =>
    idx === matchIndex ? mergedCard : card
  );

  return {
    queue: sortQueueByPriority(updated),
    mergedIntoId: target.id,
  };
}

/**
 * Sorts incident cards by urgency rank (Critical -> Low), then newest first.
 */
export function sortQueueByPriority(cards: IncidentCard[]): IncidentCard[] {
  return [...cards].sort((a, b) => {
    const rankDiff =
      URGENCY_CONFIG[a.urgency].rank - URGENCY_CONFIG[b.urgency].rank;
    if (rankDiff !== 0) {
      return rankDiff;
    }
    return b.createdAtIso.localeCompare(a.createdAtIso);
  });
}
