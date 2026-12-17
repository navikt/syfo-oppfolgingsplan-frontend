import type { OppfolgingsplanFormUnderArbeid } from "@/schema/oppfolgingsplanForm/formValidationSchemas";
import type { ConvertedLagretUtkastResponse } from "@/schema/utkastResponseSchema";
import { now } from "@/utils/dateAndTime/dateUtils";
import { mockCommonAGResponseFields } from "./mockEmployeeDetails";

const mockLagretUtkast: OppfolgingsplanFormUnderArbeid = {
  typiskArbeidshverdag:
    "Underviser i matematikk og naturfag for 8. trinn. Har ansvar for en kontaktlærergruppe og deltar på teammøter to ganger i uken.",
  arbeidsoppgaverSomKanUtfores:
    "Planlegging av undervisning, retting av prøver og deltakelse på digitale møter.",
  arbeidsoppgaverSomIkkeKanUtfores:
    "Undervisning av hele klasser over lengre tid og inspeksjon i friminuttene.",
  tidligereTilrettelegging:
    "Redusert stilling til 50 prosent de første to ukene. Det fungerte godt, men det var krevende å ha mange elever samtidig.",
  tilretteleggingFremover:
    "Gradvis opptrapping til 80 prosent. Underviser i mindre grupper og har fri fra inspeksjon.",
  annenTilrettelegging:
    "Bedriftshelsetjenesten kan se på arbeidsplassen og gi råd om hvordan dagen kan legges opp.",
  hvordanFolgeOpp:
    "Vi tar en kort samtale hver fredag og går gjennom hvordan uken har vært.",
  evalueringsDato: now().add(4, "week").format("YYYY-MM-DD"),
  evalueringPaaminnelse: "true",
  harDenAnsatteMedvirket: "ja",
  denAnsatteHarIkkeMedvirketBegrunnelse: "",
};

export const mockUtkastResponse: ConvertedLagretUtkastResponse = {
  ...mockCommonAGResponseFields,
  utkast: {
    sistLagretTidspunkt: now().subtract(30, "minute").toISOString(),
    content: mockLagretUtkast,
  },
};

export const mockTomtUtkastResponse: ConvertedLagretUtkastResponse = {
  ...mockCommonAGResponseFields,
  utkast: null,
};

const mockUtfyltLagretUtkast: OppfolgingsplanFormUnderArbeid = {
  typiskArbeidshverdag:
    "Dette skrev jeg forrige gang. Kjekt at det blir lagret i et utkast.",
  arbeidsoppgaverSomKanUtfores: ".",
  arbeidsoppgaverSomIkkeKanUtfores: ".",
  tidligereTilrettelegging: ".",
  tilretteleggingFremover: ".",
  annenTilrettelegging: ".",
  hvordanFolgeOpp: ".",
  evalueringsDato: now().add(2, "month").format("YYYY-MM-DD"),
  harDenAnsatteMedvirket: "ja",
  denAnsatteHarIkkeMedvirketBegrunnelse: "",
};

export const mockUtfyltLagretUtkastResponse: ConvertedLagretUtkastResponse = {
  ...mockCommonAGResponseFields,
  utkast: {
    sistLagretTidspunkt: now().subtract(30, "minute").toISOString(),
    content: mockUtfyltLagretUtkast,
  },
};
