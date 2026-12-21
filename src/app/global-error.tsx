"use client";

import "./globals.css";
import { StatusScreen } from "@/components/ui/StatusScreen";

// Last-resort boundary when the root layout itself fails; must render its own <html> and <body>.
export default function GlobalError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  return (
    <html lang="en">
      <body className="bg-surface text-slate-900 min-h-screen font-['Roboto',sans-serif] antialiased">
        <StatusScreen code={500} onRetry={unstable_retry} digest={error.digest} />
      </body>
    </html>
  );
}
