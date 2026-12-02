import { UnrecognizedActionError } from "next/dist/client/components/unrecognized-action-error";
import { notFound, redirect } from "next/navigation";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { RuntimeErrorOperation } from "@/common/runtimeErrorEvent";
import { FrontendErrorType } from "@/server/actions/FrontendErrorTypeEnum";
import { callServerAction } from "./callServerAction";

const { getBrowserObservability, pushError } = vi.hoisted(() => ({
  getBrowserObservability: vi.fn(),
  pushError: vi.fn(),
}));

vi.mock("@/instrumentation/browser", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/instrumentation/browser")>()),
  getBrowserObservability,
}));

vi.mock("@/instrumentation/serverActionResponseStatus", () => ({
  trackServerActionResponseStatus: () => ({
    readResponseStatus: async () => 403,
    settle: () => {},
  }),
}));

const ACTION = RuntimeErrorOperation.OPPFOLGINGSPLAN_FERDIGSTILLING;
const LEDER_ID = "11111111-1111-4111-8111-111111111111";
const PERSONAL_TEXT = "Ola Nordmann 12345678901";
const TRANSPORT_ERROR = {
  error: { type: FrontendErrorType.SERVER_ACTION_TRANSPORT_ERROR },
  result: null,
};

describe("callServerAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getBrowserObservability.mockReturnValue({ api: { pushError } });
  });

  afterEach(() => {
    window.history.replaceState(null, "", "/");
  });

  test("returns a transport error for a non-RSC response and reports bounded context from where the call started", async () => {
    window.history.replaceState(null, "", `/${LEDER_ID}/ny-plan`);
    const payload = { content: PERSONAL_TEXT };

    const result = await callServerAction(
      ACTION,
      async (_payload: typeof payload) => {
        window.history.replaceState(null, "", "/");
        throw new Error("An unexpected response was received from the server.");
      },
      payload,
    );

    expect.soft(result).toEqual(TRANSPORT_ERROR);
    await vi.waitFor(() =>
      expect(pushError).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          message:
            "Server action failed: oppfolgingsplan_ferdigstilling (unexpected_response)",
        }),
        {
          type: "server_action_failed",
          skipDedupe: true,
          context: {
            action: ACTION,
            route_id: "/syk/oppfolgingsplan/{narmesteLederId}/ny-plan",
            http_status: "403",
            payload_bytes: String(
              new TextEncoder().encode(JSON.stringify([payload])).length,
            ),
            online: "true",
            error_kind: "unexpected_response",
            error_name: "Error",
            error_message:
              "An unexpected response was received from the server.",
          },
        },
      ),
    );
  });

  test("never sends response text or unknown error names", async () => {
    await callServerAction(ACTION, async () => {
      const error = new Error(`Fant ikke planen til ${PERSONAL_TEXT}`);
      error.name = "OlaNordmannError";
      throw error;
    });

    await vi.waitFor(() => expect(pushError).toHaveBeenCalledOnce());
    expect.soft(pushError.mock.calls[0][1].context).toMatchObject({
      error_name: "other",
      error_message: "other",
    });
    expect.soft(JSON.stringify(pushError.mock.calls)).not.toContain("Ola");
  });

  test("returns a transport error for a network failure", async () => {
    const result = await callServerAction(ACTION, async () => {
      throw new TypeError("Failed to fetch");
    });

    expect.soft(result).toEqual(TRANSPORT_ERROR);
    await vi.waitFor(() =>
      expect(pushError.mock.calls[0]?.[1].context.error_kind).toBe("network"),
    );
  });

  test.each([
    [
      "an error thrown on the server",
      Object.assign(
        new Error("An error occurred in the Server Components render."),
        { digest: "1234567" },
      ),
      { error_kind: "server_error", digest: "1234567" },
    ],
    [
      "an unknown action ID",
      new UnrecognizedActionError("Server Action was not found"),
      { error_kind: "unrecognized_action" },
    ],
  ])(
    "reports and rethrows %s, so the error page shows as before",
    async (_, error, context) => {
      await expect(
        callServerAction(ACTION, async () => {
          throw error;
        }),
      ).rejects.toBe(error);

      await vi.waitFor(() =>
        expect(pushError.mock.calls[0]?.[1].context).toMatchObject(context),
      );
    },
  );

  test.each([
    ["redirect", () => redirect("/ny-plan")],
    ["notFound", () => notFound()],
  ])("passes %s through without reporting", async (_, throwControlFlow) => {
    await expect(
      callServerAction(ACTION, async () => {
        throwControlFlow();
      }),
    ).rejects.toHaveProperty("digest", expect.stringMatching(/^NEXT_/));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(pushError).not.toHaveBeenCalled();
  });

  test("contains a telemetry failure, so it never becomes an unhandled error", async () => {
    pushError.mockImplementationOnce(() => {
      throw new Error("Faro failed");
    });

    await callServerAction(ACTION, async () => {
      throw new TypeError("Failed to fetch");
    });

    // Vitest fails the run on an unhandled rejection from the reporting.
    await vi.waitFor(() => expect(pushError).toHaveBeenCalledOnce());
  });
});
