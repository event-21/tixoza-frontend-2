import React from "react";
import type { Metadata } from "next";
import { GoogleCallback } from "@/components/auth/GoogleCallback";

export const metadata: Metadata = {
  title: "Signing in | TixOza",
  robots: { index: false },
  // The one-time code is in this page's URL on arrival: never pass it on to other sites.
  referrer: "no-referrer",
};

/** Where the backend sends Google sign-in back to. The path must stay exactly /auth/google/callback. */
export default function GoogleCallbackPage() {
  return <GoogleCallback />;
}
