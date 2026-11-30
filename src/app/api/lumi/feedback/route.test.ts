import type { LumiSurveyTransportPayload } from "@navikt/lumi-survey";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  unntakSurvey,
  unntakSurveyId,
} from "@/components/LumiSurvey/unntakSurvey";
import {
  IdPortenTokenValidationError,
  TokenXExchangeError,
} from "@/server/auth/authError";
import { validateAndGetIdPortenToken } from "@/server/auth/idPortenToken";
import {
  exchangeIdPortenTokenForTokenXOboToken,
  TokenXTargetApi,
} from "@/server/auth/tokenXExchange";
import { POST } from "./route";

const env = vi.hoisted(() => ({ isLocalOrDemo: false }));

vi.mock("@navikt/next-logger", () => ({ logger: { error: vi.fn() } }));
vi.mock("@/env-variables/envHelpers", () => env);
vi.mock("@/env-variables/serverEnv", () => ({
  getServerEnv: () => ({ LUMI_API_HOST: "http://lumi-api.team-esyfo" }),
}));
vi.mock("@/server/auth/idPortenToken", () => ({
  validateAndGetIdPortenToken: vi.fn(),
}));
vi.mock("@/server/auth/tokenXExchange", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/server/auth/tokenXExchange")>()),
  exchangeIdPortenTokenForTokenXOboToken: vi.fn(),
}));

const feedback = {
  schemaVersion: 2,
  surveyId: unntakSurveyId,
  surveyType: "custom",
  submittedAt: "2026-11-30T10:00:00.000Z",
  deduplicationKey: "lumi-test-123",
  definition: {
    surveyType: "custom",
    fields: [{ fieldId: "sporsmal", fieldType: "TEXT" }],
  },
  answers: [
    {
      fieldId: "sporsmal",
      fieldType: "TEXT",
      question: { label: unntakSurvey.pages[0].questions[0].prompt },
      value: { type: "text", text: "Beskjeden var tydelig." },
    },
  ],
} satisfies LumiSurveyTransportPayload;

function feedbackRequest(body = JSON.stringify(feedback)) {
  return new Request("http://localhost/api/lumi/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", fetchMock);
  env.isLocalOrDemo = false;
  vi.mocked(validateAndGetIdPortenToken).mockResolvedValue("idporten-token");
  vi.mocked(exchangeIdPortenTokenForTokenXOboToken).mockResolvedValue(
    "obo-token",
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("POST /api/lumi/feedback", () => {
  test("simulerer innsending lokalt og i demo", async () => {
    env.isLocalOrDemo = true;

    const response = await POST(feedbackRequest());

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ id: "mock-feedback-id" });
    expect(validateAndGetIdPortenToken).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test.each([
    "not json",
    '{"answers":[]}',
    JSON.stringify({ ...feedback, surveyId: "annen-survey" }),
  ])("avviser ugyldig payload: %s", async (body) => {
    const response = await POST(feedbackRequest(body));

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test.each([201, 200])(
    "videresender svaret med TokenX og returnerer %i",
    async (status) => {
      fetchMock.mockResolvedValue(Response.json({ id: "lumi-id" }, { status }));
      const request = feedbackRequest(
        JSON.stringify({
          ...feedback,
          answers: [
            {
              ...feedback.answers[0],
              question: { label: "Spørsmålslabel fra klienten" },
            },
          ],
          context: { url: "https://www.nav.no/syk/oppfolgingsplan/sykmeldt" },
        }),
      );

      const response = await POST(request);

      expect(exchangeIdPortenTokenForTokenXOboToken).toHaveBeenCalledWith(
        "idporten-token",
        TokenXTargetApi.LUMI_API,
      );
      expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
        "http://lumi-api.team-esyfo/api/tokenx/v1/feedback",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            Authorization: "Bearer obo-token",
          }),
          signal: request.signal,
        }),
      );
      expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual(
        feedback,
      );
      expect(response.status).toBe(status);
      expect(await response.json()).toEqual({ id: "lumi-id" });
    },
  );

  test("avviser innsending uten gyldig ID-porten-token", async () => {
    vi.mocked(validateAndGetIdPortenToken).mockRejectedValue(
      new IdPortenTokenValidationError(),
    );

    expect((await POST(feedbackRequest())).status).toBe(401);
    expect(exchangeIdPortenTokenForTokenXOboToken).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("returnerer feil når tokenvekslingen feiler", async () => {
    vi.mocked(exchangeIdPortenTokenForTokenXOboToken).mockRejectedValue(
      new TokenXExchangeError(),
    );

    expect((await POST(feedbackRequest())).status).toBe(502);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test.each([429, 503])(
    "beholder status %i og Retry-After fra Lumi",
    async (status) => {
      fetchMock.mockResolvedValue(
        new Response(null, {
          status,
          headers: { "Retry-After": "3" },
        }),
      );

      const response = await POST(feedbackRequest());

      expect(response.status).toBe(status);
      expect(response.headers.get("Retry-After")).toBe("3");
    },
  );

  test("viser ikke kvittering ved en ugyldig kvittering fra Lumi", async () => {
    fetchMock.mockResolvedValue(Response.json({}, { status: 201 }));

    expect((await POST(feedbackRequest())).status).toBe(502);
  });
});
