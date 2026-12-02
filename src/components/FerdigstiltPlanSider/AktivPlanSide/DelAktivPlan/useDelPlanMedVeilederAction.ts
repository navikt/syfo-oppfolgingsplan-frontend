import { useParams } from "next/navigation";
import { useActionState } from "react";
import { RuntimeErrorOperation } from "@/common/runtimeErrorEvent";
import {
  type DelPlanMedVeilederActionState,
  delPlanMedVeilederServerAction,
} from "@/server/actions/delPlanMedVeileder";
import { callServerAction } from "@/ui-helpers/callServerAction";

export function useDelPlanMedVeilederAction(
  initialDeltMedVeilederTidspunkt: string | null,
) {
  const { narmesteLederId } = useParams<{ narmesteLederId: string }>();

  const initialDelPlanMedVeilederActionState: DelPlanMedVeilederActionState = {
    deltMedVeilederTidspunkt: initialDeltMedVeilederTidspunkt,
    errorDelMedVeileder: null,
  };

  const [
    { deltMedVeilederTidspunkt, errorDelMedVeileder },
    delMedVeilederAction,
    isPendingDelMedVeileder,
  ] = useActionState(
    innerDelMedVeilederAction,
    initialDelPlanMedVeilederActionState,
  );

  async function innerDelMedVeilederAction(
    previousState: DelPlanMedVeilederActionState,
    { planId }: { planId: string },
  ): Promise<DelPlanMedVeilederActionState> {
    const call = await callServerAction(
      RuntimeErrorOperation.OPPFOLGINGSPLAN_DEL_MED_NAV_VEILEDER,
      delPlanMedVeilederServerAction,
      narmesteLederId,
      planId,
    );
    return call.error === null
      ? call.result
      : {
          deltMedVeilederTidspunkt: previousState.deltMedVeilederTidspunkt,
          errorDelMedVeileder: call.error,
        };
  }

  return {
    deltMedVeilederTidspunkt,
    delMedVeilederAction,
    isPendingDelMedVeileder,
    errorDelMedVeileder,
  };
}
