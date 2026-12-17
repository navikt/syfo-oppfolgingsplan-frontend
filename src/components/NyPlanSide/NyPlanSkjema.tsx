import type { TiltakspakkeContext } from "@/schema/tiltakspakkeContext";
import type { ConvertedLagretUtkastResponse } from "@/schema/utkastResponseSchema";
import LagPlanVeiviser from "./LagPlanVeiviser";

export default async function NyPlanSkjema({
  lagretUtkastPromise,
  tiltakspakkePromise,
  hasNoPlansInVirksomhetPromise,
  employeeName,
}: {
  employeeName: string;
  lagretUtkastPromise: Promise<ConvertedLagretUtkastResponse>;
  tiltakspakkePromise: Promise<TiltakspakkeContext>;
  hasNoPlansInVirksomhetPromise: Promise<boolean>;
}) {
  const tiltakspakke = await tiltakspakkePromise;
  const showDialogmoteInfo =
    tiltakspakke.isDialogmoteTiltakspakkeActive &&
    (await hasNoPlansInVirksomhetPromise);

  return (
    <LagPlanVeiviser
      lagretUtkastPromise={lagretUtkastPromise}
      tiltakspakkePromise={tiltakspakkePromise}
      showDialogmoteInfo={showDialogmoteInfo}
      employeeName={employeeName}
    />
  );
}
