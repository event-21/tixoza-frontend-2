"use client";

const Sep = () => <span aria-hidden>•</span>;

export function PortalFooter() {
  return (
    <footer className="bg-blush print:hidden">
      <div className="flex flex-col gap-2 px-4 py-4 sm:px-6 lg:h-[51px] lg:flex-row lg:items-center lg:justify-between lg:py-0">
        <p className="text-[13px] text-body">© {new Date().getFullYear()} TixOZA Entertainment Pvt. Ltd. • Super Admin Operations Portal</p>
        <p className="flex flex-wrap items-center gap-x-[9px] gap-y-1 text-[11px] font-medium text-zinc-600">
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-brand-accent dark:bg-[#c73f50]" />
            Restricted Administrative Environment
          </span>
          <Sep />
          <span>Audit Trace Active</span>
          <Sep />
          <span>ISO/IEC 27001 Certified Tier-1 Host</span>
        </p>
      </div>
    </footer>
  );
}
