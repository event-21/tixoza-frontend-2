"use client";

// Mounted once in the root layout: loads the install-prompt listener early and registers the service worker.
import { useEffect } from "react";
import { registerServiceWorker } from "@/lib/pwa";

export function PwaSetup() {
  useEffect(() => {
    registerServiceWorker();
  }, []);
  return null;
}
