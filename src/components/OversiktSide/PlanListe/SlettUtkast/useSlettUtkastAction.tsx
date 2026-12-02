import { useParams } from "next/navigation";
import { useActionState } from "react";
import { RuntimeErrorOperation } from "@/common/runtimeErrorEvent";
import { slettUtkastServerAction } from "@/server/actions/slettUtkast";
import type { FetchUpdateResult } from "@/server/tokenXFetch/FetchResult";
import { callFetchUpdateServerAction } from "@/ui-helpers/callServerAction";

type ActionPayload = {
  onSuccess: () => void;
};

export default function useSlettUtkastAction() {
  const { narmesteLederId } = useParams<{ narmesteLederId: string }>();

  const [{ error }, slettUtkastAction, isPendingSlettUtkast] = useActionState(
    innerSlettUtkastAction,
    { error: null },
  );

  async function innerSlettUtkastAction(
    _previousState: FetchUpdateResult,
    { onSuccess }: ActionPayload,
  ): Promise<FetchUpdateResult> {
    const actionState = await callFetchUpdateServerAction(
      RuntimeErrorOperation.OPPFOLGINGSPLAN_UTKAST_DELETE,
      slettUtkastServerAction,
      narmesteLederId,
    );

    if (actionState.error === null) {
      onSuccess();
    }

    return actionState;
  }

  return {
    slettUtkastAction,
    isPendingSlettUtkast,
    error,
  };
}
