import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import OversiktInnholdForSykmeldt from "@/components/OversiktSide/Sykmeldt/OversiktInnholdForSykmeldt";
import type { OppfolgingsplanerOversiktForSM } from "@/schema/oversiktResponseSchemas";
import { sendForesporselOmPlanServerAction } from "@/server/actions/sendForesporselOmPlan";
import {
  mockOversiktDataMedPlanerForSM,
  mockOversiktDataMedUnntaksvurderingerForSM,
  mockOversiktDataOnlyActiveForSM,
  mockOversiktDataTomForSM,
} from "@/server/fetchData/mockData/mockOversiktData";
import { hentSykmeldtPlanoversikt } from "@/server/fetchData/sykmeldt/hentSykmeldtPlanoversikt";
import { lagSykmeldtPlanoversikt } from "@/server/fetchData/sykmeldt/lagSykmeldtPlanoversikt";
import type { FetchUpdateResult } from "@/server/tokenXFetch/FetchResult";
import { renderAsync } from "@/test/test-utils";

vi.mock("@/server/fetchData/sykmeldt/hentSykmeldtPlanoversikt", () => ({
  hentSykmeldtPlanoversikt: vi.fn(),
}));

vi.mock("@/server/actions/sendForesporselOmPlan", () => ({
  sendForesporselOmPlanServerAction: vi.fn(),
}));

vi.mock("next/navigation", async () => {
  const { mockNextNavigation } = await import(
    "@/test/mocks/nextNavigationMock"
  );
  return mockNextNavigation();
});

const mockHentSykmeldtPlanoversikt = vi.mocked(hentSykmeldtPlanoversikt);
const mockSendForesporselOmPlan = vi.mocked(sendForesporselOmPlanServerAction);

