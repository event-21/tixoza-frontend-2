"use client";

// Install button for the TixOza app on /app. Uses the browser's own install dialog when it offers one; otherwise
// says how to add it (iPhone Share menu, or the browser menu), and confirms when it's already installed.
import React, { useState } from "react";
import { CheckCircle2, Download, Share } from "lucide-react";
import { useInstall } from "@/lib/pwa";
import { PRIMARY_BUTTON } from "@/components/content/kit";

export function InstallTixozaButton() {
  const { state, install } = useInstall();
  const [declined, setDeclined] = useState(false);

  if (state === "installed") {
    return (
      <p className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700">
        <CheckCircle2 className="size-4" aria-hidden="true" /> Installed. Open TixOza from your home screen.
      </p>
    );
  }
  if (state === "ready") {
    return (
      <div>
        <button type="button" onClick={() => void install().then((ok) => setDeclined(!ok))} className={`${PRIMARY_BUTTON} cursor-pointer`}>
          <Download className="size-4" aria-hidden="true" /> Install App
        </button>
        {declined && <p className="mt-2 text-xs text-[#6C6C6C]">No problem. You can install it any time from this page.</p>}
      </div>
    );
  }
  if (state === "ios") {
    return (
      <p className="rounded-xl bg-[#FFF1F2] px-4 py-3 text-sm leading-6 text-[#55484C]">
        In <b className="font-semibold">Safari</b>, tap <Share className="mx-0.5 inline size-4 align-[-3px] text-brand-accent" aria-label="Share" /> then{" "}
        <b className="font-semibold">Add to Home Screen</b>.
      </p>
    );
  }
  // "manual" (browser gives no prompt, or it's already installed) and the first server render ("unknown").
  return (
    <p className="rounded-xl bg-[#FFF1F2] px-4 py-3 text-sm leading-6 text-[#55484C]">
      Open your browser menu (<b className="font-semibold">⋮</b>) and choose <b className="font-semibold">Install app</b> or{" "}
      <b className="font-semibold">Add to Home screen</b>. Already installed? Open it from your home screen.
    </p>
  );
}
