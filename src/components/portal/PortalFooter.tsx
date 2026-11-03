export function PortalFooter() {
  return (
    <footer className="border-t border-zinc-200 bg-white print:hidden">
      <div className="flex flex-col gap-2 px-4 py-4 text-xs text-zinc-500 sm:px-6 md:h-[51px] md:flex-row md:items-center md:justify-between md:py-0">
        <p>
          © {new Date().getFullYear()} TixOZA Entertainment Pvt. Ltd. <span className="mx-1.5">•</span> Organizer Portal
          <span className="mx-1.5">•</span>
          <span className="text-brand-accent">Restricted Environment</span>
        </p>
        <p className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-emerald-500" />
          Secure session
        </p>
      </div>
    </footer>
  );
}
