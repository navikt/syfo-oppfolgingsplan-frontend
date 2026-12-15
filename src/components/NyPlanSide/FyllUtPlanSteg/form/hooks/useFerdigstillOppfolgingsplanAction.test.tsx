import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ferdigstillPlanServerAction } from "@/server/actions/ferdigstillPlan";
import type { FetchUpdateResult } from "@/server/tokenXFetch/FetchResult";
import useFerdigstillOppfolgingsplanAction, {
  type FerdigstillPlanActionPayload,
} from "./useFerdigstillOppfolgingsplanAction";

const { params } = vi.hoisted(() => ({
  params: { narmesteLederId: "leader-a" },
}));
vi.mock("next/navigation", () => ({
  useParams: () => params,
}));
vi.mock("@/server/actions/ferdigstillPlan", () => ({
  ferdigstillPlanServerAction: vi.fn(),
}));
const action = vi.mocked(ferdigstillPlanServerAction);
const payload: FerdigstillPlanActionPayload = {
  formValues: {
    typiskArbeidshverdag: "Kontor",
    arbeidsoppgaverSomKanUtfores: "Skrive",
    arbeidsoppgaverSomIkkeKanUtfores: "Løfte",
    tidligereTilrettelegging: "",
    tilretteleggingFremover: "Pauser",
    annenTilrettelegging: "",
    hvordanFolgeOpp: "Møter",
    evalueringsDato: "2026-10-15",
    harDenAnsatteMedvirket: "ja",
    denAnsatteHarIkkeMedvirketBegrunnelse: "",
  },
  evalueringsDatoIsoString: "2026-10-15",
  includeIkkeMedvirketBegrunnelseFieldInFormSnapshot: false,
  evalueringPaaminnelse: false,
};

// The server action redirects on success, so in the browser the promise
// does not resolve with a result. React entangles pending actions across
// roots, so every such promise is settled after each test.
const settlePending: Array<() => void> = [];
const pendingUntilRedirect = () =>
  new Promise<FetchUpdateResult>((resolve) => {
    settlePending.push(() => resolve({ error: null }));
  });

describe("confirmed plan creation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    params.narmesteLederId = "leader-a";
  });
  afterEach(async () => {
    await act(async () => {
      for (const settle of settlePending.splice(0)) settle();
    });
    cleanup();
  });

  test("ignores duplicate submissions while the save is pending", async () => {
    action.mockReturnValue(pendingUntilRedirect());
    const { result } = renderHook(() => useFerdigstillOppfolgingsplanAction());
    act(() => {
      result.current.startFerdigstillPlanAction(payload);
      result.current.startFerdigstillPlanAction(payload);
    });
    await waitFor(() =>
      expect(result.current.isPendingFerdigstillPlan).toBe(true),
    );
    act(() => result.current.startFerdigstillPlanAction(payload));
    expect(action).toHaveBeenCalledTimes(1);
  });

  test("keeps errors visible and permits a retry", async () => {
    const error = { type: "FETCH_NETWORK_ERROR" } as const;
    action.mockResolvedValueOnce({ error });
    action.mockReturnValueOnce(pendingUntilRedirect());
    const { result } = renderHook(() => useFerdigstillOppfolgingsplanAction());
    await act(async () => result.current.startFerdigstillPlanAction(payload));
    expect(result.current.error).toEqual(error);
    await act(async () => result.current.startFerdigstillPlanAction(payload));
    expect(action).toHaveBeenCalledTimes(2);
  });

  test("sends the leader and payload from the moment of submission", async () => {
    action.mockReturnValue(pendingUntilRedirect());
    const { result, rerender } = renderHook(() =>
      useFerdigstillOppfolgingsplanAction(),
    );
    act(() => result.current.startFerdigstillPlanAction(payload));
    params.narmesteLederId = "leader-b";
    rerender();
    await waitFor(() =>
      expect(action).toHaveBeenCalledExactlyOnceWith("leader-a", payload),
    );
  });
});
