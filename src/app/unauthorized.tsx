import type { Metadata } from "next";
import { SiteChrome } from "@/components/layouts/SiteChrome";
import { StatusScreen } from "@/components/ui/StatusScreen";

export const metadata: Metadata = {
  title: "Sign In Required | TixOza",
  robots: { index: false },
};

// Rendered with a 401 status when a server component calls unauthorized() from next/navigation.
export default function Unauthorized() {
  return (
    <SiteChrome>
      <StatusScreen code={401} />
    </SiteChrome>
  );
}
