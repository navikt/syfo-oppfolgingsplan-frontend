import type { RuntimeErrorOperation } from "@/common/runtimeErrorEvent";
import { getBrowserObservability } from "./browser";

export const SERVER_ACTION_FAILED_ERROR_TYPE = "server_action_failed";

/** Fixed texts from Next, React and browsers. Any other message can come from
 * a response body and is never sent. */
const KNOWN_ERROR_MESSAGES = [
  "An unexpected response was received from the server.",
  "An error occurred in the Server Components render.",
  "Connection closed.",
  "Failed to fetch",
  "NetworkError when attempting to fetch resource.",
  "Load failed",
] as const;

export type ServerActionErrorKind =
  /** The fetch rejected, e.g. offline or a dropped connection. */
  | "network"
  /** The server did not know the action ID, e.g. after a deploy. */
  | "unrecognized_action"
  /** The action threw on the server. `digest` links to the server log. */
  | "server_error"
  /** Any other failure, e.g. a non-RSC response from a proxy (403, 413, 502). */
  | "unexpected_response";

export interface ServerActionFailure {
  action: RuntimeErrorOperation;
  routeId: string;
  errorKind: ServerActionErrorKind;
  errorName: string;
  error: unknown;
  digest: string | undefined;
  httpStatus: number | undefined;
  payloadBytes: number | undefined;
}

/**
 * Sends one Faro error per failed server action call. Only bounded technical
 * context is included: never action arguments, plan text, names or IDs.
 */
export function recordServerActionFailure(failure: ServerActionFailure): void {
  try {
    const error = new Error(
      `Server action failed: ${failure.action} (${failure.errorKind})`,
    );
    error.name = "ServerActionError";

    getBrowserObservability()?.api.pushError(error, {
      type: SERVER_ACTION_FAILED_ERROR_TYPE,
      skipDedupe: true,
      context: {
        action: failure.action,
        route_id: failure.routeId,
        http_status: formatOptionalNumber(failure.httpStatus),
        payload_bytes: formatOptionalNumber(failure.payloadBytes),
        online: String(navigator.onLine),
        error_kind: failure.errorKind,
        error_name: failure.errorName,
        error_message: getKnownErrorMessage(failure.error),
        ...(failure.digest ? { digest: failure.digest } : {}),
      },
    });
  } catch {
    // Telemetry must not interrupt the user's action.
  }
}

function getKnownErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) return "other";
  return (
    KNOWN_ERROR_MESSAGES.find((known) => error.message.startsWith(known)) ??
    "other"
  );
}

function formatOptionalNumber(value: number | undefined): string {
  return value === undefined ? "unknown" : String(value);
}
