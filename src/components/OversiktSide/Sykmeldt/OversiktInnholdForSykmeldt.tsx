import { BodyLong, InlineMessage, LocalAlert, VStack } from "@navikt/ds-react";
import {
  LocalAlertContent,
  LocalAlertHeader,
  LocalAlertTitle,
} from "@navikt/ds-react/LocalAlert";
import type { ReactNode } from "react";
import {
  getSMAktivPlanHref,
  getSMTidligerePlanHref,
} from "@/common/route-hrefs";
import { UnntakLumiSurvey } from "@/components/LumiSurvey/UnntakLumiSurvey";
import PlanIkkeNodvendigInnslag from "@/components/OversiktSide/PlanListe/PlanIkkeNodvendigInnslag";
import AktivPlanLinkCard from "@/components/OversiktSide/PlanListe/PlanLinkCard/AktivPlanLinkCard";
import TidligerePlanLinkCard from "@/components/OversiktSide/PlanListe/PlanLinkCard/TidligerePlanLinkCard";
import PlanListeDel from "@/components/OversiktSide/PlanListe/PlanListeDel";
import { UnntaksvurderingInfoCard } from "@/components/OversiktSide/PlanListe/UnntaksvurderingInfoCard";
import { hentSykmeldtPlanoversikt } from "@/server/fetchData/sykmeldt/hentSykmeldtPlanoversikt";
import type {
  ForesporselOmPlanState,
  GjeldendeForVirksomhet,
  SykmeldtPlanoversikt,
} from "@/server/fetchData/sykmeldt/lagSykmeldtPlanoversikt";
import { createDistinctVirksomhetsnavn } from "@/ui-helpers/virksomhetsnavn";
import {
  ForesporselOmPlanAction,
  ForesporselOmPlanFocusProvider,
} from "./ForesporselOmPlanAction";
import {
  DetteKanDuBidraMed,
  ForberedelseTilSamtale,
} from "./SykmeldtInformasjon";
import { SykmeldtIntroduksjon } from "./SykmeldtOversiktIntroduksjon";

export default async function OversiktInnholdForSykmeldt() {
  const oversikt = await hentSykmeldtPlanoversikt();
  const harUnntak = harGjeldendeUnntak(oversikt);

  return (
    <>
      <SykmeldtIntroduksjon />
      <DetteKanDuBidraMed />
      <SykmeldtPlanListe oversikt={oversikt} />
      <ForberedelseTilSamtale
        variant={harUnntak ? "gjeldende-unntak" : "standard"}
      />
      {harUnntak && <UnntakLumiSurvey />}
    </>
  );
}

function harGjeldendeUnntak({ gjeldende }: SykmeldtPlanoversikt): boolean {
  return gjeldende.some(
    ({ hendelse }) => hendelse?.type === "PLAN_IKKE_NODVENDIG",
  );
}

function SykmeldtPlanListe({
  oversikt: {
    gjeldende,
    tidligereHendelser,
    harFerdigstiltePlaner,
    hasMultipleVirksomheter,
  },
}: {
  oversikt: SykmeldtPlanoversikt;
}) {
  const virksomhetsnavnFor = createDistinctVirksomhetsnavn(
    gjeldende.map(({ organization }) => organization),
  );

  return (
    <section className="mb-8">
      {gjeldende.length === 0 && (
        <IngenAktivPlanAlert
          title="Du har ikke en aktiv oppfølgingsplan"
          className="mb-8"
        >
          Dersom du og lederen din ikke har laget en plan ennå, kan du be om at
          dere gjør det sammen.
        </IngenAktivPlanAlert>
      )}
      {gjeldende.length > 0 && (
        <PlanListeDel>
          <ForesporselOmPlanFocusProvider>
            <VStack gap="space-16">
              {gjeldende.map((virksomhet) => (
                <GjeldendeContent
                  key={virksomhet.organization.orgNumber}
                  virksomhet={virksomhet}
                  virksomhetsnavn={virksomhetsnavnFor(virksomhet.organization)}
                  showVirksomhetsnavn={hasMultipleVirksomheter}
                />
              ))}
            </VStack>
          </ForesporselOmPlanFocusProvider>
        </PlanListeDel>
      )}
      {tidligereHendelser.length > 0 && (
        <PlanListeDel heading="Tidligere oppfølgingsplaner">
          <VStack gap="space-16">
            {tidligereHendelser.map(({ organization, hendelse }) =>
              hendelse.type === "FERDIGSTILT_PLAN" ? (
                <TidligerePlanLinkCard
                  key={hendelse.id}
                  tidligerePlan={hendelse}
                  linkCardTitle={organization.orgName ?? organization.orgNumber}
                  href={getSMTidligerePlanHref(hendelse.id)}
                />
              ) : (
                <PlanIkkeNodvendigInnslag
                  key={hendelse.id}
                  unntak={{ ...hendelse, organization }}
                  visOrganisasjon
                />
              ),
            )}
          </VStack>
        </PlanListeDel>
      )}
      {harFerdigstiltePlaner && (
        <InlineMessage status="info" className="mt-4">
          Aktive og tidligere oppfølgingsplaner blir utilgjengelige når du ikke
          har hatt sykmelding hos arbeidsgiveren på 6 måneder. Åpne planen og
          velg «Vis PDF» for å lagre en kopi.
        </InlineMessage>
      )}
    </section>
  );
}

