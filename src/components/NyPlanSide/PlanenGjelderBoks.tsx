import { PersonIcon } from "@navikt/aksel-icons";
import { BodyShort, Box, HStack, VStack } from "@navikt/ds-react";

const formatFnr = (fnr: string) =>
  fnr.length === 11 ? `${fnr.slice(0, 6)} ${fnr.slice(6)}` : fnr;

interface Props {
  employeeName: string;
  employeeFnr: string | null;
}

export default function PlanenGjelderBoks({
  employeeName,
  employeeFnr,
}: Props) {
  return (
    <Box
      background="info-soft"
      borderRadius="12"
      padding="space-16"
      marginBlock="space-0 space-24"
    >
      <HStack gap="space-12" align="center" wrap={false}>
        <PersonIcon aria-hidden fontSize="2rem" />
        <VStack gap="space-2">
          <BodyShort size="small">Planen gjelder</BodyShort>
          <BodyShort weight="semibold" size="large">
            {employeeName}
          </BodyShort>
          {employeeFnr && (
            <BodyShort size="small">
              Fødselsnummer: {formatFnr(employeeFnr)}
            </BodyShort>
          )}
        </VStack>
      </HStack>
    </Box>
  );
}
