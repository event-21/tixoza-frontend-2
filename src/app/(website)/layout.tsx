"use client";

import React from "react";
import { SiteChrome } from "@/components/layouts/SiteChrome";
import { Toaster } from "@/components/ui/sonner";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <SiteChrome>
      {children}
      <Toaster position="top-center" />
    </SiteChrome>
  );
}
