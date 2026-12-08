import { AnsattIkkeSykmeldtAlert } from "@/components/OversiktSide/AnsattIkkeSykmeldtAlert.tsx";
import OversiktSideInformasjon from "@/components/OversiktSide/InformasjonSection/OversiktSideInformasjon";
import OversiktSideIntroduksjon from "@/components/OversiktSide/InformasjonSection/OversiktSideIntroduksjon";
import NyPlanButtonHvisTomListe from "@/components/OversiktSide/PlanListe/NyPlanButtonHvisTomListe";
import PlanListeForArbeidsgiver from "@/components/OversiktSide/PlanListe/PlanListeForArbeidsgiver";
import { fetchOppfolgingsplanOversiktForAG } from "@/server/fetchData/arbeidsgiver/fetchOppfolgingsplanOversikt";

/**
 * Innholdet på oversiktssiden som avhenger av oversiktsdata.
 * Rendres bak Suspense slik at siden kan streame skjelettet med en gang.
 */
export default async function OversiktInnholdForArbeidsgiver({
  narmesteLederId,
}: {
  narmesteLederId: string;
}) {
  const oversiktResult =
    await fetchOppfolgingsplanOversiktForAG(narmesteLederId);
  // Lederen har aktiv plan og har dermed sett veiledningen før
  const harAktivPlan =
    !oversiktResult.error && oversiktResult.data.oversikt.aktivPlan !== null;

  return (
    <>
      {!harAktivPlan && (
        <>
          <OversiktSideIntroduksjon />

          <OversiktSideInformasjon />
        </>
      )}

      <AnsattIkkeSykmeldtAlert narmesteLederId={narmesteLederId} />
      <NyPlanButtonHvisTomListe narmesteLederId={narmesteLederId} />
      <PlanListeForArbeidsgiver narmesteLederId={narmesteLederId} />
    </>
  );
}
