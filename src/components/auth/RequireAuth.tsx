"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { StatusScreen } from "@/components/ui/StatusScreen";
import { useAuthStatus } from "@/lib/session";

/** Renders children only when signed in; otherwise the 401 screen with its login button. */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const status = useAuthStatus();

  if (status === "loading") {
    return (
      <div className="grid min-h-[50vh] place-items-center" aria-busy="true" aria-label="Loading">
        <Loader2 className="size-6 animate-spin text-brand-accent" aria-hidden="true" />
      </div>
    );
  }
  if (status === "signed-out") return <StatusScreen code={401} />;
  return <>{children}</>;
}
