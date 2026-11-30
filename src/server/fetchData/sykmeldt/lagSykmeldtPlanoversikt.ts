import type { ForesporselOmPlan } from "@/schema/foresporselOmPlanSchema";
import type { OppfolgingsplanHendelse } from "@/schema/oppfolgingsplanhendelseSchemas";
import type { OrganizationDetails } from "@/schema/organizationDetailsSchema";
import type { OppfolgingsplanerOversiktForSM } from "@/schema/oversiktResponseSchemas";

export interface OppfolgingsplanHendelseForVirksomhet {
  organization: OrganizationDetails;
  hendelse: OppfolgingsplanHendelse;
}

export type ForesporselOmPlanState =
  | { status: "kan-be-om-plan" }
  | { status: "sent"; opprettetTidspunkt: string };

export interface GjeldendeForVirksomhet {
  organization: OrganizationDetails;
  /** Null when the virksomhet has neither a plan nor an unntak. */
  hendelse: OppfolgingsplanHendelse | null;
  /** Null when the sykmeldt can neither ask for a plan nor see a receipt. */
  foresporselOmPlan: ForesporselOmPlanState | null;
}

export interface SykmeldtPlanoversikt {
  gjeldende: GjeldendeForVirksomhet[];
  tidligereHendelser: OppfolgingsplanHendelseForVirksomhet[];
  harFerdigstiltePlaner: boolean;
  /** "Lederen din" is ambiguous with several virksomheter, even if one is shown. */
  hasMultipleVirksomheter: boolean;
}

export function lagSykmeldtPlanoversikt(
  oversikt: OppfolgingsplanerOversiktForSM,
): SykmeldtPlanoversikt {
  const virksomheter = oversikt.virksomheter.map(
    ({ virksomhet, oppfolgingsplanhendelser, foresporselOmPlan }) => ({
      organization: virksomhet,
      oppfolgingsplanhendelser,
      // The newest ferdigstilt plan is shown as the aktiv plan, so there is
      // no plan to ask for (see foresporselOmPlanSchema).
      foresporselOmPlan:
        oppfolgingsplanhendelser[0]?.type !== "FERDIGSTILT_PLAN"
          ? toForesporselOmPlanState(foresporselOmPlan)
          : null,
    }),
  );

  const gjeldende = virksomheter
    .filter(
      ({ oppfolgingsplanhendelser, foresporselOmPlan }) =>
        oppfolgingsplanhendelser.length > 0 || foresporselOmPlan !== null,
    )
    .map(({ organization, oppfolgingsplanhendelser, foresporselOmPlan }) => ({
      organization,
      hendelse: oppfolgingsplanhendelser[0] ?? null,
      foresporselOmPlan,
    }));

  const tidligereHendelser = virksomheter
    .flatMap(({ organization, oppfolgingsplanhendelser }) =>
      oppfolgingsplanhendelser
        .filter((hendelse, index) => {
          const erGjeldende = index === 0;
          const vurderingVisesSomInnslag =
            hendelse.type === "PLAN_IKKE_NODVENDIG";

          return !erGjeldende || vurderingVisesSomInnslag;
        })
        .map((hendelse) => ({ organization, hendelse })),
    )
    .sort(
      (a, b) =>
        Date.parse(hendelseTidspunkt(b.hendelse)) -
        Date.parse(hendelseTidspunkt(a.hendelse)),
    );

  return {
    gjeldende,
    tidligereHendelser,
    harFerdigstiltePlaner: virksomheter.some(({ oppfolgingsplanhendelser }) =>
      oppfolgingsplanhendelser.some(
        (hendelse) => hendelse.type === "FERDIGSTILT_PLAN",
      ),
    ),
    hasMultipleVirksomheter:
      new Set([
        ...virksomheter.map(({ organization }) => organization.orgNumber),
        ...oversikt.virksomhetsnumreMedAktivSykmelding,
      ]).size > 1,
  };
}

/** Backend decides whether a new forespørsel is allowed. */
function toForesporselOmPlanState(
  foresporselOmPlan: ForesporselOmPlan | undefined,
): ForesporselOmPlanState | null {
  if (foresporselOmPlan?.kanBeOmPlan) {
    return { status: "kan-be-om-plan" };
  }

  return foresporselOmPlan?.opprettetTidspunkt
    ? {
        status: "sent",
        opprettetTidspunkt: foresporselOmPlan.opprettetTidspunkt,
      }
    : null;
}

function hendelseTidspunkt(hendelse: OppfolgingsplanHendelse): string {
  return hendelse.type === "FERDIGSTILT_PLAN"
    ? hendelse.ferdigstiltTidspunkt
    : hendelse.meldtTidspunkt;
}
