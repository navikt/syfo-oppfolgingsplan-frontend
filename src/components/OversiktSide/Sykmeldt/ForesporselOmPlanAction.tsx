"use client";

import { BodyShort, Button, InlineMessage, VStack } from "@navikt/ds-react";
import {
  createContext,
  type ReactNode,
  startTransition,
  useActionState,
  useContext,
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

interface ReceiptFocus {
  /** Organisasjonsnumre whose receipt should take focus when it appears. */
  organisasjonsnumre: Set<string>;
  /** Announces a receipt politely when focus must stay where the user is. */
  announce: (message: string) => void;
}

// Lives above the cards, because the refresh can show the virksomhet in another
// kind of card, and that remounts ForesporselOmPlanAction.
const ReceiptFocusContext = createContext<ReceiptFocus | null>(null);

export function ForesporselOmPlanFocusProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [organisasjonsnumre] = useState(() => new Set<string>());
  const [message, announce] = useState("");
  return (
    <ReceiptFocusContext value={{ organisasjonsnumre, announce }}>
      {children}
      <BodyShort role="status" visuallyHidden>
        {message}
      </BodyShort>
    </ReceiptFocusContext>
  );
}

function useReceiptFocus(): ReceiptFocus {
  const receiptFocus = useContext(ReceiptFocusContext);
  if (!receiptFocus) {
    throw new Error(
      "ForesporselOmPlanAction must be used within ForesporselOmPlanFocusProvider",
    );
  }
  return receiptFocus;
}

export function ForesporselOmPlanAction({
  organisasjonsnummer,
  virksomhetsnavn,
  state,
}: Props) {
  // The button disappears when the receipt arrives, so focus follows it there.
  // A receipt that is already sent on page load must not take focus.
  const { organisasjonsnumre: receiptsToFocus, announce } = useReceiptFocus();
  const buttonRef = useRef<HTMLButtonElement>(null);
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
        receiptsToFocus.delete(organisasjonsnummer);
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

  if (state.status === "sent") {
    const receiptText = `Varsel sendt til lederen din ${getFormattedDateAndTimeString(state.opprettetTidspunkt)}`;
    return (
      <InlineMessage
        status="success"
        tabIndex={-1}
        ref={(receipt) => {
          if (!receipt || !receiptsToFocus.delete(organisasjonsnummer)) {
            return;
          }
          // Focus is on body when it was lost with the button. Never take it
          // from a control the user moved to while the request was pending.
          if (document.activeElement === document.body) {
            receipt.focus();
          } else {
            announce(`${receiptText}, ${virksomhetsnavn}`);
          }
        }}
      >
        {receiptText}
      </InlineMessage>
    );
  }

  return (
    <VStack gap="space-12" align="start">
      <Button
        ref={buttonRef}
        variant="primary"
        size="small"
        loading={isPending}
        // Starts with the visible text, so speech input still matches it.
        aria-label={`Be lederen din om en oppfølgingsplan, ${virksomhetsnavn}`}
        onClick={() => {
          receiptsToFocus.add(organisasjonsnummer);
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
  );
}
