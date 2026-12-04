import type { Instrumentation } from "next";

export const onRequestError: Instrumentation.onRequestError = async (
  ...args
) => {
  // The logger depends on pino, which only runs in the Node.js runtime.
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { logRequestError } = await import("@/server/logRequestError");
  logRequestError(...args);
};
