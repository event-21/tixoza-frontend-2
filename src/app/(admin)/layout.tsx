"use client";

import React from "react";
import { AdminLayout } from "../../components/layouts/AdminLayout";
import { ReduxProvider } from "../../providers/ReduxProvider";
import { QueryProvider } from "../../providers/QueryProvider";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ReduxProvider>
      <QueryProvider>
        <AdminLayout>{children}</AdminLayout>
      </QueryProvider>
    </ReduxProvider>
  );
}
