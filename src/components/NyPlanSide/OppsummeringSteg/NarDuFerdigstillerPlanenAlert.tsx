import { Alert, BodyLong, Heading } from "@navikt/ds-react";

interface Props {
  className?: string;
  employeeName: string;
}

export default function NarDuFerdigstillerPlanenAlert({
  className,
  employeeName,
}: Props) {
  return (
    <Alert variant="info" className={className}>
      <Heading level="3" size="small" spacing>
        Når du ferdigstiller planen
      </Heading>

      <BodyLong>
        Når du velger å ferdigstille planen deles den med {employeeName}.{" "}
        {employeeName} finner planen ved å logge seg på nav.no. Du som
        arbeidsgiver vil også finne planen under Oppfølgingsplaner på nav.no.
        Hvis du ikke er klar til å dele planen med {employeeName} ennå, kan du
        avslutte og fortsette senere. Det du har skrevet finner du igjen i et
        utkast under oppfølgingsplaner for {employeeName}.
      </BodyLong>
    </Alert>
  );
}
