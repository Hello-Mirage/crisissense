export const DEFAULT_TIMEOUT_MS = 25_000;

/**
 * Extracts a safe, human-readable error message from an unknown thrown value.
 */
export function getErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    return err.message;
  }
  if (typeof err === "string") {
    return err;
  }
  return "An unexpected error occurred";
}

/**
 * Fetches JSON with an AbortController timeout and guaranteed timer cleanup.
 */
export async function fetchJsonWithTimeout<T>(
  url: string,
  init: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<T> {
  const controller = new AbortController();
  const timerId = setTimeout(() => {
    controller.abort(new Error(`Request timed out after ${timeoutMs}ms`));
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
    });

    if (!response.ok) {
      const safeUrl = url.split("?")[0] ?? url;
      throw new Error(`HTTP ${response.status} from ${safeUrl}`);
    }

    return (await response.json()) as T;
  } finally {
    clearTimeout(timerId);
  }
}
