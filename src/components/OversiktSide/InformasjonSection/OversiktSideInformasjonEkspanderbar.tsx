import {
  ExpansionCard,
  ExpansionCardContent,
  ExpansionCardDescription,
  ExpansionCardHeader,
  ExpansionCardTitle,
} from "@navikt/ds-react/ExpansionCard";
import VeiledningInnhold from "./VeiledningInnhold";

/** Veiledningen i lukket tilstand, for ledere som allerede har en aktiv plan. */
export default function OversiktSideInformasjonEkspanderbar() {
  return (
    <ExpansionCard
      aria-label="Slik bruker dere oppfølgingsplanen"
      size="small"
      className="mb-8"
    >
      <ExpansionCardHeader>
        <ExpansionCardTitle as="h3" size="small">
          Slik bruker dere oppfølgingsplanen
        </ExpansionCardTitle>
        <ExpansionCardDescription>
          Samarbeid, kontakt underveis, deling med fastlegen og Nav, og når
          planen bør oppdateres.
        </ExpansionCardDescription>
      </ExpansionCardHeader>
      <ExpansionCardContent>
        <VeiledningInnhold />
      </ExpansionCardContent>
    </ExpansionCard>
  );
}
