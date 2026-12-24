/**
 * Some routes require response headers that only apply on a full document
 * load. In particular `/lab/neuralcode` needs COOP/COEP for SharedArrayBuffer,
 * so client-side Next.js navigation from a non-isolated page leaves
 * `window.crossOriginIsolated` false and BrowserPod cannot boot.
 */

export const FULL_PAGE_NAVIGATION_PATHS: readonly string[] = [
  "/lab/neuralcode",
];

export function requiresFullPageNavigation(href: string): boolean {
  let pathname: string;
  try {
    pathname = new URL(href, "https://portfolio.local").pathname;
  } catch {
    return false;
  }

  return FULL_PAGE_NAVIGATION_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}