describe("OversiktInnholdForSykmeldt", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  test("viser veiledning når det ikke finnes en aktiv plan", async () => {
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      lagSykmeldtPlanoversikt(mockOversiktDataTomForSM),
    );

    await renderAsync(OversiktInnholdForSykmeldt());

    expect(
      screen.getByRole("heading", {
        name: /Du har ikke en aktiv oppfølgingsplan/,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Dette kan du bidra med" }),
    ).toBeInTheDocument();
    const samtaleguideLink = screen.getByRole("link", {
      name: "Få hjelp med forberedelsene til møtet om oppfølgingsplan",
    });
    expect(samtaleguideLink.closest("[data-color]")).toHaveAttribute(
      "data-color",
      "accent",
    );
    expect(screen.getByText("idebanken.org")).toHaveAttribute(
      "data-color",
      "meta-purple",
    );
  });

  test("viser bidragene i et ekspansjonskort som kan brukes med tastatur", async () => {
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      lagSykmeldtPlanoversikt(mockOversiktDataTomForSM),
    );
    const user = userEvent.setup();

    await renderAsync(OversiktInnholdForSykmeldt());

    const kort = within(
      screen.getByRole("region", { name: /dette kan du bidra med/i }),
    );
    expect(kort.queryByRole("list")).not.toBeInTheDocument();

    kort.getByRole("button").focus();
    await user.keyboard("{Enter}");
    expect(kort.getByRole("list")).toBeVisible();

    await user.keyboard(" ");
    expect(kort.queryByRole("list")).not.toBeInTheDocument();
  });

  test("viser nyeste plan som aktiv og resten under vedtatt heading", async () => {
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      lagSykmeldtPlanoversikt(mockOversiktDataMedPlanerForSM),
    );

    await renderAsync(OversiktInnholdForSykmeldt());

    const heading = screen.getByRole("heading", {
      name: "Tidligere oppfølgingsplaner",
      level: 3,
    });
    const infoMessage = screen.getByText(
      /oppfølgingsplaner blir utilgjengelige/,
    );
    expect(
      screen.queryByRole("heading", { name: "Historikk" }),
    ).not.toBeInTheDocument();
    expect(
      heading.compareDocumentPosition(infoMessage) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  test("viser seksmånedersinformasjon også når bare aktiv plan finnes", async () => {
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      lagSykmeldtPlanoversikt(mockOversiktDataOnlyActiveForSM),
    );

    await renderAsync(OversiktInnholdForSykmeldt());

    expect(
      screen.getByText(
        /Aktive og tidligere oppfølgingsplaner blir utilgjengelige når du ikke har hatt sykmelding hos arbeidsgiveren på 6 måneder/,
      ),
    ).toBeInTheDocument();
  });

  test("viser veiledning og samtaleguide for sykmeldte", async () => {
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      lagSykmeldtPlanoversikt(mockOversiktDataMedPlanerForSM),
    );

    await renderAsync(OversiktInnholdForSykmeldt());

    const medvirkningsplikt = screen.getByText("medvirkningsplikt");
    expect(medvirkningsplikt.tagName).toBe("STRONG");
    expect(medvirkningsplikt.closest("p")).toHaveTextContent(
      "På denne siden finner du oppfølgingsplanene du og lederen din lager sammen. Som sykmeldt har du det som kalles medvirkningsplikt. Det innebærer at du tar ansvar for å komme frem til løsninger som kan gjøre det lettere å komme tilbake i jobb. Lederen din er den som har hovedansvaret, men du har et ansvar for å bidra.",
    );
    expect(
      screen.getByRole("heading", { name: "Dette kan du bidra med" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Ha kontakt med og delta i møter med lederen din."),
    ).toBeInTheDocument();
    const samtaleguideLink = screen.getByRole("link", {
      name: "Få hjelp med forberedelsene til møtet om oppfølgingsplan",
    });
    expect(samtaleguideLink).toHaveAttribute(
      "href",
      expect.stringContaining("Samtaleguide"),
    );
    expect(samtaleguideLink.closest("[data-color]")).toHaveAttribute(
      "data-color",
      "accent",
    );
    expect(screen.getByText("idebanken.org")).toHaveAttribute(
      "data-color",
      "meta-purple",
    );
  });

  test("viser gjeldende vurdering både som status og registrert innslag", async () => {
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      lagSykmeldtPlanoversikt(mockOversiktDataMedUnntaksvurderingerForSM),
    );

    await renderAsync(OversiktInnholdForSykmeldt());

    expect(
      screen.getAllByRole("heading", {
        name: "Nav har fått melding om at det ikke er behov for oppfølgingsplan",
        level: 3,
      }),
    ).toHaveLength(2);
    expect(
      screen.getByRole("heading", {
        name: "Tidligere oppfølgingsplaner",
        level: 3,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("heading", {
        name: "Ikke aktuelt med oppfølgingsplan nå",
        level: 4,
      }),
    ).toHaveLength(2);
    expect(screen.getByText("Virksomhet: Holmen skole")).toBeInTheDocument();
    expect(
      screen.getByText("Virksomhet: Org.nr. 987654321"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Du har ikke en oppfølgingsplan" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "Få hjelp med forberedelsene til møtet om oppfølgingsplan",
      }),
    ).toBeInTheDocument();
  });

  test("viser gjeldende vurdering og tidligere plan fra samme virksomhet", async () => {
    const virksomhetMedUnntak =
      mockOversiktDataMedUnntaksvurderingerForSM.virksomheter[0];
    const virksomhetMedPlan = mockOversiktDataMedPlanerForSM.virksomheter[0];
    const gjeldendeUnntak = virksomhetMedUnntak?.oppfolgingsplanhendelser[0];
    const tidligerePlan = virksomhetMedPlan?.oppfolgingsplanhendelser[0];

    if (!virksomhetMedUnntak || !gjeldendeUnntak || !tidligerePlan) {
      throw new Error("Forventet mockdata for unntak og tidligere plan");
    }

    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      lagSykmeldtPlanoversikt({
        virksomhetsnumreMedAktivSykmelding: [
          virksomhetMedUnntak.virksomhet.orgNumber,
        ],
        virksomheter: [
          {
            virksomhet: virksomhetMedUnntak.virksomhet,
            oppfolgingsplanhendelser: [gjeldendeUnntak, tidligerePlan],
          },
        ],
      }),
    );

    await renderAsync(OversiktInnholdForSykmeldt());

    expect(
      screen.getByRole("heading", {
        name: "Nav har fått melding om at det ikke er behov for oppfølgingsplan",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Tidligere oppfølgingsplaner" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: "Ikke aktuelt med oppfølgingsplan nå",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Holmen skole" })).toHaveAttribute(
      "href",
      `/sykmeldt/tidligere-planer/${tidligerePlan.id}`,
    );
  });

  test("prioriterer unntaksforberedelse når én virksomhet har plan og en annen har unntak", async () => {
    const virksomhetMedAktivPlan =
      mockOversiktDataOnlyActiveForSM.virksomheter[0];
    const virksomhetMedUnntak =
      mockOversiktDataMedUnntaksvurderingerForSM.virksomheter[1];

    if (!virksomhetMedAktivPlan || !virksomhetMedUnntak) {
      throw new Error("Forventet mockdata for aktiv plan og unntak");
    }

    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      lagSykmeldtPlanoversikt({
        virksomhetsnumreMedAktivSykmelding: [
          virksomhetMedAktivPlan.virksomhet.orgNumber,
          virksomhetMedUnntak.virksomhet.orgNumber,
        ],
        virksomheter: [virksomhetMedAktivPlan, virksomhetMedUnntak],
      }),
    );

    await renderAsync(OversiktInnholdForSykmeldt());

    expect(
      screen.getAllByRole("link", {
        name: "Få hjelp med forberedelsene til møtet om oppfølgingsplan",
      }),
    ).toHaveLength(1);
  });

  test("viser veiledning og unntak fra alle virksomheter", async () => {
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      lagSykmeldtPlanoversikt(mockOversiktDataMedUnntaksvurderingerForSM),
    );

    await renderAsync(OversiktInnholdForSykmeldt());

    expect(
      screen.getAllByRole("heading", {
        name: "Nav har fått melding om at det ikke er behov for oppfølgingsplan",
      }),
    ).toHaveLength(2);
    expect(
      screen.getByRole("heading", { name: "Dette kan du bidra med" }),
    ).toBeInTheDocument();
  });

  test("viser Lumi-surveyen når den sykmeldte har et gjeldende unntak", async () => {
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      lagSykmeldtPlanoversikt(mockOversiktDataMedUnntaksvurderingerForSM),
    );

    await renderAsync(OversiktInnholdForSykmeldt());

    expect(
      await screen.findByRole("button", { name: "Gi tilbakemelding" }),
    ).toBeInTheDocument();
  });

  test("viser ikke Lumi-surveyen uten gjeldende unntak", async () => {
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      lagSykmeldtPlanoversikt(mockOversiktDataMedPlanerForSM),
    );

    await renderAsync(OversiktInnholdForSykmeldt());

    expect(
      screen.queryByRole("button", { name: "Gi tilbakemelding" }),
    ).not.toBeInTheDocument();
  });
});

