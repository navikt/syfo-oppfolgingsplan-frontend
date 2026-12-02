import { getSafeErrorDigest, getSafeErrorName } from "@/common/safeErrorFields";
import { getBrowserObservability, normalizeBrowserPath } from "./browser";

/**
 * Marks that a user saw the error page. React's console.error capture already
 * reports the error itself, so this is an event and not a second error. The
 * digest links it to the server log for errors thrown on the server.
 */
export function recordErrorBoundary(error: Error & { digest?: string }): void {
  try {
    getBrowserObservability()?.api.pushEvent(
      "error_boundary",
      {
        route_id: normalizeBrowserPath(window.location.pathname),
        error_name: getSafeErrorName(error),
        digest: getSafeErrorDigest(error) ?? "none",
      },
      "oppfolgingsplan",
      { skipDedupe: true },
    );
  } catch {
    // Telemetry must not break the error page.
  }
}
