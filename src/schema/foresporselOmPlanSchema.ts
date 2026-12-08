import { z } from "zod";

/**
 * Backend decides whether the sykmeldt can ask the leder for an
 * oppfølgingsplan at this virksomhet. `opprettetTidspunkt` belongs to the
 * gjeldende forespørsel and is null when there is none. The status is ignored
 * while the newest hendelse is a ferdigstilt plan, because that plan is shown
 * as the aktiv plan.
 */
export const foresporselOmPlanSchema = z.object({
  kanBeOmPlan: z.boolean(),
  opprettetTidspunkt: z.iso.datetime({ offset: true }).nullable(),
});

export type ForesporselOmPlan = z.infer<typeof foresporselOmPlanSchema>;
