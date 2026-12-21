import React from "react";
import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot Password | TixOza",
  robots: { index: false },
};

export default function ForgotPasswordPage() {
  return (
    <div className="w-full bg-surface font-['Roboto',sans-serif]">
      <ForgotPasswordForm showPreview={process.env.NODE_ENV !== "production"} />
    </div>
  );
}
