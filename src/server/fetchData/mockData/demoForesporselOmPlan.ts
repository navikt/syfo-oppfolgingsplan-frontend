import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import { DEMO_FORESPORSEL_OM_PLAN_COOKIE } from "@/common/demoScenario";
import type { OppfolgingsplanerOversiktForSM } from "@/schema/oversiktResponseSchemas";
import { now } from "@/utils/dateAndTime/dateUtils";

// Maps organisasjonsnummer to opprettetTidspunkt. The cookie stands in for
// backend state, so local and demo can show the receipt after a click.
const demoForesporslerSchema = z.record(
  z.string().regex(/^\d{9}$/),
  z.iso.datetime(),
);

async function getDemoForesporsler(): Promise<Record<string, string>> {
  const value = (await cookies()).get(DEMO_FORESPORSEL_OM_PLAN_COOKIE)?.value;
  if (!value) return {};

  try {
    return demoForesporslerSchema.parse(JSON.parse(value));
  } catch {
    return {};
  }
}

export async function saveDemoForesporselOmPlan(organisasjonsnummer: string) {
  const foresporsler = await getDemoForesporsler();

  (await cookies()).set(
    DEMO_FORESPORSEL_OM_PLAN_COOKIE,
    JSON.stringify({
      ...foresporsler,
      [organisasjonsnummer]: now().toISOString(),
    }),
    { path: "/", sameSite: "lax" },
  );
}

export async function withDemoForesporslerOmPlan(
  oversikt: OppfolgingsplanerOversiktForSM,
): Promise<OppfolgingsplanerOversiktForSM> {
  const foresporsler = await getDemoForesporsler();

  return {
    ...oversikt,
    virksomheter: oversikt.virksomheter.map((virksomhetsoversikt) => {
      const opprettetTidspunkt =
        foresporsler[virksomhetsoversikt.virksomhet.orgNumber];

      return opprettetTidspunkt
        ? {
            ...virksomhetsoversikt,
            foresporselOmPlan: { kanBeOmPlan: false, opprettetTidspunkt },
          }
        : virksomhetsoversikt;
    }),
  };
}
