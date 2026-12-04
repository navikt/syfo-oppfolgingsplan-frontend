import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
// @ts-expect-error Next bundles React's Flight client without type declarations.
import { encodeReply as untypedEncodeReply } from "next/dist/compiled/react-server-dom-webpack/client.edge";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ferdigstillPlanServerAction } from "@/server/actions/ferdigstillPlan";
import { mockUtfyltLagretUtkastResponse } from "@/server/fetchData/mockData/mockUtkastData";
import { formLabels } from "./form-labels";
import { renderLagPlanVeiviserComponent } from "./LagPlanVeiviser.testUtils";

vi.mock("@/server/actions/ferdigstillPlan", () => ({
  ferdigstillPlanServerAction: vi.fn(),
}));

const encodeReply: (value: unknown) => Promise<string | FormData> =
  untypedEncodeReply;

describe("ferdigstilling av plan", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(ferdigstillPlanServerAction).mockResolvedValue({ error: null });
  });

  afterEach(cleanup);

  test.each(["Ja", "Nei"] as const)(
    "sender valgt evalueringspåminnelse (%s) til backend",
    async (svar) => {
      await renderLagPlanVeiviserComponent(mockUtfyltLagretUtkastResponse);
      const reminderGroup = screen.getByRole("radiogroup", {
        name: formLabels.evalueringPaaminnelse.label,
      });
      await userEvent.click(
        within(reminderGroup).getByRole("radio", { name: svar }),
      );
      await userEvent.click(
        screen.getByRole("button", { name: /gå til oppsummering/i }),
      );
      await screen.findByRole("heading", { name: "Oppsummering" });
      await userEvent.click(
        screen.getByRole("button", {
          name: "Ferdigstill og del med den ansatte",
        }),
      );

      await waitFor(() =>
        expect(ferdigstillPlanServerAction).toHaveBeenCalledWith(
          "12345",
          expect.objectContaining({ evalueringPaaminnelse: svar === "Ja" }),
        ),
      );
    },
  );

  test("sender ingen $-referanse som Cloud Armor blokkerer sammen med ord som «prototyper»", async () => {
    const utkast = mockUtfyltLagretUtkastResponse.utkast;
    if (!utkast) throw new Error("Mangler utfylt utkast i mockdata");
    await renderLagPlanVeiviserComponent({
      ...mockUtfyltLagretUtkastResponse,
      utkast: {
        ...utkast,
        content: {
          ...utkast.content,
          tilretteleggingFremover:
            "Hun tester prototyper med constructor-rollen.",
        },
      },
    });
    const reminderGroup = screen.getByRole("radiogroup", {
      name: formLabels.evalueringPaaminnelse.label,
    });
    await userEvent.click(
      within(reminderGroup).getByRole("radio", { name: "Nei" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: /gå til oppsummering/i }),
    );
    await screen.findByRole("heading", { name: "Oppsummering" });
    await userEvent.click(
      screen.getByRole("button", {
        name: "Ferdigstill og del med den ansatte",
      }),
    );
    await waitFor(() => expect(ferdigstillPlanServerAction).toHaveBeenCalled());

    // React encodes the action arguments into the request body the same way.
    // Bound closure arguments and undefined values would add "$" references.
    const body = await encodeReply(
      vi.mocked(ferdigstillPlanServerAction).mock.calls[0],
    );

    expect(typeof body).toBe("string");
    expect(body).toContain("prototyper");
    expect(body).not.toContain("$");
  });
});
