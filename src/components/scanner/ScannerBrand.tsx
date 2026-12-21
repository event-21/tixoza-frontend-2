import { ScanLine } from "lucide-react";
import { TixozaLogo } from "@/components/ui/TixozaLogo";

/** TixOza logo with the "Gate Scanner" tag, on the sign-in screen (large) and above the scanner. */
export function ScannerBrand({ large = false }: { large?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <TixozaLogo href="" size={large ? "lg" : "md"} />
      <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-rose-200 bg-surface px-2.5 text-xs font-semibold text-brand-accent">
        <ScanLine className="size-3.5" aria-hidden="true" /> Gate Scanner
      </span>
    </div>
  );
}
