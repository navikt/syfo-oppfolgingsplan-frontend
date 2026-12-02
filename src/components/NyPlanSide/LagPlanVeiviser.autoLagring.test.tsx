import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  DEMO_SIMULATED_BACKEND_DELAY_MS,
  SAVE_UTKAST_DEBOUNCE_DELAY,
  TEXT_FIELD_MAX_LENGTH,
} from "@/common/app-config";
import * as lagreUtkastModule from "@/server/actions/lagreUtkast";
import { mockUtfyltLagretUtkastResponse } from "@/server/fetchData/mockData/mockUtkastData";
import { formLabels } from "./form-labels";
import {
  createMockLagretUtkastResponse,
  renderLagPlanVeiviserComponent,
} from "./LagPlanVeiviser.testUtils";

describe("LagPlanVeiviser continuous autosaving while typing feature", () => {
  let lagreUtkastSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    // Spy on the lagreUtkastServerAction to verify it gets called
    lagreUtkastSpy = vi.spyOn(lagreUtkastModule, "lagreUtkastServerAction");
  });

  afterEach(async () => {
    // React entangles pending async actions across roots. Finish simulated
    // saves so they do not keep later tests' actions pending.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEMO_SIMULATED_BACKEND_DELAY_MS);
    });
    lagreUtkastSpy.mockRestore();
    vi.useRealTimers();
    cleanup();
  });

  test("autosaves when user types in form field, shows 'Lagrer utkast...' during save, and calls lagreUtkastServerAction", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    await renderLagPlanVeiviserComponent(createMockLagretUtkastResponse());

    // Get the first text area field
    const typiskArbeidshverdagTextarea = screen.getByLabelText(
      formLabels.typiskArbeidshverdag.label,
    );

    // Type some text in the field
    await user.type(
      typiskArbeidshverdagTextarea,
      "Test arbeidsdag beskrivelse",
    );

    // Advance timers past the debounce delay to trigger autosave
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SAVE_UTKAST_DEBOUNCE_DELAY + 100);
    });

    // The "Lagrer utkast..." text should appear while saving
    expect(screen.getByText("Lagrer utkast...")).toBeInTheDocument();

    // Verify that lagreUtkastServerAction was called
    expect(lagreUtkastSpy).toHaveBeenCalled();
    expect(lagreUtkastSpy).toHaveBeenCalledWith(
      "12345",
      expect.objectContaining({
        typiskArbeidshverdag: "Test arbeidsdag beskrivelse",
      }),
    );

    // Advance past the simulated backend delay
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEMO_SIMULATED_BACKEND_DELAY_MS + 100);
    });

    // After save completes, "Lagrer utkast..." should disappear
    expect(screen.queryByText("Lagrer utkast...")).not.toBeInTheDocument();
  });

  test("resets autosave debounce timer when user continues typing", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    await renderLagPlanVeiviserComponent(createMockLagretUtkastResponse());

    const typiskArbeidshverdagTextarea = screen.getByLabelText(
      formLabels.typiskArbeidshverdag.label,
    );

    // Type first part
    await user.type(typiskArbeidshverdagTextarea, "First");

    // Advance timers almost until debounce would trigger
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SAVE_UTKAST_DEBOUNCE_DELAY - 200);
    });

    // Type more - this should reset the debounce timer
    await user.type(typiskArbeidshverdagTextarea, " second");

    // Advance timers by less than debounce delay (after the second typing)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SAVE_UTKAST_DEBOUNCE_DELAY - 200);
    });

    // Save should NOT have started yet because debounce was reset
    expect(screen.queryByText("Lagrer utkast...")).not.toBeInTheDocument();
    expect(lagreUtkastSpy).not.toHaveBeenCalled();

    // Now advance past the debounce delay
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    // Now the save should be in progress
    expect(screen.getByText("Lagrer utkast...")).toBeInTheDocument();
    expect(lagreUtkastSpy).toHaveBeenCalledOnce();

    // Verify the server action was called with the complete text
    // (including both "First" and " second", not just "First")
    expect(lagreUtkastSpy).toHaveBeenCalledWith(
      "12345",
      expect.objectContaining({
        typiskArbeidshverdag: "First second",
      }),
    );
  });

  test("does not save when users makes an edit and then reverts it before debounce delay", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    await renderLagPlanVeiviserComponent(createMockLagretUtkastResponse());

    const typiskArbeidshverdagTextarea = screen.getByLabelText(
      formLabels.typiskArbeidshverdag.label,
    );

    // Make an edit
    await user.type(typiskArbeidshverdagTextarea, "Some changes");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(SAVE_UTKAST_DEBOUNCE_DELAY - 500);
    });

    // Revert the edit
    await user.clear(typiskArbeidshverdagTextarea);

    // Advance past debounce delay
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SAVE_UTKAST_DEBOUNCE_DELAY + 100);
    });

    // Verify no saving has happened
    expect(lagreUtkastSpy).not.toHaveBeenCalled();
  });

  test("should not autosave when text exceeds maxLength", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    await renderLagPlanVeiviserComponent(createMockLagretUtkastResponse());

    const typiskArbeidshverdagTextarea = screen.getByLabelText(
      formLabels.typiskArbeidshverdag.label,
    );

    // Paste text that exceeds the max length (2001 chars > 2000 limit)
    const tooLongText = "a".repeat(TEXT_FIELD_MAX_LENGTH + 1);
    await user.click(typiskArbeidshverdagTextarea);
    await user.paste(tooLongText);

    // Advance timers past the debounce delay to trigger autosave
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SAVE_UTKAST_DEBOUNCE_DELAY + 100);
    });

    // Auto-save should not send invalid data to the server
    expect(lagreUtkastSpy).not.toHaveBeenCalled();
  });

  test("shows an error and keeps the typed text when the save call fails before the server responds", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    lagreUtkastSpy.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    await renderLagPlanVeiviserComponent(createMockLagretUtkastResponse());

    const typiskArbeidshverdagTextarea = screen.getByLabelText(
      formLabels.typiskArbeidshverdag.label,
    );
    await user.type(typiskArbeidshverdagTextarea, "Ulagret tekst");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(SAVE_UTKAST_DEBOUNCE_DELAY + 100);
    });

    expect
      .soft(await screen.findByText(/Vi fikk ikke kontakt med tjenesten/))
      .toBeInTheDocument();
    expect.soft(typiskArbeidshverdagTextarea).toHaveValue("Ulagret tekst");
  });

  test("saves again after a failed save, even when the user has reverted to the last saved values", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    await renderLagPlanVeiviserComponent(mockUtfyltLagretUtkastResponse);
    await user.click(
      within(
        screen.getByRole("radiogroup", {
          name: formLabels.evalueringPaaminnelse.label,
        }),
      ).getByRole("radio", { name: "Ja" }),
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(
        SAVE_UTKAST_DEBOUNCE_DELAY + DEMO_SIMULATED_BACKEND_DELAY_MS + 100,
      );
    });
    lagreUtkastSpy.mockClear();
    lagreUtkastSpy.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    const typiskArbeidshverdagTextarea = screen.getByLabelText(
      formLabels.typiskArbeidshverdag.label,
    );
    const savedValue = (typiskArbeidshverdagTextarea as HTMLTextAreaElement)
      .value;
    await user.type(typiskArbeidshverdagTextarea, "!");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SAVE_UTKAST_DEBOUNCE_DELAY + 100);
    });
    await screen.findByText(/Vi fikk ikke kontakt med tjenesten/);

    await user.type(typiskArbeidshverdagTextarea, "{Backspace}");
    expect(typiskArbeidshverdagTextarea).toHaveValue(savedValue);
    await user.click(
      screen.getByRole("button", { name: /gå til oppsummering/i }),
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEMO_SIMULATED_BACKEND_DELAY_MS + 100);
    });

    expect
      .soft(await screen.findByRole("heading", { name: "Oppsummering" }))
      .toBeInTheDocument();
    expect.soft(lagreUtkastSpy).toHaveBeenCalledTimes(2);
  });
});
