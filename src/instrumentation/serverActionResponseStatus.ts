/** Next throws on a non-RSC response before the body is read, so the
 * resource timing entry may arrive shortly after the rejection. */
export const RESPONSE_STATUS_WAIT_MS = 1000;

let callsStarted = 0;
let callsInFlight = 0;

export interface ServerActionResponseStatusTracking {
  /** Call when the action has failed. */
  readResponseStatus(): Promise<number | undefined>;
  /** Call when the action has settled, also after a failure. */
  settle(): void;
}

/**
 * Call right before a server action. `readResponseStatus` gives the HTTP
 * status of the POST Next sent to the current page between the start and the
 * failure, or `undefined` when the browser hides it (Safari and opaque
 * responses report 0), when it is not exactly one request, or when another
 * call ran at the same time. Best effort: resource timing shows neither the
 * method nor which call a request belongs to.
 */
export function trackServerActionResponseStatus(): ServerActionResponseStatusTracking {
  const callNumber = ++callsStarted;
  const overlappedAtStart = callsInFlight > 0;
  callsInFlight++;
  const startedAt = performance.now();
  const pathname = window.location.pathname;
  let settled = false;

  return {
    async readResponseStatus() {
      const failedAt = performance.now();
      if (overlappedAtStart || callsStarted !== callNumber) return undefined;
      await new Promise((resolve) =>
        setTimeout(resolve, RESPONSE_STATUS_WAIT_MS),
      );
      const requests = performance
        .getEntriesByType("resource")
        .filter((entry) =>
          isActionRequest(entry, pathname, { startedAt, failedAt }),
        );
      const status = requests.length === 1 ? requests[0].responseStatus : 0;
      return status > 0 ? status : undefined;
    },
    settle() {
      if (settled) return;
      settled = true;
      callsInFlight--;
    },
  };
}

function isActionRequest(
  entry: PerformanceEntry,
  pathname: string,
  { startedAt, failedAt }: { startedAt: number; failedAt: number },
): entry is PerformanceResourceTiming {
  // A request in the same clock tick as the start or the failure could be an
  // earlier or a later call's.
  if (entry.startTime <= startedAt || entry.startTime >= failedAt) return false;
  if (!("initiatorType" in entry)) return false;
  if (entry.initiatorType !== "fetch") return false;
  try {
    const url = new URL(entry.name, window.location.href);
    // RSC navigations and prefetches to the same page carry `_rsc`.
    return (
      url.origin === window.location.origin &&
      url.pathname === pathname &&
      !url.searchParams.has("_rsc")
    );
  } catch {
    return false;
  }
}
