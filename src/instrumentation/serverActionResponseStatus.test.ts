import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  RESPONSE_STATUS_WAIT_MS,
  trackServerActionResponseStatus,
} from "./serverActionResponseStatus";

const START = 100;
const FAILED = 200;

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(performance, "now")
    .mockReturnValueOnce(START)
    .mockReturnValueOnce(FAILED);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("returns the status of the action request and ignores other requests", async () => {
  const status = await readStatusWith([
    request({ status: 502, startTime: START }),
    request({ status: 200, path: "/annen-side" }),
    request({ status: 200, path: `${window.location.pathname}?_rsc=abc` }),
    request({ status: 403 }),
  ]);

  expect(status).toBe(403);
});

test.each([
  [
    "more than one request matches",
    [request({ status: 200 }), request({ status: 403 })],
  ],
  [
    "the only request started at or after the failure, so it may be a later call's",
    [request({ status: 403, startTime: FAILED })],
  ],
  ["the browser hides the status as 0", [request({ status: 0 })]],
])("returns no status when %s", async (_, requests) => {
  expect(await readStatusWith(requests)).toBeUndefined();
});

test("returns no status when another call ran at the same time", async () => {
  vi.mocked(performance.now)
    .mockReset()
    .mockReturnValueOnce(START - 50)
    .mockReturnValueOnce(START)
    .mockReturnValueOnce(FAILED);
  const otherCall = trackServerActionResponseStatus();

  expect(await readStatusWith([request({ status: 403 })])).toBeUndefined();
  otherCall.settle();
});

async function readStatusWith(requests: PerformanceResourceTiming[]) {
  const tracking = trackServerActionResponseStatus();
  vi.spyOn(performance, "getEntriesByType").mockReturnValue(requests);
  const status = tracking.readResponseStatus();
  await vi.advanceTimersByTimeAsync(RESPONSE_STATUS_WAIT_MS);
  tracking.settle();
  return status;
}

function request({
  status,
  path = window.location.pathname,
  startTime = START + 1,
}: {
  status: number;
  path?: string;
  startTime?: number;
}) {
  return {
    entryType: "resource",
    initiatorType: "fetch",
    name: new URL(path, window.location.href).href,
    startTime,
    responseStatus: status,
  } as unknown as PerformanceResourceTiming;
}