function GjeldendeContent({
  virksomhet: { organization, hendelse, foresporselOmPlan },
  virksomhetsnavn,
  showVirksomhetsnavn,
}: {
  virksomhet: GjeldendeForVirksomhet;
  /** Distinguishes the virksomhet from the others in the overview. */
  virksomhetsnavn: string;
  showVirksomhetsnavn: boolean;
}) {
  if (hendelse?.type === "FERDIGSTILT_PLAN") {
    return (
      <AktivPlanLinkCard
        aktivPlan={hendelse}
        linkCardTitle={organization.orgName ?? organization.orgNumber}
        href={getSMAktivPlanHref(hendelse.id)}
      />
    );
  }

  if (hendelse?.type === "PLAN_IKKE_NODVENDIG") {
    return (
      <UnntaksvurderingInfoCard
        unntaksvurdering={{ ...hendelse, organization }}
        virksomhetsnavn={virksomhetsnavn}
        foresporselOmPlan={foresporselOmPlan}
      />
    );
  }

  const title = showVirksomhetsnavn
    ? `Du har ikke en aktiv oppfølgingsplan hos ${virksomhetsnavn}`
    : "Du har ikke en aktiv oppfølgingsplan";

  return (
    <IngenAktivPlanAlert title={title}>
      {foresporselOmPlan ? (
        <IngenAktivPlanForesporsel
          organisasjonsnummer={organization.orgNumber}
          virksomhetsnavn={virksomhetsnavn}
          foresporselOmPlan={foresporselOmPlan}
          showNoPlanOnPage={!showVirksomhetsnavn}
        />
      ) : (
        "Dersom du og lederen din ikke har laget en plan ennå, kan du be om at dere gjør det sammen."
      )}
    </IngenAktivPlanAlert>
  );
}

function IngenAktivPlanForesporsel({
  organisasjonsnummer,
  virksomhetsnavn,
  foresporselOmPlan,
  showNoPlanOnPage,
}: {
  organisasjonsnummer: string;
  virksomhetsnavn: string;
  foresporselOmPlan: ForesporselOmPlanState;
  /** False with several virksomheter, because their plans can be on the page. */
  showNoPlanOnPage: boolean;
}) {
  return (
    <VStack gap="space-16">
      <BodyLong>
        {showNoPlanOnPage && "Du har ingen oppfølgingsplan på denne siden. "}
        Hvis du mener det er behov for å lage en plan nå, kan du be lederen din
        om å begynne på en oppfølgingsplan.
        {foresporselOmPlan.status === "kan-be-om-plan" &&
          " Når du trykker på knappen nedenfor, sendes et varsel til lederen din."}
      </BodyLong>
      <ForesporselOmPlanAction
        organisasjonsnummer={organisasjonsnummer}
        virksomhetsnavn={virksomhetsnavn}
        state={foresporselOmPlan}
      />
    </VStack>
  );
}

function IngenAktivPlanAlert({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    // Shown on page load, so it is neither an announced alert nor a landmark.
    // role="none" survives the server-to-client props; undefined would be
    // dropped there, and LocalAlert would fall back to role="alert".
    <LocalAlert
      status="announcement"
      as="div"
      role="none"
      className={className}
    >
      <LocalAlertHeader>
        <LocalAlertTitle as="h3">{title}</LocalAlertTitle>
      </LocalAlertHeader>
      <LocalAlertContent>{children}</LocalAlertContent>
    </LocalAlert>
  );
}
