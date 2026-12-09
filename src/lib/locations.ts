export interface KnownLocationEntry {
  canonicalName: string;
  aliases: string[];
  lat: number;
  lng: number;
}

export const KNOWN_LOCATIONS: KnownLocationEntry[] = [
  {
    canonicalName: "Salt Lake Sector V, Kolkata",
    aliases: ["salt lake", "sector v", "sector 5", "bidhannagar"],
    lat: 22.5726,
    lng: 88.4339,
  },
  {
    canonicalName: "Howrah Station Area",
    aliases: ["howrah", "howrah bridge", "howrah station"],
    lat: 22.5839,
    lng: 88.3426,
  },
  {
    canonicalName: "Sundarbans Gosaba",
    aliases: ["gosaba", "sundarbans", "sundarban"],
    lat: 22.1652,
    lng: 88.7979,
  },
  {
    canonicalName: "Digha Coastal Belt",
    aliases: ["digha", "new digha", "old digha"],
    lat: 21.6266,
    lng: 87.5074,
  },
  {
    canonicalName: "Park Circus, Kolkata",
    aliases: ["park circus", "ballygunge"],
    lat: 22.5431,
    lng: 88.3665,
  },
  {
    canonicalName: "Patna Gandhi Maidan",
    aliases: ["patna", "gandhi maidan", "kankarbagh"],
    lat: 25.6194,
    lng: 85.1414,
  },
  {
    canonicalName: "Guwahati Dispur",
    aliases: ["guwahati", "dispur", "zoo road"],
    lat: 26.1445,
    lng: 91.7362,
  },
  {
    canonicalName: "Siliguri Junction",
    aliases: ["siliguri", "sebok road"],
    lat: 26.7271,
    lng: 88.3953,
  },
];

/**
 * Resolves coordinates ONLY when an explicit, verified location string matches a known place.
 * Returns null if location is null or cannot be matched without guessing.
 */
export function resolveVerifiedCoordinates(
  location: string | null
): { lat: number; lng: number } | null {
  if (!location) {
    return null;
  }
  const normalized = location.toLowerCase().trim();
  if (!normalized) {
    return null;
  }

  for (const entry of KNOWN_LOCATIONS) {
    if (
      entry.canonicalName.toLowerCase() === normalized ||
      entry.aliases.some((alias) => normalized.includes(alias))
    ) {
      return { lat: entry.lat, lng: entry.lng };
    }
  }
  return null;
}

/**
 * Extracts an explicit location name from raw text for deterministic fallback and grounding checks.
 */
export function findExplicitLocationInText(text: string): string | null {
  const lower = text.toLowerCase();
  for (const entry of KNOWN_LOCATIONS) {
    if (entry.aliases.some((alias) => lower.includes(alias))) {
      return entry.canonicalName;
    }
  }
  return null;
}
