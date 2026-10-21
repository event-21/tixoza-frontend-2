import React from "react";
import type { Metadata } from "next";
import { VerifyEmail } from "@/components/auth/VerifyEmail";

export const metadata: Metadata = {
  title: "Verify Email | TixOza",
  robots: { index: false },
};

interface VerifyEmailPageProps {
  searchParams: Promise<{ uid?: string; token?: string }>;
}

/** Target of the verification email: /verify-email?uid=…&token=… (path to confirm with the backend). */
export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  const { uid = "", token = "" } = await searchParams;
  return <VerifyEmail uid={uid} token={token} />;
}
