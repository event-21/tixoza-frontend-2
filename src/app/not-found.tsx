import type { Metadata } from "next";
import { SiteChrome } from "@/components/layouts/SiteChrome";
import { StatusScreen } from "@/components/ui/StatusScreen";

export const metadata: Metadata = {
  title: "Page Not Found | TixOza",
  robots: { index: false },
};

// Handles unmatched URLs and notFound() calls. Rendered outside the (website) layout, so it brings its own chrome.
export default function NotFound() {
  return (
    <SiteChrome>
      <StatusScreen code={404} />
    </SiteChrome>
  );
}
