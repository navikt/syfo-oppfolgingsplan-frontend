import type { Instrumentation } from "next";

export const onRequestError: Instrumentation.onRequestError = async (
  ...args
) => {
  // The logger depends on Node APIs.
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { logRequestError } = await import("@/server/logRequestError");
  await logRequestError(...args);
};
