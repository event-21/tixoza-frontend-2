"use client";

import { usePortalRole } from "@/lib/session";

const Sep = () => <span aria-hidden>•</span>;

export function PortalFooter() {
  const admin = usePortalRole() === "admin";
  return (
    <footer className="bg-[#FFF1F2] print:hidden">
      <div className="flex flex-col gap-2 px-4 py-4 sm:px-6 lg:h-[51px] lg:flex-row lg:items-center lg:justify-between lg:py-0">
        <p className="text-[13px] text-[#6C6C6C]">
          © {new Date().getFullYear()} TixOZA Entertainment Pvt. Ltd. • {admin ? "Super Admin Operations Portal" : "Organizer Portal"}
        </p>
        {admin && (
          <p className="flex flex-wrap items-center gap-x-[9px] gap-y-1 text-[11px] font-medium text-zinc-600">
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-brand-accent" />
              Restricted Administrative Environment
            </span>
            <Sep />
            <span>Audit Trace Active</span>
            <Sep />
            <span>ISO/IEC 27001 Certified Tier-1 Host</span>
          </p>
        )}
      </div>
    </footer>
  );
}
