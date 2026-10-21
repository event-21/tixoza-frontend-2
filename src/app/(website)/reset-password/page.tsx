import React from "react";
import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Reset Password | TixOza",
  robots: { index: false },
};

interface ResetPasswordPageProps {
  searchParams: Promise<{ uid?: string; token?: string }>;
}

/** Target of the password-reset email: /reset-password?uid=…&token=… */
export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const { uid = "", token = "" } = await searchParams;
  return <ResetPasswordForm uid={uid} token={token} />;
}
