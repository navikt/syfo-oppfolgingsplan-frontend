import { unstable_isUnrecognizedActionError } from "next/dist/client/components/unrecognized-action-error";
import { unstable_rethrow } from "next/dist/client/components/unstable-rethrow.browser";
import { vi } from "vitest";

export const mockRouter = {
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
};

const mockUseParams = vi.fn(() => ({ narmesteLederId: "test-leder-id" }));
const mockUseRouter = vi.fn(() => mockRouter);
const mockUsePathname = vi.fn(() => "/");
const mockRedirect = vi.fn();
const mockNotFound = vi.fn();

/** The real control-flow helpers, so `callServerAction` behaves as in the
 * browser when `next/navigation` is mocked. Imported by path, because
 * importing `next/navigation` here would return the mock itself. */
export const nextNavigationErrorHelpers = {
  unstable_rethrow,
  unstable_isUnrecognizedActionError,
};

export function mockNextNavigation() {
  return {
    ...nextNavigationErrorHelpers,
    useParams: mockUseParams,
    useRouter: mockUseRouter,
    usePathname: mockUsePathname,
    redirect: mockRedirect,
    notFound: mockNotFound,
  };
}
