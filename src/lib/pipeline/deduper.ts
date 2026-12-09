import { URGENCY_CONFIG } from "../constants";
import { KNOWN_LOCATIONS } from "../locations";
import type { IncidentCard, UrgencyLevel } from "../types";

function resolveCanonicalKey(location: string): string | null {
  const lower = location.toLowerCase().trim();
  for (const entry of KNOWN_LOCATIONS) {
    if (
      entry.canonicalName.toLowerCase() === lower ||
      entry.aliases.some((alias) => lower.includes(alias))
    ) {
      return entry.canonicalName;
    }
  }
  return null;
}

function tokenizeLocation(location: string): string[] {
  return location
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3);
}

/**
 * Checks whether two explicit non-null location strings refer to the same place.
 */
export function areLocationsEquivalent(locA: string, locB: string): boolean {
  const a = locA.toLowerCase().trim();
  const b = locB.toLowerCase().trim();
  if (!a || !b) return false;

  if (a === b || a.includes(b) || b.includes(a)) {
    return true;
  }

  const canonicalA = resolveCanonicalKey(a);
  const canonicalB = resolveCanonicalKey(b);
  if (canonicalA && canonicalB && canonicalA === canonicalB) {
    return true;
  }

  const tokensA = tokenizeLocation(a);
  const tokensB = tokenizeLocation(b);
  if (tokensA.length === 0 || tokensB.length === 0) return false;

  const setB = new Set(tokensB);
  const overlap = tokensA.filter((t) => setB.has(t));
  const minLen = Math.min(tokensA.length, tokensB.length);
  return overlap.length >= 2 || (minLen === 1 && overlap.length === 1);
}

function pickHigherUrgency(a: UrgencyLevel, b: UrgencyLevel): UrgencyLevel {
  return URGENCY_CONFIG[a].rank <= URGENCY_CONFIG[b].rank ? a : b;
}

function areUrgenciesCompatible(a: UrgencyLevel, b: UrgencyLevel): boolean {
  if (a === b) return true;
  return (
    (a === "Critical" || a === "High") && (b === "Critical" || b === "High")
  );
}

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

  const incomingLoc = incoming.location;

  const matchIndex = existingQueue.findIndex((card) => {
    if (!card.location || card.verificationStatus === "rejected") {
      return false;
    }
    return (
      areLocationsEquivalent(card.location, incomingLoc) &&
      areUrgenciesCompatible(card.urgency, incoming.urgency)
    );
  });

  if (matchIndex === -1) {
    const next = sortQueueByPriority([incoming, ...existingQueue]);
    return { queue: next, mergedIntoId: null };
  }

  const target = existingQueue[matchIndex]!;
  const mergedCard: IncidentCard = {
    ...target,
    urgency: pickHigherUrgency(target.urgency, incoming.urgency),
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
