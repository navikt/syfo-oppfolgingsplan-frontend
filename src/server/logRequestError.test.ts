import { logger } from "@navikt/next-logger";
import { expect, test, vi } from "vitest";
import { logRequestError } from "./logRequestError";

vi.mock("@navikt/next-logger", () => ({
  logger: { error: vi.fn() },
}));

test("logs the route pattern and error details without request path or headers", () => {
  const error = Object.assign(new TypeError("fetch failed"), {
    digest: "123456789",
  });

  logRequestError(
    error,
    {
      path: "/9b1d2c3e-4f5a-4b6c-8d7e-0f1a2b3c4d5e/ny-plan?fnr=12345678901",
      method: "POST",
      headers: { cookie: "selvbetjening-idtoken=secret" },
    },
    {
      routerKind: "App Router",
      routePath: "/[narmesteLederId]/ny-plan",
      routeType: "action",
      renderSource: undefined,
      revalidateReason: undefined,
    },
  );

  expect(logger.error).toHaveBeenCalledExactlyOnceWith(
    {
      error_name: "TypeError",
      error_message: "fetch failed",
      digest: "123456789",
      route_path: "/[narmesteLederId]/ny-plan",
      router_kind: "App Router",
      route_type: "action",
      method: "POST",
    },
    "Unhandled server request error",
  );
});
