import { logger } from "@navikt/next-logger";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  getRuntimeErrorOperation,
  RuntimeErrorEvent,
} from "@/common/runtimeErrorEvent";
import type { OppfolgingsplanFormUtfyllt } from "@/schema/oppfolgingsplanForm/formValidationSchemas";
import { ferdigstillPlanServerAction } from "../ferdigstillPlan";

const tokenXFetchUpdateMock = vi.hoisted(() => vi.fn());

vi.mock("@navikt/next-logger", () => ({
  logger: { error: vi.fn(), info: vi.fn() },
}));

vi.mock("@/env-variables/envHelpers", () => ({
  isLocalOrDemo: false,
}));
vi.mock("@/common/backend-endpoints", () => ({
  getEndpointOppfolgingsplanerForAG: () =>
    "http://oppfolgingsplan-backend/api/v1/oppfolgingsplaner",
}));
vi.mock("@/server/tokenXFetch/tokenXFetchUpdate", () => ({
  tokenXFetchUpdate: tokenXFetchUpdateMock,
}));
vi.mock("next/navigation", () => ({
  // Like Next, redirect() ends the action by throwing.
  redirect: vi.fn((href: string) => {
    throw new Error(`NEXT_REDIRECT ${href}`);
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const loggerErrorMock = vi.mocked(logger.error);

const formValues: OppfolgingsplanFormUtfyllt = {
  typiskArbeidshverdag: "Kontorarbeid med møter",
  arbeidsoppgaverSomKanUtfores: "Skrivearbeid og telefonmøter",
  arbeidsoppgaverSomIkkeKanUtfores: "Tunge løft",
  tidligereTilrettelegging: "Ergonomisk utstyr",
  tilretteleggingFremover: "Hjemmekontor to dager i uken",
  annenTilrettelegging: "Fleksibel arbeidstid",
  hvordanFolgeOpp: "Ukentlige oppfølgingsmøter",
  evalueringsDato: "2026-10-15",
  harDenAnsatteMedvirket: "ja",
  denAnsatteHarIkkeMedvirketBegrunnelse: "",
};

describe("ferdigstillPlanServerAction evalueringspåminnelse", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-01T12:00:00"));
    vi.clearAllMocks();
    tokenXFetchUpdateMock.mockReset();
    tokenXFetchUpdateMock.mockResolvedValue({ error: null });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test.each([
    ["Ja", true],
    ["Nei", false],
  ] as const)("sender valgt %s i FormSnapshot", async (_label, value) => {
    await expect(
      ferdigstillPlanServerAction("narmeste-leder-id", {
        formValues,
        evalueringsDatoIsoString: formValues.evalueringsDato,
        includeIkkeMedvirketBegrunnelseFieldInFormSnapshot: false,
        evalueringPaaminnelse: value,
      }),
    ).rejects.toThrow("NEXT_REDIRECT");

    expect(tokenXFetchUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        requestBody: expect.objectContaining({
          evalueringPaaminnelse: value,
        }),
      }),
    );
  });

  // Regression for #1206: after a deploy, Next reloads the redirect target
  // instead of the current page only when the server redirects.
  test("redirects from the server to active plan with receipt after saving", async () => {
    await expect(
      ferdigstillPlanServerAction("narmeste-leder-id", {
        formValues,
        evalueringsDatoIsoString: formValues.evalueringsDato,
        includeIkkeMedvirketBegrunnelseFieldInFormSnapshot: false,
        evalueringPaaminnelse: false,
      }),
    ).rejects.toThrow("NEXT_REDIRECT");

    expect(redirect).toHaveBeenCalledExactlyOnceWith(
      "/narmeste-leder-id/aktiv-plan?nyligOpprettet=true",
    );
    expect(revalidatePath).toHaveBeenCalledWith("/narmeste-leder-id");
  });

  test("stops before backend and logs a bounded error with invalid leader-ID", async () => {
    const result = await ferdigstillPlanServerAction("   ", {
      formValues,
      evalueringsDatoIsoString: formValues.evalueringsDato,
      includeIkkeMedvirketBegrunnelseFieldInFormSnapshot: false,
      evalueringPaaminnelse: true,
    });

    expect(result).toEqual({
      error: { type: "SERVER_ACTION_INPUT_VALIDATION_ERROR" },
    });
    expect(tokenXFetchUpdateMock).not.toHaveBeenCalled();
    expect(logger.info).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(loggerErrorMock).toHaveBeenCalledOnce();
    expect(loggerErrorMock).toHaveBeenCalledWith(
      {
        event_type: RuntimeErrorEvent.OPPFOLGINGSPLAN_FERDIGSTILLING_FAILED,
        operation: getRuntimeErrorOperation(
          RuntimeErrorEvent.OPPFOLGINGSPLAN_FERDIGSTILLING_FAILED,
        ),
        error_code: "SERVER_ACTION_INPUT_VALIDATION_ERROR",
        validation_target: "narmeste_leder_id",
      },
      "Server action input validation failed",
    );
  });

  test("returns a backend error without signalling success or invalidating pages", async () => {
    const failure = { error: { type: "FETCH_NETWORK_ERROR" } };
    tokenXFetchUpdateMock.mockResolvedValue(failure);
    await expect(
      ferdigstillPlanServerAction("leader", {
        formValues,
        evalueringsDatoIsoString: formValues.evalueringsDato,
        includeIkkeMedvirketBegrunnelseFieldInFormSnapshot: false,
        evalueringPaaminnelse: false,
      }),
    ).resolves.toEqual(failure);
    expect(logger.info).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  test("logs a safe Zod-diagnostic without rejected payload", async () => {
    await ferdigstillPlanServerAction("narmeste-leder-id", {
      formValues,
      evalueringsDatoIsoString: "12345678901-sensitive-canary",
      includeIkkeMedvirketBegrunnelseFieldInFormSnapshot: false,
      evalueringPaaminnelse: true,
    });

    expect(tokenXFetchUpdateMock).not.toHaveBeenCalled();
    expect(loggerErrorMock).toHaveBeenCalledOnce();
    expect(loggerErrorMock).toHaveBeenCalledWith(
      expect.objectContaining({
        validation_target: "payload",
        validation_issues: expect.arrayContaining([
          expect.objectContaining({ path: "evalueringsDatoIsoString" }),
        ]),
        validation_issue_count: 1,
      }),
      "Server action input validation failed",
    );
    expect(JSON.stringify(loggerErrorMock.mock.calls[0])).not.toContain(
      "12345678901-sensitive-canary",
    );
  });
});
