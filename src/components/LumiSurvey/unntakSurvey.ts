import type { SurveyDocumentV1 } from "@navikt/lumi-survey";

export const unntakSurveyId = "sykmeldt-unntak-fra-oppfolgingsplanen";

// Delt versjon fra Surveyverksted i #1199.
export const unntakSurvey = {
  authoringSchemaVersion: 1,
  pages: [
    {
      id: "sporsmal",
      questions: [
        {
          id: "sporsmal",
          maxLength: 1000,
          minRows: 4,
          prompt:
            "Hvordan opplevde du å få beskjed om at dere ikke trenger oppfølgingsplan nå?",
          required: true,
          type: "text",
        },
      ],
    },
  ],
  success: {
    body: "",
    title:
      "Tusen takk for at du tok deg tid! Dine innspill er viktige for hvordan vi utformer fremtidens løsninger.",
  },
  type: "custom",
} satisfies SurveyDocumentV1;
