"use client";

import { BodyShort, Button, InlineMessage, VStack } from "@navikt/ds-react";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import { FrontendErrorType } from "@/server/actions/FrontendErrorTypeEnum";
import { sendForesporselOmPlanServerAction } from "@/server/actions/sendForesporselOmPlan";
import type { ForesporselOmPlanState } from "@/server/fetchData/sykmeldt/lagSykmeldtPlanoversikt";
import type { FetchUpdateResult } from "@/server/tokenXFetch/FetchResult";
import { getFormattedDateAndTimeString } from "@/ui-helpers/dateAndTime";
import { getFetchResultErrorMessage } from "@/ui-helpers/error-messages";

interface Props {
  organisasjonsnummer: string;
  /** Tells assistive technology which leder the button notifies. */
  virksomhetsnavn: string;
  state: ForesporselOmPlanState;
}

export function ForesporselOmPlanAction({
  organisasjonsnummer,
  virksomhetsnavn,
  state,
}: Props) {
  // The button disappears when the receipt arrives, so focus follows it there.
  // A receipt that is already sent on page load must not take focus.
  const focusReceipt = useRef(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [announcement, setAnnouncement] = useState("");
  const [{ error }, sendForesporsel, isPending] = useActionState(
    async (_previousResult: FetchUpdateResult) => {
      // The request can fail before the server action returns a result.
      const result = await sendForesporselOmPlanServerAction(
        organisasjonsnummer,
      ).catch(
        (): FetchUpdateResult => ({
          error: { type: FrontendErrorType.FETCH_NETWORK_ERROR },
        }),
      );
      if (result.error) {
        focusReceipt.current = false;
      }
      return result;
    },
    { error: null },
  );

  useEffect(() => {
    // The loading button is disabled, so the browser moves focus to body.
    // Give it back, so a keyboard user can try again from the same place.
    if (error && !isPending && document.activeElement === document.body) {
      buttonRef.current?.focus();
    }
  }, [error, isPending]);

  // Second child in both returns, so it stays mounted when the button is
  // replaced by the receipt, and screen readers notice the new text.
  const statusMessage = (
    <BodyShort role="status" visuallyHidden>
      {announcement}
    </BodyShort>
  );

  if (state.status === "sent") {
    const receiptText = `Varsel sendt til lederen din ${getFormattedDateAndTimeString(state.opprettetTidspunkt)}`;
    return (
      <>
        <InlineMessage
          status="success"
          tabIndex={-1}
          ref={(receipt) => {
            if (!receipt || !focusReceipt.current) {
              return;
            }
            focusReceipt.current = false;
            // Focus is on body when it was lost with the button. Never take it
            // from a control the user moved to while the request was pending;
            // read the receipt aloud instead.
            if (document.activeElement === document.body) {
              receipt.focus();
            } else {
              setAnnouncement(`${receiptText}, ${virksomhetsnavn}`);
            }
          }}
        >
          {receiptText}
        </InlineMessage>
        {statusMessage}
      </>
    );
  }

  return (
    <>
      <VStack gap="space-12" align="start">
        <Button
          ref={buttonRef}
          variant="primary"
          size="small"
          loading={isPending}
          // Starts with the visible text, so speech input still matches it.
          aria-label={`Be lederen din om en oppfølgingsplan, ${virksomhetsnavn}`}
          onClick={() => {
            focusReceipt.current = true;
            startTransition(sendForesporsel);
          }}
        >
          Be lederen din om en oppfølgingsplan
        </Button>
        {/* Hidden during a retry, so a repeated failure is announced again. */}
        {error && !isPending && (
          <InlineMessage status="error" role="alert">
            {getFetchResultErrorMessage(
              error,
              "Vi kunne ikke sende varselet til lederen din. Prøv igjen senere.",
            )}
          </InlineMessage>
        )}
      </VStack>
      {statusMessage}
    </>
  );
}
