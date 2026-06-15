"use client";

import React from "react";
import { ReduxProvider } from "../../providers/ReduxProvider";
import { QueryProvider } from "../../providers/QueryProvider";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ReduxProvider>
      <QueryProvider>
        <div className="min-h-screen flex items-center justify-center bg-neutral-50 px-4">
          <div className="w-full max-w-md space-y-6">{children}</div>
        </div>
      </QueryProvider>
    </ReduxProvider>
  );
}
