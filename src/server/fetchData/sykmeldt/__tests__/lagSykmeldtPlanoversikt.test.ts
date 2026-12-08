import { describe, expect, test } from "vitest";
import type { ForesporselOmPlan } from "@/schema/foresporselOmPlanSchema";
import type { OppfolgingsplanerOversiktForSM } from "@/schema/oversiktResponseSchemas";
import {
  type ForesporselOmPlanState,
  lagSykmeldtPlanoversikt,
} from "../lagSykmeldtPlanoversikt";

const organization = { orgNumber: "123456789", orgName: "Holmen skole" };
const plan = {
  type: "FERDIGSTILT_PLAN" as const,
  id: "223e4567-e89b-12d3-a456-426614174002",
  ferdigstiltTidspunkt: "2026-02-01T10:00:00Z",
  evalueringsDato: "2026-03-01",
  deltMedLegeTidspunkt: null,
  deltMedVeilederTidspunkt: null,
  stillingstittel: null,
  stillingsprosent: null,
};
const unntak = {
  type: "PLAN_IKKE_NODVENDIG" as const,
  id: "323e4567-e89b-12d3-a456-426614174010",
  meldtTidspunkt: "2026-01-01T10:00:00Z",
  meldtAv: { navn: "Maren Hegna", rolle: "ARBEIDSGIVER" as const },
};

function oversiktMed(
  ...oppfolgingsplanhendelser: OppfolgingsplanerOversiktForSM["virksomheter"][number]["oppfolgingsplanhendelser"]
): OppfolgingsplanerOversiktForSM {
  return {
    virksomhetsnumreMedAktivSykmelding: [organization.orgNumber],
    virksomheter: [{ virksomhet: organization, oppfolgingsplanhendelser }],
  };
}

describe("lagSykmeldtPlanoversikt", () => {
  test("tar med gjeldende hendelser fra alle virksomheter", () => {
    const annenOrganization = {
      orgNumber: "987654321",
      orgName: "Bjørk skole",
    };
    const resultat = lagSykmeldtPlanoversikt({
      virksomhetsnumreMedAktivSykmelding: [organization.orgNumber],
      virksomheter: [
        { virksomhet: organization, oppfolgingsplanhendelser: [plan] },
        {
          virksomhet: annenOrganization,
          oppfolgingsplanhendelser: [{ ...plan, id: "annen-plan" }],
        },
      ],
    });

    expect(resultat.gjeldende.map(({ hendelse }) => hendelse?.id)).toEqual([
      plan.id,
      "annen-plan",
    ]);
  });

  test("bruker første synlige hendelse som gjeldende uten egen statusutledning", () => {
    const resultat = lagSykmeldtPlanoversikt(oversiktMed(plan, unntak));

    expect(resultat.gjeldende.map(({ hendelse }) => hendelse?.id)).toEqual([
      plan.id,
    ]);
    expect(
      resultat.tidligereHendelser.map(({ hendelse }) => hendelse.id),
    ).toEqual([unntak.id]);
  });

  test("beholder gjeldende vurdering som registrert innslag", () => {
    const nyereUnntak = {
      ...unntak,
      meldtTidspunkt: "2026-03-01T10:00:00Z",
    };
    const resultat = lagSykmeldtPlanoversikt(oversiktMed(nyereUnntak, plan));

    expect(resultat.gjeldende[0]?.hendelse?.id).toBe(nyereUnntak.id);
    expect(
      resultat.tidligereHendelser.map(({ hendelse }) => hendelse.id),
    ).toEqual([nyereUnntak.id, plan.id]);
  });

  test.each<{
    description: string;
    foresporselOmPlan: ForesporselOmPlan | undefined;
    expected: ForesporselOmPlanState | null;
  }>([
    {
      description: "tilbyr knappen når backend tillater forespørsel",
      foresporselOmPlan: { kanBeOmPlan: true, opprettetTidspunkt: null },
      expected: { status: "kan-be-om-plan" },
    },
    {
      description: "viser kvitteringen når forespørselen er sendt",
      foresporselOmPlan: {
        kanBeOmPlan: false,
        opprettetTidspunkt: "2025-01-22T12:33:00Z",
      },
      expected: {
        status: "sent",
        opprettetTidspunkt: "2025-01-22T12:33:00Z",
      },
    },
    {
      description: "tilbyr knappen når backend tillater en ny forespørsel",
      foresporselOmPlan: {
        kanBeOmPlan: true,
        opprettetTidspunkt: "2025-01-22T12:33:00Z",
      },
      expected: { status: "kan-be-om-plan" },
    },
    {
      description:
        "utelater virksomheten når backend ikke tillater forespørsel",
      foresporselOmPlan: { kanBeOmPlan: false, opprettetTidspunkt: null },
      expected: null,
    },
    {
      description: "utelater virksomheten når backend ikke sender status",
      foresporselOmPlan: undefined,
      expected: null,
    },
  ])(
    "$description for virksomhet uten plan eller unntak",
    ({ foresporselOmPlan, expected }) => {
      const result = lagSykmeldtPlanoversikt({
        virksomhetsnumreMedAktivSykmelding: [organization.orgNumber],
        virksomheter: [
          {
            virksomhet: organization,
            oppfolgingsplanhendelser: [],
            foresporselOmPlan,
          },
        ],
      });

      expect(result.gjeldende).toEqual(
        expected === null
          ? []
          : [{ organization, hendelse: null, foresporselOmPlan: expected }],
      );
    },
  );

  test("viser aktiv plan uten forespørsel selv om backend tillater forespørsel", () => {
    const result = lagSykmeldtPlanoversikt({
      virksomhetsnumreMedAktivSykmelding: [organization.orgNumber],
      virksomheter: [
        {
          virksomhet: organization,
          oppfolgingsplanhendelser: [plan],
          foresporselOmPlan: { kanBeOmPlan: true, opprettetTidspunkt: null },
        },
      ],
    });

    expect(result.gjeldende).toEqual([
      { organization, hendelse: plan, foresporselOmPlan: null },
    ]);
  });
});
