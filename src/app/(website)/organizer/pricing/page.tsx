import type { Metadata } from "next";
import { OrganizerPricing } from "@/components/organizer/OrganizerPricing";
import { getPlatformFeeTiers } from "@/lib/api/platform";

export const metadata: Metadata = {
  title: "Organizer Pricing | TixOza",
  description: "Platform fees for hosting events on TixOza, with an earnings calculator.",
};

export default async function OrganizerPricingPage() {
  // A failed call shows a "fees unavailable" note instead of breaking the page.
  const tiers = await getPlatformFeeTiers().catch(() => []);
  return <OrganizerPricing tiers={tiers} />;
}
