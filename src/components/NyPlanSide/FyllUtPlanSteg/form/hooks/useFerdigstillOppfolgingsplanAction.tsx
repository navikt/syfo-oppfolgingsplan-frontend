import { useParams } from "next/navigation";
import { startTransition, useActionState, useRef } from "react";
import type { FerdigstillPlanActionPayload } from "@/server/actions/FerdigstillPlanAction";
import { ferdigstillPlanServerAction } from "@/server/actions/ferdigstillPlan";
import type { FetchUpdateResult } from "@/server/tokenXFetch/FetchResult";

export type { FerdigstillPlanActionPayload } from "@/server/actions/FerdigstillPlanAction";

type Submission = {
  narmesteLederId: string;
  payload: FerdigstillPlanActionPayload;
};

export default function useFerdigstillOppfolgingsplanAction() {
  const { narmesteLederId } = useParams<{ narmesteLederId: string }>();
  const isSubmitting = useRef(false);

  const initialFerdigstillState: FetchUpdateResult = { error: null };

  const [{ error }, ferdigstillPlanAction, isPendingFerdigstillPlan] =
    useActionState(innerFerdigstillPlanAction, initialFerdigstillState);

  // On success the server action redirects to the active plan and the
  // promise rejects with Next's redirect error, so the lock stays until the
  // wizard unmounts. Only a returned error permits a retry.
  async function innerFerdigstillPlanAction(
    _previousState: FetchUpdateResult,
    submission: Submission,
  ): Promise<FetchUpdateResult> {
    const result = await ferdigstillPlanServerAction(
      submission.narmesteLederId,
      submission.payload,
    );
    if (result.error) {
      isSubmitting.current = false;
    }
    return result;
  }

  function startFerdigstillPlanAction(payload: FerdigstillPlanActionPayload) {
    // React action queues allow repeated dispatches. Lock synchronously so a
    // double click cannot create two plans.
    if (isSubmitting.current) return;
    isSubmitting.current = true;
    startTransition(() => {
      ferdigstillPlanAction({ narmesteLederId, payload });
    });
  }

  return {
    startFerdigstillPlanAction,
    isPendingFerdigstillPlan,
    error,
  };
}
