import { Heading } from "@navikt/ds-react";
import { Suspense } from "react";
import { getAGOversiktHref } from "@/common/route-hrefs";
import NyPlanSkjema from "@/components/NyPlanSide/NyPlanSkjema";
import PlanenGjelderBoks from "@/components/NyPlanSide/PlanenGjelderBoks";
import { fetchOppfolgingsplanOversiktForAG } from "@/server/fetchData/arbeidsgiver/fetchOppfolgingsplanOversikt";
import { fetchUtkastDataForAG } from "@/server/fetchData/arbeidsgiver/fetchUtkastPlan";
import { hasNoPlansInVirksomhet } from "@/server/fetchData/arbeidsgiver/hasNoPlansInVirksomhet";
import { hentTiltakspakkeContext } from "@/server/fetchData/arbeidsgiver/hentTiltakspakkeContext";
import { BigLoadingSpinner } from "@/ui/BigLoadingSpinner";
import Breadcrumbs from "@/ui/Breadcrumbs";

export default async function NyPlanPage({
  params,
}: PageProps<"/[narmesteLederId]">) {
  const { narmesteLederId } = await params;

  const oversiktResult =
    await fetchOppfolgingsplanOversiktForAG(narmesteLederId);
  const employeeName = oversiktResult.data?.employee.name || "den ansatte";
  const employeeFnr = oversiktResult.data?.employee.fnr ?? null;

  const convertedLagretUtkast = fetchUtkastDataForAG(narmesteLederId);
  const tiltakspakkePromise = hentTiltakspakkeContext(narmesteLederId);

  return (
    <section>
      <Breadcrumbs
        firstCrumbOppfolgingsplanerHref={getAGOversiktHref(narmesteLederId)}
        secondCrumbText="Lag oppfølgingsplan"
      />

      <Heading level="2" size="large" spacing>
        Lag oppfølgingsplan
      </Heading>

      <PlanenGjelderBoks
        employeeName={employeeName}
        employeeFnr={employeeFnr}
      />

      <Suspense fallback={<BigLoadingSpinner />}>
        <NyPlanSkjema
          key={narmesteLederId}
          employeeName={employeeName}
          lagretUtkastPromise={convertedLagretUtkast}
          tiltakspakkePromise={tiltakspakkePromise}
          hasNoPlansInVirksomhetPromise={hasNoPlansInVirksomhet(
            narmesteLederId,
          )}
        />
      </Suspense>
    </section>
  );
}
