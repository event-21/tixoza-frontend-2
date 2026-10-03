"use client";

import { useEffect } from "react";
import { StatusScreen } from "@/components/ui/StatusScreen";

// Runtime errors inside website pages; the navbar and footer from the layout stay visible.
export default function WebsiteError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return <StatusScreen code={500} onRetry={unstable_retry} digest={error.digest} />;
}
