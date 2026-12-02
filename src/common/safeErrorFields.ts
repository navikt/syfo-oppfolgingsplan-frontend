// Errors can carry untrusted text. These helpers let only values with a known,
// bounded meaning reach logs and telemetry.

const NEXT_DIGEST = /^\d{1,10}$/;
/** Next's digest is an unsigned 32-bit string hash. */
const MAX_NEXT_DIGEST = 2 ** 32 - 1;

const KNOWN_ERROR_NAMES = new Set([
  "Error",
  "TypeError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "AbortError",
  "TimeoutError",
  "UnrecognizedActionError",
  "ZodError",
]);

/** Next's digest for a server error, which links log lines. */
export function getSafeErrorDigest(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("digest" in error)) {
    return undefined;
  }
  const { digest } = error;
  return typeof digest === "string" &&
    NEXT_DIGEST.test(digest) &&
    Number(digest) <= MAX_NEXT_DIGEST
    ? digest
    : undefined;
}

/** A known error class name, such as `TypeError`, or `other`. */
export function getSafeErrorName(error: unknown): string {
  return error instanceof Error && KNOWN_ERROR_NAMES.has(error.name)
    ? error.name
    : "other";
}
