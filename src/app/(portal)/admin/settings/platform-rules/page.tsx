import type { Metadata } from "next";
import { PlatformRulesView } from "@/components/portal/settings/PlatformRulesView";

export const metadata: Metadata = {
  title: "Platform Fee Rules | TixOza Admin",
  robots: { index: false },
};

export default function Page() {
  return <PlatformRulesView />;
}
