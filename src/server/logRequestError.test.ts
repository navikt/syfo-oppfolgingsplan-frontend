import { logger } from "@navikt/next-logger";
import { beforeEach, expect, test, vi } from "vitest";
import { logRequestError } from "./logRequestError";

vi.mock("@navikt/next-logger", () => ({ logger: { error: vi.fn() } }));

const ACTION_CONTEXT = {
  routerKind: "App Router",
  routePath: "/[narmesteLederId]/ny-plan",
  routeType: "action",
  revalidateReason: undefined,
} as const;

beforeEach(() => {
  vi.clearAllMocks();
});

test("logs route and digest, but not the path, headers or message", () => {
  const error = Object.assign(new Error("Fant ikke Ola Nordmann 12345678901"), {
    digest: "1234567",
  });

  logRequestError(
    error,
    {
      path: "/syk/oppfolgingsplan/11111111-1111-4111-8111-111111111111/ny-plan",
      method: "POST",
      headers: {
        "next-action": "408668fff110a48e34be3dad1b238ab1fd2ec6e42c",
        cookie: "selvbetjening-idtoken=hemmelig",
      },
    },
    ACTION_CONTEXT,
  );

  expect(logger.error).toHaveBeenCalledExactlyOnceWith(
    {
      event_type: "server_request_failed",
      operation: "server_request",
      route_path: "/[narmesteLederId]/ny-plan",
      route_type: "action",
      render_source: undefined,
      method: "POST",
      digest: "1234567",
      error_name: "Error",
    },
    "Server request failed",
  );
});

test("replaces client-controlled and unknown values", () => {
  const error = Object.assign(new Error("boom"), {
    name: "OlaNordmannError",
    digest: "12345678901",
  });

  logRequestError(
    error,
    { path: "/", method: "OLA", headers: {} },
    ACTION_CONTEXT,
  );

  expect(logger.error).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      method: "other",
      digest: undefined,
      error_name: "other",
    }),
    "Server request failed",
  );
});
