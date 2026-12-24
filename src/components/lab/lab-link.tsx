import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";
import { requiresFullPageNavigation } from "@/lib/lab/navigation";

type LabLinkProps = ComponentPropsWithoutRef<"a"> & { href: string };

/**
 * Link for lab routes. Routes that depend on document-level headers (the
 * cross-origin isolated live sandbox) use a real anchor so the browser does a
 * full navigation and applies COOP/COEP.
 */
export function LabLink({ href, ...props }: LabLinkProps) {
  if (requiresFullPageNavigation(href)) {
    return <a href={href} {...props} />;
  }
  return <Link href={href} {...props} />;
}
