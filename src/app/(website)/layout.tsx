"use client";

import React from "react";
import { SiteChrome } from "@/components/layouts/SiteChrome";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SiteChrome>{children}</SiteChrome>;
}
