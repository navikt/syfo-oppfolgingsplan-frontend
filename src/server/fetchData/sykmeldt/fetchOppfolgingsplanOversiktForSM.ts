import {
  DEMO_SCENARIO_COOKIE,
  type DemoScenario,
  parseDemoScenario,
  resolveDemoScenario,
  SM_SCENARIO_OPTIONS,
} from "@/common/demoScenario";
import { RuntimeErrorEvent } from "@/common/runtimeErrorEvent";
import { isLocalOrDemo } from "@/env-variables/envHelpers";
import { getServerEnv } from "@/env-variables/serverEnv";
import {
  type OppfolgingsplanerOversiktForSM,
  OppfolgingsplanerOversiktResponseSchemaForSM,
} from "@/schema/oversiktResponseSchemas";
import { getRedirectAfterLoginUrlForSM } from "@/server/auth/redirectToLogin";
import { TokenXTargetApi } from "@/server/auth/tokenXExchange";
import { tokenXFetchGet } from "@/server/tokenXFetch/tokenXFetchGet";
import {
  mockOversiktDataMedPlanerForSM,
  mockOversiktDataMedUnntakForSM,
  mockOversiktDataTomForSM,
} from "../mockData/mockOversiktData";
import { simulateBackendDelay } from "../mockData/simulateBackendDelay";

/** @visibleForTesting */
export function getMockDataForScenarioSM(scenario: DemoScenario) {
  switch (scenario) {
    case "tom":
      return mockOversiktDataTomForSM;
    case "unntak-meldt":
      return mockOversiktDataMedUnntakForSM;
    case "aktiv-og-tidligere":
    case "aktiv-utkast-og-tidligere":
      return mockOversiktDataMedPlanerForSM;
    default: {
      const _exhaustive: never = scenario;
      throw new Error(`Unknown demo scenario: ${_exhaustive}`);
    }
  }
}

export async function fetchOppfolgingsplanOversiktForSM(): Promise<OppfolgingsplanerOversiktForSM> {
  if (isLocalOrDemo) {
    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    const scenario = resolveDemoScenario(
      SM_SCENARIO_OPTIONS,
      parseDemoScenario(cookieStore.get(DEMO_SCENARIO_COOKIE)?.value),
    );
    await simulateBackendDelay();
    const { withDemoForesporslerOmPlan } = await import(
      "../mockData/demoForesporselOmPlan"
    );
    return await withDemoForesporslerOmPlan(getMockDataForScenarioSM(scenario));
  }

  return await tokenXFetchGet({
    eventType: RuntimeErrorEvent.OPPFOLGINGSPLAN_SYKMELDT_OVERSIKT_FETCH_FAILED,
    targetApi: TokenXTargetApi.SYFO_OPPFOLGINGSPLAN_BACKEND,
    endpoint: `${getServerEnv().SYFO_OPPFOLGINGSPLAN_BACKEND_HOST}/api/v1/sykmeldt/oppfolgingsplaner/oversikt`,
    responseDataSchema: OppfolgingsplanerOversiktResponseSchemaForSM,
    redirectAfterLoginUrl: getRedirectAfterLoginUrlForSM(),
  });
}
