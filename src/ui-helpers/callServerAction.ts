import {
  unstable_isUnrecognizedActionError,
  unstable_rethrow,
} from "next/navigation";
import type { RuntimeErrorOperation } from "@/common/runtimeErrorEvent";
import { getSafeErrorDigest, getSafeErrorName } from "@/common/safeErrorFields";
import { normalizeBrowserPath } from "@/instrumentation/browser";
import { trackServerActionResponseStatus } from "@/instrumentation/serverActionResponseStatus";
import {
  recordServerActionFailure,
  type ServerActionErrorKind,
} from "@/instrumentation/serverActionTelemetry";
import { FrontendErrorType } from "@/server/actions/FrontendErrorTypeEnum";
import type {
  FetchResultError,
  FetchUpdateResult,
} from "@/server/tokenXFetch/FetchResult";

export type ServerActionCallResult<T> =
  | { error: null; result: T }
  | { error: FetchResultError; result: null };

/** Failures where the request may never have reached our code. Others keep
 * their previous behaviour and reach the error boundary after reporting. */
const TRANSPORT_ERROR_KINDS: ReadonlySet<ServerActionErrorKind> = new Set([
  "network",
  "unexpected_response",
]);

/**
 * Calls a server action from the client and reports any failure to Faro.
 * A transport failure, such as a non-RSC response from a proxy or a network
 * error, is returned as `SERVER_ACTION_TRANSPORT_ERROR` so the page can show
 * it. Errors thrown on the server and unknown action IDs are rethrown, as are
 * Next's control-flow errors (redirect, notFound), which are not reported.
 */
export async function callServerAction<Args extends unknown[], T>(
  action: RuntimeErrorOperation,
  serverAction: (...args: Args) => Promise<T>,
  ...args: Args
): Promise<ServerActionCallResult<T>> {
  const routeId = normalizeBrowserPath(window.location.pathname);
  const statusTracking = trackServerActionResponseStatus();

  try {
    return { error: null, result: await serverAction(...args) };
  } catch (error) {
    unstable_rethrow(error);

    const errorKind = getServerActionErrorKind(error);
    const payloadBytes = getPayloadBytes(args);
    void statusTracking.readResponseStatus().then((httpStatus) =>
      recordServerActionFailure({
        action,
        routeId,
        errorKind,
        errorName: getSafeErrorName(error),
        error,
        digest: getSafeErrorDigest(error),
        httpStatus,
        payloadBytes,
      }),
    );

    if (!TRANSPORT_ERROR_KINDS.has(errorKind)) throw error;

    return {
      error: { type: FrontendErrorType.SERVER_ACTION_TRANSPORT_ERROR },
      result: null,
    };
  } finally {
    statusTracking.settle();
  }
}

/** `callServerAction` for actions that already return `FetchUpdateResult`. */
export async function callFetchUpdateServerAction<Args extends unknown[]>(
  action: RuntimeErrorOperation,
  serverAction: (...args: Args) => Promise<FetchUpdateResult>,
  ...args: Args
): Promise<FetchUpdateResult> {
  const call = await callServerAction(action, serverAction, ...args);
  return call.error === null ? call.result : { error: call.error };
}

function getServerActionErrorKind(error: unknown): ServerActionErrorKind {
  if (unstable_isUnrecognizedActionError(error)) return "unrecognized_action";
  if (getSafeErrorDigest(error) !== undefined) return "server_error";
  // fetch rejects with a TypeError when the request never got a response.
  if (error instanceof TypeError) return "network";
  return "unexpected_response";
}

/** Approximates the request size; React serialises arguments differently. */
function getPayloadBytes(args: unknown[]): number | undefined {
  try {
    return new TextEncoder().encode(JSON.stringify(args)).length;
  } catch {
    return undefined;
  }
}
