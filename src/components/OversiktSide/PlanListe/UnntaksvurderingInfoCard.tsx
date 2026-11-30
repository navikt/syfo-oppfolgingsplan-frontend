import { InformationSquareIcon } from "@navikt/aksel-icons";
import { BodyLong, Link, VStack } from "@navikt/ds-react";
import {
  InfoCard,
  InfoCardContent,
  InfoCardHeader,
  InfoCardTitle,
} from "@navikt/ds-react/InfoCard";
import { ForesporselOmPlanAction } from "@/components/OversiktSide/Sykmeldt/ForesporselOmPlanAction";
import type { UnntaksvurderingMetadata } from "@/schema/unntaksvurderingSchemas";
import type { ForesporselOmPlanState } from "@/server/fetchData/sykmeldt/lagSykmeldtPlanoversikt";
import {
  getVirksomhetsnavn,
  hasVirksomhetsnavn,
} from "@/ui-helpers/virksomhetsnavn";

interface Props {
  unntaksvurdering: UnntaksvurderingMetadata;
  /** Overrides the name when other virksomheter in the overview share it. */
  virksomhetsnavn?: string;
  /** Null when the sykmeldt cannot ask the leder for a plan from the card. */
  foresporselOmPlan?: ForesporselOmPlanState | null;
}

export function UnntaksvurderingInfoCard({
  unntaksvurdering,
  virksomhetsnavn = getVirksomhetsnavn(unntaksvurdering.organization),
  foresporselOmPlan = null,
}: Props) {
  const organizationReference = hasVirksomhetsnavn(
    unntaksvurdering.organization,
  )
    ? `i ${virksomhetsnavn}`
    : `hos ${virksomhetsnavn}`;

  return (
    <article>
      <InfoCard data-color="danger">
        <InfoCardHeader icon={<InformationSquareIcon aria-hidden />}>
          <InfoCardTitle as="h3">
            Nav har fått melding om at det ikke er behov for oppfølgingsplan
          </InfoCardTitle>
        </InfoCardHeader>
        <InfoCardContent>
          <VStack gap="space-16">
            <BodyLong>
              Lederen din {organizationReference} har meldt fra om at det ikke
              er behov for å lage en plan på nåværende tidspunkt i sykefraværet.{" "}
              {foresporselOmPlan
                ? "Dersom det ikke stemmer, anbefaler vi at du ber lederen din om å begynne på en oppfølgingsplan."
                : "Dersom det ikke stemmer, anbefaler vi at du tar kontakt med lederen din."}
              {foresporselOmPlan?.status === "kan-be-om-plan" &&
                " Når du trykker på knappen nedenfor, sendes et varsel til lederen din."}
            </BodyLong>
            <BodyLong>
              Er det vanskelig å snakke med lederen din, kan du ta kontakt med
              Nav ved å{" "}
              <Link href="https://www.nav.no/kontaktoss">skrive til oss</Link>{" "}
              eller på telefon 55 55 33 33.
            </BodyLong>
            {foresporselOmPlan && (
              <ForesporselOmPlanAction
                organisasjonsnummer={unntaksvurdering.organization.orgNumber}
                virksomhetsnavn={virksomhetsnavn}
                state={foresporselOmPlan}
              />
            )}
          </VStack>
        </InfoCardContent>
      </InfoCard>
    </article>
  );
}
