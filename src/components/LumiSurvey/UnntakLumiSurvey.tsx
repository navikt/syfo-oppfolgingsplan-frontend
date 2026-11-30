import { LumiSurveyDock } from "@navikt/lumi-survey/client";
import { publicEnv } from "@/env-variables/publicEnv";
import { unntakSurvey, unntakSurveyId } from "./unntakSurvey";

export function UnntakLumiSurvey() {
  return (
    <LumiSurveyDock
      surveyId={unntakSurveyId}
      survey={unntakSurvey}
      transport={{
        endpoint: `${publicEnv.NEXT_PUBLIC_BASE_PATH}/api/lumi/feedback`,
      }}
    />
  );
}
