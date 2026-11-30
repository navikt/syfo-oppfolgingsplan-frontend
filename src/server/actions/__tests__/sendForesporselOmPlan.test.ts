import { beforeEach, describe, expect, test, vi } from "vitest";
import { FrontendErrorType } from "../FrontendErrorTypeEnum";

const tokenXFetchUpdateMock = vi.hoisted(() => vi.fn());
const refreshMock = vi.hoisted(() => vi.fn());

vi.mock("next/cache", () => ({
  refresh: refreshMock,
}));

vi.mock("@navikt/next-logger", () => ({
  logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
}));

vi.mock("@/env-variables/envHelpers", async () => {
  const actual = await vi.importActual<
    typeof import("@/env-variables/envHelpers")
  >("@/env-variables/envHelpers");

  return {
    ...actual,
    isLocalOrDemo: false,
  };
});

vi.mock("@/env-variables/serverEnv", () => ({
  getServerEnv: () => ({
    SYFO_OPPFOLGINGSPLAN_BACKEND_HOST: "http://backend",
  }),
}));

vi.mock("@/server/tokenXFetch/tokenXFetchUpdate", () => ({
  tokenXFetchUpdate: tokenXFetchUpdateMock,
}));

const { sendForesporselOmPlanServerAction } = await import(
  "../sendForesporselOmPlan"
);

describe("sendForesporselOmPlanServerAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("POSTer orgnummeret med tidsfrist og refresher oversikten ved suksess", async () => {
    tokenXFetchUpdateMock.mockResolvedValue({ error: null });

    const result = await sendForesporselOmPlanServerAction("123456789");

    expect(tokenXFetchUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        method: "POST",
        endpoint:
          "http://backend/api/v1/sykmeldt/oppfolgingsplaner/foresporsel",
        requestBody: { organisasjonsnummer: "123456789" },
        signal: expect.any(AbortSignal),
      }),
    );
    expect(refreshMock).toHaveBeenCalled();
    expect(result).toEqual({ error: null });
  });

  test("returnerer bare feiltypen og refresher ikke når backend avviser", async () => {
    tokenXFetchUpdateMock.mockResolvedValue({
      error: {
        type: FrontendErrorType.FETCH_UNKNOWN_ERROR_RESPONSE,
        message: "Intern feilmelding fra backend",
      },
    });

    const result = await sendForesporselOmPlanServerAction("123456789");

    expect(result).toEqual({
      error: { type: FrontendErrorType.FETCH_UNKNOWN_ERROR_RESPONSE },
    });
    expect(refreshMock).not.toHaveBeenCalled();
  });

  test.each(["12345678", "12345678a"])(
    "stopper ugyldig orgnummer %j før backend",
    async (organisasjonsnummer) => {
      const result =
        await sendForesporselOmPlanServerAction(organisasjonsnummer);

      expect(result).toEqual({
        error: { type: FrontendErrorType.SERVER_ACTION_INPUT_VALIDATION_ERROR },
      });
      expect(tokenXFetchUpdateMock).not.toHaveBeenCalled();
      expect(refreshMock).not.toHaveBeenCalled();
    },
  );
});
