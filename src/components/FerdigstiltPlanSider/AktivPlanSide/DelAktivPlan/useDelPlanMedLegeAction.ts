import { useParams } from "next/navigation";
import { useActionState } from "react";
import { RuntimeErrorOperation } from "@/common/runtimeErrorEvent";
import {
  type DelPlanMedLegeActionState,
  delPlanMedLegeServerAction,
} from "@/server/actions/delPlanMedLege";
import { callServerAction } from "@/ui-helpers/callServerAction";

export function useDelPlanMedLegeAction(
  initialDeltMedLegeTidspunkt: string | null,
) {
  const { narmesteLederId } = useParams<{ narmesteLederId: string }>();

  const initialDelPlanMedLegeActionState: DelPlanMedLegeActionState = {
    deltMedLegeTidspunkt: initialDeltMedLegeTidspunkt,
    errorDelMedLege: null,
  };

  const [
    { deltMedLegeTidspunkt, errorDelMedLege },
    delMedLegeAction,
    isPendingDelMedLege,
  ] = useActionState(innerDelMedLegeAction, initialDelPlanMedLegeActionState);

  async function innerDelMedLegeAction(
    previousState: DelPlanMedLegeActionState,
    { planId }: { planId: string },
  ): Promise<DelPlanMedLegeActionState> {
    const call = await callServerAction(
      RuntimeErrorOperation.OPPFOLGINGSPLAN_DEL_MED_LEGE,
      delPlanMedLegeServerAction,
      narmesteLederId,
      planId,
    );
    return call.error === null
      ? call.result
      : {
          deltMedLegeTidspunkt: previousState.deltMedLegeTidspunkt,
          errorDelMedLege: call.error,
        };
  }

  return {
    deltMedLegeTidspunkt,
    delMedLegeAction,
    isPendingDelMedLege,
    errorDelMedLege,
  };
}
