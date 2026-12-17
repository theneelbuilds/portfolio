import type { Metadata } from "next";
import { KitClient } from "./kit-client";

export const metadata: Metadata = {
  title: "Demo UI Kit — Lab",
  description: "Internal preview page for the shared demo UI primitives.",
  robots: { index: false, follow: false },
};

export default function KitPage() {
  return <KitClient />;
}