describe("OversiktInnholdForSykmeldt – be lederen om en oppfølgingsplan", () => {
  type Virksomhetsoversikt =
    OppfolgingsplanerOversiktForSM["virksomheter"][number];

  const holmenSkole = { orgNumber: "123456789", orgName: "Holmen skole" };
  const otherVirksomhet = { orgNumber: "987654321", orgName: null };
  const kanBeOmPlan = { kanBeOmPlan: true, opprettetTidspunkt: null };
  const sent = {
    kanBeOmPlan: false,
    opprettetTidspunkt: "2025-01-22T12:33:00Z",
  };
  const unntak = {
    type: "PLAN_IKKE_NODVENDIG" as const,
    id: "323e4567-e89b-12d3-a456-426614174010",
    meldtTidspunkt: "2026-02-10T09:12:00Z",
    meldtAv: { navn: "Maren Hegna", rolle: "ARBEIDSGIVER" as const },
  };
  const beOmPlanButton = {
    name: /^Be lederen din om en oppfølgingsplan/,
  } as const;

  function planoversiktWith(...virksomheter: Virksomhetsoversikt[]) {
    return lagSykmeldtPlanoversikt({
      virksomhetsnumreMedAktivSykmelding: virksomheter.map(
        ({ virksomhet }) => virksomhet.orgNumber,
      ),
      virksomheter,
    });
  }

  function withoutPlan(
    foresporselOmPlan: Virksomhetsoversikt["foresporselOmPlan"],
    virksomhet: Virksomhetsoversikt["virksomhet"] = holmenSkole,
  ): Virksomhetsoversikt {
    return { virksomhet, oppfolgingsplanhendelser: [], foresporselOmPlan };
  }

  async function tabTo(
    user: ReturnType<typeof userEvent.setup>,
    element: HTMLElement,
  ) {
    for (
      let step = 0;
      step < 20 && document.activeElement !== element;
      step++
    ) {
      await user.tab();
    }
    expect(element).toHaveFocus();
  }

  beforeEach(() => {
    vi.clearAllMocks();
    // Also drops queued one-time implementations from earlier tests.
    mockSendForesporselOmPlan.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  test("tilbyr knappen i varselet når virksomheten ikke har en aktiv plan", async () => {
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      planoversiktWith(withoutPlan(kanBeOmPlan)),
    );

    await renderAsync(OversiktInnholdForSykmeldt());

    const heading = screen.getByRole("heading", {
      name: /Du har ikke en aktiv oppfølgingsplan$/,
    });
    expect(heading.closest("[data-color]")).toHaveAttribute(
      "data-color",
      "info",
    );
    expect(
      screen.getByText(
        "Du har ingen oppfølgingsplan på denne siden. Hvis du mener det er behov for å lage en plan nå, kan du be lederen din om å begynne på en oppfølgingsplan. Når du trykker på knappen nedenfor, sendes et varsel til lederen din.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", beOmPlanButton)).toBeInTheDocument();
  });

  test("tilbyr knappen i unntakskortet når lederen har meldt at plan ikke er nødvendig", async () => {
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      planoversiktWith({
        virksomhet: holmenSkole,
        oppfolgingsplanhendelser: [unntak],
        foresporselOmPlan: kanBeOmPlan,
      }),
    );

    await renderAsync(OversiktInnholdForSykmeldt());

    const unntakCard = screen
      .getByRole("heading", {
        name: "Nav har fått melding om at det ikke er behov for oppfølgingsplan",
      })
      .closest("article");
    if (!unntakCard) throw new Error("Expected the unntak card");

    expect(
      within(unntakCard).getByText(
        /Dersom det ikke stemmer, anbefaler vi at du ber lederen din om å begynne på en oppfølgingsplan\. Når du trykker på knappen nedenfor, sendes et varsel til lederen din\./,
      ),
    ).toBeInTheDocument();
    expect(
      within(unntakCard).getByRole("button", beOmPlanButton),
    ).toBeInTheDocument();
  });

  test.each<{
    description: string;
    virksomhet: Virksomhetsoversikt;
    expectedText: string | RegExp;
  }>([
    {
      description: "varselet",
      virksomhet: withoutPlan(undefined),
      expectedText:
        "Dersom du og lederen din ikke har laget en plan ennå, kan du be om at dere gjør det sammen.",
    },
    {
      description: "unntakskortet",
      virksomhet: {
        virksomhet: holmenSkole,
        oppfolgingsplanhendelser: [unntak],
      },
      expectedText:
        /Dersom det ikke stemmer, anbefaler vi at du tar kontakt med lederen din\.$/,
    },
  ])(
    "viser $description som i dag når backend ikke sender foresporselOmPlan",
    async ({ virksomhet, expectedText }) => {
      mockHentSykmeldtPlanoversikt.mockResolvedValue(
        planoversiktWith(virksomhet),
      );

      await renderAsync(OversiktInnholdForSykmeldt());

      expect(screen.getByText(expectedText)).toBeInTheDocument();
      expect(
        screen.queryByRole("button", beOmPlanButton),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    },
  );

  test("viser kvittering med tidspunktet fra backend i stedet for knappen", async () => {
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      planoversiktWith(withoutPlan(sent)),
    );

    await renderAsync(OversiktInnholdForSykmeldt());

    expect(
      screen.getByText(
        "Varsel sendt til lederen din 22. januar 2025 kl. 13:33",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/knappen nedenfor/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", beOmPlanButton),
    ).not.toBeInTheDocument();
    expect(document.body).toHaveFocus();
  });

  test("viser virksomhetsnavnet i varselet når sykmeldt har flere virksomheter", async () => {
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      planoversiktWith(
        withoutPlan(kanBeOmPlan),
        withoutPlan(kanBeOmPlan, otherVirksomhet),
      ),
    );

    await renderAsync(OversiktInnholdForSykmeldt());

    expect(
      screen.getByRole("heading", {
        name: /Du har ikke en aktiv oppfølgingsplan hos Holmen skole$/,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /Du har ikke en aktiv oppfølgingsplan hos arbeidsgiveren med org\.nr\. 987654321$/,
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Du har ingen oppfølgingsplan på denne siden/),
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", beOmPlanButton)).toHaveLength(2);
  });

  test("viser virksomhetsnavnet når sykmeldt har flere virksomheter, også når bare én vises", async () => {
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      planoversiktWith(
        withoutPlan(kanBeOmPlan),
        withoutPlan(
          { kanBeOmPlan: false, opprettetTidspunkt: null },
          otherVirksomhet,
        ),
      ),
    );

    await renderAsync(OversiktInnholdForSykmeldt());

    expect(
      screen.getByRole("heading", {
        name: /Du har ikke en aktiv oppfølgingsplan hos Holmen skole$/,
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button", beOmPlanButton)).toHaveLength(1);
  });

  test("skiller knappene når virksomheter har samme navn eller mangler navn", async () => {
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      planoversiktWith(
        withoutPlan(kanBeOmPlan),
        withoutPlan(kanBeOmPlan, {
          orgNumber: "111111111",
          orgName: "Holmen skole",
        }),
        withoutPlan(kanBeOmPlan, { orgNumber: "987654321", orgName: " " }),
      ),
    );

    await renderAsync(OversiktInnholdForSykmeldt());

    for (const virksomhetsnavn of [
      "Holmen skole (org.nr. 123456789)",
      "Holmen skole (org.nr. 111111111)",
      "arbeidsgiveren med org.nr. 987654321",
    ]) {
      expect(
        screen.getByRole("button", {
          name: `Be lederen din om en oppfølgingsplan, ${virksomhetsnavn}`,
        }),
      ).toBeInTheDocument();
    }
  });

  test("sender for riktig virksomhet med tastaturet og fortsetter fra kvitteringen", async () => {
    mockSendForesporselOmPlan.mockResolvedValue({ error: null });
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      planoversiktWith(
        withoutPlan(kanBeOmPlan),
        withoutPlan(kanBeOmPlan, otherVirksomhet),
      ),
    );
    const user = userEvent.setup();
    const { rerender } = await renderAsync(OversiktInnholdForSykmeldt());

    await tabTo(
      user,
      screen.getByRole("button", {
        name: "Be lederen din om en oppfølgingsplan, Holmen skole",
      }),
    );
    await user.keyboard("{Enter}");

    expect(mockSendForesporselOmPlan).toHaveBeenCalledWith("123456789");

    // The server action calls refresh(), which renders the page with new data.
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      planoversiktWith(
        withoutPlan(sent),
        withoutPlan(kanBeOmPlan, otherVirksomhet),
      ),
    );
    rerender(await OversiktInnholdForSykmeldt());

    const receipt = screen.getByText(
      "Varsel sendt til lederen din 22. januar 2025 kl. 13:33",
    );
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toContainElement(receipt);

    await user.tab();
    expect(
      screen.getByRole("button", {
        name: "Be lederen din om en oppfølgingsplan, arbeidsgiveren med org.nr. 987654321",
      }),
    ).toHaveFocus();
  });

  test.each([
    {
      description: "når backend avviser forespørselen",
      simulateFailure: () =>
        mockSendForesporselOmPlan.mockResolvedValue({
          error: { type: "INTERNAL_SERVER_ERROR" },
        }),
      errorMessage:
        "Vi kunne ikke sende varselet til lederen din. Prøv igjen senere.",
    },
    {
      description: "når forbindelsen til tjenesten brytes",
      simulateFailure: () =>
        mockSendForesporselOmPlan.mockRejectedValue(
          new TypeError("Failed to fetch"),
        ),
      errorMessage:
        "Vi fikk ikke kontakt med tjenesten. Sjekk nettverket ditt og prøv igjen.",
    },
    {
      description: "når backend ikke finner nærmeste leder",
      simulateFailure: () =>
        mockSendForesporselOmPlan.mockResolvedValue({
          error: { type: "NARMESTE_LEDER_NOT_FOUND" },
        }),
      errorMessage:
        "Vi kunne ikke sende varselet, fordi vi ikke vet hvem som er lederen din. Kontakt arbeidsgiveren din og be om en oppfølgingsplan.",
    },
  ])(
    "viser feilmelding og lar sykmeldt prøve igjen $description",
    async ({ simulateFailure, errorMessage }) => {
      simulateFailure();
      mockHentSykmeldtPlanoversikt.mockResolvedValue(
        planoversiktWith(withoutPlan(kanBeOmPlan)),
      );
      const user = userEvent.setup();
      await renderAsync(OversiktInnholdForSykmeldt());

      await user.click(screen.getByRole("button", beOmPlanButton));

      expect(await screen.findByRole("alert")).toHaveTextContent(errorMessage);
      expect(screen.getByRole("button", beOmPlanButton)).toBeEnabled();
    },
  );

  test("kunngjør hver feil og gir knappen fokus igjen, slik at sykmeldt kan prøve på nytt med tastaturet", async () => {
    const failure: FetchUpdateResult = {
      error: { type: "INTERNAL_SERVER_ERROR" },
    };
    const pendingAttempts: Array<(result: FetchUpdateResult) => void> = [];
    mockSendForesporselOmPlan.mockImplementation(
      () =>
        new Promise((resolve) => {
          pendingAttempts.push(resolve);
        }),
    );
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      planoversiktWith(withoutPlan(kanBeOmPlan)),
    );
    const user = userEvent.setup();
    await renderAsync(OversiktInnholdForSykmeldt());
    await tabTo(user, screen.getByRole("button", beOmPlanButton));

    try {
      for (const attempt of [1, 2]) {
        await user.keyboard("{Enter}");
        await waitFor(() =>
          expect(mockSendForesporselOmPlan).toHaveBeenCalledTimes(attempt),
        );
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
        // Browsers move focus to body when the loading button is disabled.
        (document.activeElement as HTMLElement | null)?.blur();

        pendingAttempts.shift()?.(failure);

        expect(await screen.findByRole("alert")).toHaveTextContent(
          "Vi kunne ikke sende varselet til lederen din. Prøv igjen senere.",
        );
        await waitFor(() =>
          expect(screen.getByRole("button", beOmPlanButton)).toHaveFocus(),
        );
      }
    } finally {
      // An unresolved async action would also hold back later tests' actions.
      for (const resolve of pendingAttempts) resolve(failure);
    }
  });

  test("tar ikke fokuset fra kontrollen sykmeldt har gått videre til, men leser opp kvitteringen", async () => {
    let resolveRequest: ((result: FetchUpdateResult) => void) | undefined;
    mockSendForesporselOmPlan.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      planoversiktWith(withoutPlan(kanBeOmPlan)),
    );
    const user = userEvent.setup();
    const { rerender } = await renderAsync(OversiktInnholdForSykmeldt());
    const button = screen.getByRole("button", beOmPlanButton);
    await tabTo(user, button);
    await user.keyboard("{Enter}");
    await waitFor(() => expect(mockSendForesporselOmPlan).toHaveBeenCalled());

    let control: Element | null;
    try {
      // Browsers move focus to body when the loading button is disabled.
      (document.activeElement as HTMLElement | null)?.blur();
      await user.tab();
      control = document.activeElement;
      expect(control).not.toBe(document.body);
      // The region must exist before the receipt, or screen readers miss it.
      expect(screen.getByRole("status")).toBeEmptyDOMElement();
    } finally {
      resolveRequest?.({ error: null });
    }
    await waitFor(() => expect(button).toBeEnabled());

    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      planoversiktWith(withoutPlan(sent)),
    );
    rerender(await OversiktInnholdForSykmeldt());

    expect(
      screen.getByText(
        "Varsel sendt til lederen din 22. januar 2025 kl. 13:33",
      ),
    ).toBeInTheDocument();
    expect(control).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Varsel sendt til lederen din 22. januar 2025 kl. 13:33, Holmen skole",
    );
  });

  test("skiller unntakskortene når virksomheter har samme navn eller mangler navn", async () => {
    const withUnntak = (
      virksomhet: Virksomhetsoversikt["virksomhet"],
    ): Virksomhetsoversikt => ({
      virksomhet,
      oppfolgingsplanhendelser: [
        { ...unntak, id: `unntak-${virksomhet.orgNumber}` },
      ],
      foresporselOmPlan: kanBeOmPlan,
    });
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      planoversiktWith(
        withUnntak(holmenSkole),
        withUnntak({ orgNumber: "111111111", orgName: "Holmen skole" }),
        withUnntak({ orgNumber: "987654321", orgName: " " }),
      ),
    );

    await renderAsync(OversiktInnholdForSykmeldt());

    for (const [expectedText, virksomhetsnavn] of [
      [
        /^Lederen din i Holmen skole \(org\.nr\. 123456789\) har meldt fra/,
        "Holmen skole (org.nr. 123456789)",
      ],
      [
        /^Lederen din i Holmen skole \(org\.nr\. 111111111\) har meldt fra/,
        "Holmen skole (org.nr. 111111111)",
      ],
      [
        /^Lederen din hos arbeidsgiveren med org\.nr\. 987654321 har meldt fra/,
        "arbeidsgiveren med org.nr. 987654321",
      ],
    ] as const) {
      expect(screen.getByText(expectedText)).toBeInTheDocument();
      expect(
        screen.getByRole("button", {
          name: `Be lederen din om en oppfølgingsplan, ${virksomhetsnavn}`,
        }),
      ).toBeInTheDocument();
    }
  });

  test("lar ikke en senere kvittering ta fokus etter en mislykket forespørsel", async () => {
    mockSendForesporselOmPlan.mockResolvedValue({
      error: { type: "INTERNAL_SERVER_ERROR" },
    });
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      planoversiktWith(withoutPlan(kanBeOmPlan)),
    );
    const user = userEvent.setup();
    const { rerender } = await renderAsync(OversiktInnholdForSykmeldt());
    await user.click(screen.getByRole("button", beOmPlanButton));
    await screen.findByRole("alert");

    // Another refresh shows a receipt without a new action from the user.
    mockHentSykmeldtPlanoversikt.mockResolvedValue(
      planoversiktWith(withoutPlan(sent)),
    );
    rerender(await OversiktInnholdForSykmeldt());

    expect(
      screen.getByText(
        "Varsel sendt til lederen din 22. januar 2025 kl. 13:33",
      ),
    ).toBeInTheDocument();
    expect(document.body).toHaveFocus();
  });
});
