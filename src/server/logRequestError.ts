import "server-only";
import { logger } from "@navikt/next-logger";
import type { Instrumentation } from "next";
import {
  getRuntimeErrorOperation,
  RuntimeErrorEvent,
} from "@/common/runtimeErrorEvent";
import { getSafeErrorDigest, getSafeErrorName } from "@/common/safeErrorFields";

const HTTP_METHODS = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"]);

/**
 * Logs bounded context for errors Next reports from rendering and server
 * actions. Next logs the error itself; `digest` links the two lines and the
 * browser's Faro event, which names the action. The request path, headers
 * (including the client-set action ID) and the error message are left out,
 * as they can contain IDs or personal data.
 */
export const logRequestError: Instrumentation.onRequestError = (
  error,
  request,
  context,
) => {
  logger.error(
    {
      event_type: RuntimeErrorEvent.SERVER_REQUEST_FAILED,
      operation: getRuntimeErrorOperation(
        RuntimeErrorEvent.SERVER_REQUEST_FAILED,
      ),
      route_path: context.routePath,
      route_type: context.routeType,
      render_source: context.renderSource,
      method: HTTP_METHODS.has(request.method) ? request.method : "other",
      digest: getSafeErrorDigest(error),
      error_name: getSafeErrorName(error),
    },
    "Server request failed",
  );
};
