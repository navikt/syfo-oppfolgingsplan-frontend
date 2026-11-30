"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { getEndpointForesporselOmPlanForSM } from "@/common/backend-endpoints";
import { RuntimeErrorEvent } from "@/common/runtimeErrorEvent";
import { isLocalOrDemo } from "@/env-variables/envHelpers";
import { TokenXTargetApi } from "../auth/tokenXExchange";
import { simulateBackendDelay } from "../fetchData/mockData/simulateBackendDelay";
import type { FetchUpdateResult } from "../tokenXFetch/FetchResult";
import { tokenXFetchUpdate } from "../tokenXFetch/tokenXFetchUpdate";
import { FrontendErrorType } from "./FrontendErrorTypeEnum";
import { logServerActionInputValidationError } from "./logServerActionInputValidationError";

const organisasjonsnummerSchema = z.string().regex(/^\d{9}$/);
const FORESPORSEL_OM_PLAN_TIMEOUT_MS = 10_000;

export async function sendForesporselOmPlanServerAction(
  organisasjonsnummer: string,
): Promise<FetchUpdateResult> {
  const validation = organisasjonsnummerSchema.safeParse(organisasjonsnummer);

  if (!validation.success) {
    logServerActionInputValidationError({
      eventType:
        RuntimeErrorEvent.OPPFOLGINGSPLAN_SYKMELDT_FORESPORSEL_OM_PLAN_SUBMIT_FAILED,
      validationTarget: "payload",
      validationError: validation.error,
      validationSchema: organisasjonsnummerSchema,
    });
    return {
      error: { type: FrontendErrorType.SERVER_ACTION_INPUT_VALIDATION_ERROR },
    };
  }

  if (isLocalOrDemo) {
    await simulateBackendDelay();
    const { saveDemoForesporselOmPlan } = await import(
      "../fetchData/mockData/demoForesporselOmPlan"
    );
    await saveDemoForesporselOmPlan(validation.data);

    refresh();
    return { error: null };
  }

  const result = await tokenXFetchUpdate({
    eventType:
      RuntimeErrorEvent.OPPFOLGINGSPLAN_SYKMELDT_FORESPORSEL_OM_PLAN_SUBMIT_FAILED,
    targetApi: TokenXTargetApi.SYFO_OPPFOLGINGSPLAN_BACKEND,
    method: "POST",
    endpoint: getEndpointForesporselOmPlanForSM(),
    requestBody: { organisasjonsnummer: validation.data },
    signal: AbortSignal.timeout(FORESPORSEL_OM_PLAN_TIMEOUT_MS),
  });

  if (result.error) {
    // Backend messages stay on the server; the browser only needs the type.
    return { error: { type: result.error.type } };
  }

  refresh();
  return { error: null };
}
