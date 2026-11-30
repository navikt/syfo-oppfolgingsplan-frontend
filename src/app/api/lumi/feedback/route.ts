import { logger } from "@navikt/next-logger";
import { z } from "zod";
import {
  RuntimeErrorEvent,
  RuntimeErrorOperation,
} from "@/common/runtimeErrorEvent";
import {
  unntakSurvey,
  unntakSurveyId,
} from "@/components/LumiSurvey/unntakSurvey";
import { isLocalOrDemo } from "@/env-variables/envHelpers";
import { getServerEnv } from "@/env-variables/serverEnv";
import { isIdPortenTokenValidationError } from "@/server/auth/authError";
import { validateAndGetIdPortenToken } from "@/server/auth/idPortenToken";
import {
  exchangeIdPortenTokenForTokenXOboToken,
  TokenXTargetApi,
} from "@/server/auth/tokenXExchange";
import {
  getAndLogAuthenticationErrorResult,
  getAndLogFetchNetworkError,
} from "@/server/tokenXFetch/errorHandling";
import { getBackendRequestHeaders } from "@/server/tokenXFetch/helpers";
import { validateResponseBody } from "@/server/tokenXFetch/validateResponseBody";

const sporsmal = unntakSurvey.pages[0].questions[0];
const textField = z.object({
  fieldId: z.literal(sporsmal.id),
  fieldType: z.literal("TEXT"),
});

// The survey needs no browser context. Only forward the fields used by Lumi.
const feedbackSchema = z.object({
  schemaVersion: z.literal(2),
  surveyId: z.literal(unntakSurveyId),
  surveyType: z.literal(unntakSurvey.type),
  submittedAt: z.iso.datetime(),
  startedAt: z.iso.datetime().optional(),
  timeToCompleteMs: z.number().optional(),
  deduplicationKey: z.string().min(1),
  definition: z.object({
    surveyType: z.literal(unntakSurvey.type),
    fields: z.tuple([textField]),
  }),
  answers: z.tuple([
    textField
      .extend({
        value: z.object({
          type: z.literal("text"),
          text: z
            .string()
            .max(sporsmal.maxLength)
            .refine((text) => text.trim().length > 0),
        }),
      })
      .transform((answer) => ({
        ...answer,
        question: { label: sporsmal.prompt },
      })),
  ]),
});
const responseSchema = z.object({ id: z.string().min(1) });
const eventType = RuntimeErrorEvent.LUMI_FEEDBACK_SUBMIT_FAILED;
const method = "POST";

export async function POST(request: Request): Promise<Response> {
  const contentType = request.headers.get("Content-Type")?.split(";")[0];
  if (contentType?.trim().toLowerCase() !== "application/json") {
    return new Response(null, { status: 415 });
  }

  const feedback = feedbackSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!feedback.success) {
    return new Response(null, { status: 400 });
  }

  if (isLocalOrDemo) {
    return Response.json({ id: "mock-feedback-id" }, { status: 201 });
  }

  let oboToken: string;
  try {
    const idPortenToken = await validateAndGetIdPortenToken();
    oboToken = await exchangeIdPortenTokenForTokenXOboToken(
      idPortenToken,
      TokenXTargetApi.LUMI_API,
    );
  } catch (error) {
    if (!getAndLogAuthenticationErrorResult({ error, eventType, method })) {
      throw error;
    }
    return new Response(null, {
      status: isIdPortenTokenValidationError(error) ? 401 : 502,
    });
  }

  const endpoint = `${getServerEnv().LUMI_API_HOST}/api/tokenx/v1/feedback`;
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method,
      body: JSON.stringify(feedback.data),
      headers: getBackendRequestHeaders(oboToken),
      redirect: "error",
      signal: request.signal,
    });
  } catch (error) {
    getAndLogFetchNetworkError({ error, eventType, method });
    return new Response(null, { status: 502 });
  }

  if (!response.ok) {
    const { status } = response;
    logger.error(
      {
        event_type: eventType,
        operation: RuntimeErrorOperation.LUMI_FEEDBACK_SUBMIT,
        upstream_status: status,
        method,
      },
      "Lumi API rejected feedback",
    );
    if (status === 429 || status === 503) {
      const retryAfter = response.headers.get("Retry-After");
      return new Response(null, {
        status,
        headers: retryAfter ? { "Retry-After": retryAfter } : undefined,
      });
    }
    return new Response(null, { status: status === 400 ? 400 : 502 });
  }

  const result = await validateResponseBody({
    eventType,
    method,
    response,
    responseDataSchema: responseSchema,
  });
  return result.success
    ? Response.json(result.validatedData, { status: response.status })
    : new Response(null, { status: 502 });
}
