import "server-only";
import { logger } from "@navikt/next-logger";
import type { Instrumentation } from "next";

/** Logs the route pattern, never the concrete path, headers or body. */
export function logRequestError(
  ...[error, request, context]: Parameters<Instrumentation.onRequestError>
) {
  logger.error(
    {
      error_name: error instanceof Error ? error.name : typeof error,
      error_message: error instanceof Error ? error.message : String(error),
      digest: getDigest(error),
      route_path: context.routePath,
      router_kind: context.routerKind,
      route_type: context.routeType,
      method: request.method,
    },
    "Unhandled server request error",
  );
}

function getDigest(error: unknown): string | undefined {
  return typeof error === "object" && error !== null && "digest" in error
    ? String(error.digest)
    : undefined;
}
