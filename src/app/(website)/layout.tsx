"use client";

import React from "react";
import { WebsiteNavbar } from "@/components/layouts/WebsiteNavbar";
import { WebsiteFooter } from "@/components/layouts/WebsiteFooter";
import { MobileBottomNav } from "@/components/layouts/MobileBottomNav";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen bg-white">
      <WebsiteNavbar />
      <main className="flex-1 pb-16 xl:pb-0">{children}</main>
      <WebsiteFooter />
      <MobileBottomNav />
    </div>
  );
}
