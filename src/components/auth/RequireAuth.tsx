"use client";

import React from "react";
import { StatusScreen } from "@/components/ui/StatusScreen";
import { Bone, SkeletonRegion, SkeletonRows } from "@/components/ui/skeletons";
import { useAuthStatus } from "@/lib/session";

/** Renders children only when signed in; otherwise the 401 screen with its login button. */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const status = useAuthStatus();

  if (status === "loading") {
    // Neutral page outline while the session is checked: a heading and a few content rows.
    return (
      <SkeletonRegion label="Loading" className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-5 pb-12">
        <Bone className="h-3 w-40" />
        <Bone className="mt-5 h-8 w-64 max-w-full" />
        <Bone className="mt-2.5 h-4 w-96 max-w-full" />
        <div className="mt-8 overflow-hidden rounded-2xl border border-hex-f4ecee bg-surface">
          <SkeletonRows rows={4} />
        </div>
      </SkeletonRegion>
    );
  }
  if (status === "signed-out") return <StatusScreen code={401} />;
  return <>{children}</>;
}
