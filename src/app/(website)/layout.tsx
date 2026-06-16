"use client";

import React, { useEffect, useState } from "react";
import { ReduxProvider } from "../../providers/ReduxProvider";
import { QueryProvider } from "../../providers/QueryProvider";
import { useAppSelector } from "../../store/hooks";
import Link from "next/link";
import { Button } from "../../components/ui/button";
import { TopBar } from "../../components/layouts/TopBar";

import { WebsiteNavbar } from "../../components/layouts/WebsiteNavbar";
import { WebsiteFooter } from "../../components/layouts/WebsiteFooter";
import { ThemeSwitcher } from "../../components/ThemeSwitcher";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ReduxProvider>
      <QueryProvider>
        <ThemeSwitcher />
        <div className="flex flex-col min-h-screen bg-neutral-50/20">
          <TopBar />
          <WebsiteNavbar />
          <main className="flex-1">{children}</main>
          <WebsiteFooter />
        </div>
      </QueryProvider>
    </ReduxProvider>
  );
}
