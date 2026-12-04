import type z from "zod";
import type { ferdigstillPlanActionPayloadSchema } from "./serverActionsInputValidation";

export type FerdigstillPlanActionPayload = z.infer<
  typeof ferdigstillPlanActionPayloadSchema
>;
