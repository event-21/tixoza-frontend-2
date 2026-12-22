"use client";

// Building blocks of the organizer flow (Figma "Organizer side pages"). Pages compose these instead of repeating markup.
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { TabIndicator, useSlidingIndicator } from "@/components/ui/SlidingTabs";

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

/* ------------------------------------------------------------------ */
/* Page frame                                                           */
/* ------------------------------------------------------------------ */

/** 1240px content column with the design's 100px gutters at 1440. */
export function PageContainer({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className="w-full bg-page font-['Roboto',sans-serif]">
      <div className={cx("mx-auto w-full max-w-[1440px] px-4 pb-20 pt-6 sm:px-8 sm:pt-[30px] xl:px-[100px]", className)}>{children}</div>
    </div>
  );
}

/** "Organizer Dashboard": one gradient across the whole title in light mode; plain white text in dark mode. */
export function GradientTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <h1 className={cx("w-fit bg-[linear-gradient(90deg,#421824_0%,var(--color-brand-accent)_100%)] bg-clip-text text-[22px] font-extrabold leading-8 text-transparent dark:bg-none dark:text-white sm:text-[32px] sm:leading-[40px]", className)}>
      {children}
    </h1>
  );
}

/* ------------------------------------------------------------------ */
/* Buttons                                                              */
/* ------------------------------------------------------------------ */

const BUTTON_BASE =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-[filter,background-color,color,box-shadow] disabled:pointer-events-none disabled:opacity-50 cursor-pointer";
const BUTTON_VARIANT = {
  /** Primary: brand gradient */
  primary: "bg-[linear-gradient(90deg,#421824_0%,var(--color-brand-accent)_100%)] text-white shadow-[0_6px_16px_-6px_rgba(199,63,80,0.55)] hover:brightness-110",
  /** Outlined in the brand red ("Back to Events", "Share") */
  outline: "border border-brand-accent bg-surface text-brand-accent hover:bg-blush",
  /** Neutral grey fill ("Cancel" in dialogs) */
  neutral: "bg-hex-f4f4f5 text-ink hover:bg-hex-e9e9ec",
  /** Plain white with a hairline ("Previous", icon buttons) */
  ghost: "border border-line-neutral bg-surface text-ink hover:bg-hex-fafafa",
  danger: "bg-destructive text-white hover:bg-hex-b91c1c",
  /** Red outline ("Cancel Event" in the orders toolbar) */
  dangerOutline: "border border-destructive bg-surface text-destructive hover:bg-hex-fef2f2",
  /** Amber outline ("Complete KYC") */
  warning: "border border-hex-d97706 bg-surface text-hex-b45309 hover:bg-hex-fffbeb",
  /** Flat brand red ("Create Ticket", "Create Scanner" in dialogs) */
  solid: "bg-brand-accent dark:bg-[#c73f50] text-white shadow-[0_6px_16px_-6px_rgba(199,63,80,0.55)] hover:bg-hex-b5384a",
  /** Amber fill ("Bulk Refund", "Confirm Refund") */
  amber: "bg-hex-f59e0b text-hex-3b2300 hover:bg-hex-e08e06",
} as const;
const BUTTON_SIZE = { sm: "h-8 px-3 text-[13px]", md: "h-10 px-4", lg: "h-11 px-5" } as const;

export type ButtonVariant = keyof typeof BUTTON_VARIANT;

export const buttonClass = (variant: ButtonVariant = "primary", size: keyof typeof BUTTON_SIZE = "md", className?: string) =>
  cx(BUTTON_BASE, BUTTON_VARIANT[variant], BUTTON_SIZE[size], className);

export function Button({
  variant = "primary",
  size = "md",
  loading,
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: keyof typeof BUTTON_SIZE; loading?: boolean }) {
  return (
    <button type="button" {...props} disabled={props.disabled || loading} aria-busy={loading || undefined} className={buttonClass(variant, size, className)}>
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function LinkButton({
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: keyof typeof BUTTON_SIZE }) {
  return <Link {...props} className={buttonClass(variant, size, className)} />;
}

/** Square icon button ("⋮", table actions). `tone` tints it like the design's edit (blue) and delete (red) actions. */
export function IconButton({
  label,
  tone = "neutral",
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; tone?: "neutral" | "blue" | "red" | "green" }) {
  const tones = {
    neutral: "border border-line-neutral bg-surface text-ink hover:bg-hex-fafafa",
    blue: "bg-hex-eff6ff text-hex-2563eb hover:bg-hex-dbeafe",
    red: "bg-hex-fef2f2 text-destructive hover:bg-hex-fee2e2",
    green: "bg-hex-ecfdf5 text-hex-059669 hover:bg-hex-d1fae5",
  };
  return (
    <button type="button" aria-label={label} title={label} {...props} className={cx("grid size-8 shrink-0 place-items-center rounded-lg transition-colors disabled:pointer-events-none disabled:opacity-50 cursor-pointer", tones[tone], className)}>
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Cards                                                                */
/* ------------------------------------------------------------------ */

export function Card({ children, className, as: Tag = "section" }: { children: React.ReactNode; className?: string; as?: "section" | "div" | "article" }) {
  return <Tag className={cx("rounded-2xl border border-line bg-surface shadow-[0_4px_20px_rgba(0,0,0,0.04)]", className)}>{children}</Tag>;
}

export function CardHeader({ title, subtitle, action, className }: { title: React.ReactNode; subtitle?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cx("flex flex-wrap items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        <h2 className="text-lg font-bold leading-6 text-ink">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[13px] leading-5 text-body">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

const STAT_TONE = {
  green: { bar: "bg-hex-059669", icon: "bg-hex-ecfdf5 text-hex-059669" },
  red: { bar: "bg-brand-accent dark:bg-[#c73f50]", icon: "bg-blush text-brand-accent" },
  blue: { bar: "bg-hex-2563eb", icon: "bg-hex-eff6ff text-hex-2563eb" },
  purple: { bar: "bg-hex-7c3aed", icon: "bg-hex-f5f3ff text-hex-7c3aed" },
  amber: { bar: "bg-hex-d97706", icon: "bg-hex-fffbeb text-hex-d97706" },
} as const;
export type Tone = keyof typeof STAT_TONE;

/** Dashboard stat: colored 3px top border, value left, tinted icon circle right. Compact on phones (two per row). */
export function StatCard({ label, value, icon: Icon, tone, loading }: { label: string; value: React.ReactNode; icon: React.ElementType; tone: Tone; loading?: boolean }) {
  return (
    <div className="relative overflow-hidden rounded-xl bg-surface px-3.5 pb-3 pt-4 shadow-[0_4px_20px_rgba(0,0,0,0.05)] sm:px-5 sm:pb-[17px] sm:pt-[22px]">
      <span className={cx("absolute inset-x-0 top-0 h-[3px]", STAT_TONE[tone].bar)} aria-hidden="true" />
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <div className="truncate text-xs font-medium leading-4 text-hex-52525b sm:text-[13px] sm:leading-5">{label}</div>
          <div className="mt-1 truncate text-[22px] font-bold leading-7 text-ink sm:mt-[3px] sm:text-[28px] sm:leading-9">
            {loading ? <Skeleton className="mt-1 h-6 w-14 sm:h-7 sm:w-16" /> : value}
          </div>
        </div>
        <span className={cx("grid size-8 shrink-0 place-items-center rounded-full sm:mt-1.5 sm:size-11", STAT_TONE[tone].icon)}>
          <Icon className="size-4 sm:size-5" aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}

/** Event-detail stat tile: icon circle left, label + value right, hairline border. */
export function InfoStat({ label, value, icon: Icon, tone, loading }: { label: string; value: React.ReactNode; icon: React.ElementType; tone: Tone; loading?: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-[14px]">
      <span className={cx("grid size-10 shrink-0 place-items-center rounded-full", STAT_TONE[tone].icon)}>
        <Icon className="size-[18px]" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <div className="text-xs font-medium text-hex-52525b">{label}</div>
        <div className="text-xl font-bold leading-7 text-ink">{loading ? <Skeleton className="mt-1 h-5 w-12" /> : value}</div>
      </div>
    </div>
  );
}

/** Small grey tile with a label and value (chart summaries). */
export function MetricTile({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-hex-faf7f7 px-3 py-2.5">
      <div className="text-xs text-hex-52525b">{label}</div>
      <div className="mt-0.5 text-lg font-bold leading-6 text-ink">{value}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tabs                                                                 */
/* ------------------------------------------------------------------ */

/**
 * Pill tab bar driven by `?tab=` so refresh and back keep the tab. The first tab is the default and has no param.
 */
export function PillTabs<T extends string>({ tabs, label, param = "tab" }: { tabs: { id: T; label: string }[]; label: string; param?: string }) {
  const active = useActiveTab(tabs.map((t) => t.id), param);
  const pathname = usePathname();
  const params = useSearchParams();
  const hrefFor = (id: T) => {
    const next = new URLSearchParams(params.toString());
    if (id === tabs[0]!.id) next.delete(param);
    else next.set(param, id);
    const q = next.toString();
    return q ? `${pathname}?${q}` : pathname;
  };
  const listRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const slider = useSlidingIndicator(listRef, active);
  // Which edges have more tabs past them: those edges fade out, so a cut-off tab reads as "scroll for more".
  const [more, setMore] = useState({ left: false, right: false });
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const update = () => setMore({ left: nav.scrollLeft > 4, right: nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 4 });
    update();
    nav.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      nav.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  const fade = `linear-gradient(90deg, ${more.left ? "transparent 0, #000 40px" : "#000 0"}, ${more.right ? "#000 calc(100% - 40px), transparent 100%" : "#000 100%"})`;

  // Phones scroll the row sideways: keep the open tab in view (only the row scrolls, never the page).
  useEffect(() => {
    const nav = navRef.current;
    const tab = listRef.current?.querySelector<HTMLElement>("[aria-current=page]");
    if (!nav || !tab || nav.scrollWidth <= nav.clientWidth) return;
    const left = tab.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft;
    nav.scrollTo({ left: left - (nav.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);

  return (
    // Below sm the row runs to the screen edges (cancelling the page padding) so tabs scroll in from the edge instead
    // of being cut off inside the padding; the padding keeps the first and last tab lined up with the content.
    <nav
      ref={navRef}
      aria-label={label}
      style={{ maskImage: fade, WebkitMaskImage: fade }}
      className="-mx-4 flex overflow-x-auto pl-4 scrollbar-none sm:mx-0 sm:block sm:max-w-full sm:pl-0"
    >
      <div ref={listRef} className="relative inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-surface p-1 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
        {/* The gradient pill glides to the active tab; before it's measured, the active tab paints its own. */}
        <TabIndicator state={slider} className="rounded-full bg-[linear-gradient(90deg,#421824_0%,var(--color-brand-accent)_100%)]" />
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={hrefFor(t.id)}
            replace
            scroll={false}
            aria-current={active === t.id ? "page" : undefined}
            className={cx(
              "relative z-10 flex h-9 shrink-0 items-center rounded-full px-4 text-sm font-medium sm:px-[21px] transition-colors duration-200",
              active === t.id
                ? cx("font-semibold text-white", !slider.ready && "bg-[linear-gradient(90deg,#421824_0%,var(--color-brand-accent)_100%)]")
                : "text-hex-52525b hover:text-ink",
            )}
          >
            {t.label}
          </Link>
        ))}
      </div>
      {/* End gap: Safari ignores right padding inside a scrolling row. */}
      <span aria-hidden="true" className="w-4 shrink-0 sm:hidden" />
    </nav>
  );
}

export function useActiveTab<T extends string>(ids: T[], param = "tab"): T {
  const value = useSearchParams().get(param) as T | null;
  return value && ids.includes(value) ? value : ids[0]!;
}

/** Updates one query param without a scroll jump (filters, pages). */
export function useQueryParam(name: string): [string, (value: string | null) => void] {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const set = (value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    const q = next.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  };
  return [params.get(name) ?? "", set];
}

/* ------------------------------------------------------------------ */
/* Status                                                               */
/* ------------------------------------------------------------------ */

const BADGE_TONE = {
  green: "bg-hex-ecfdf5 text-hex-059669",
  amber: "bg-hex-fffbeb text-hex-d97706",
  blue: "bg-hex-eff6ff text-hex-2563eb",
  grey: "bg-hex-f4f4f5 text-hex-52525b",
  red: "bg-hex-fef2f2 text-destructive",
  purple: "bg-hex-f5f3ff text-hex-7c3aed",
} as const;
export type BadgeTone = keyof typeof BADGE_TONE;

/** API status → label and color. Unknown statuses are title-cased and grey. */
const STATUS: Record<string, [string, BadgeTone]> = {
  published: ["Published", "green"],
  paid: ["Paid", "green"],
  active: ["Active", "green"],
  approved: ["Approved", "green"],
  verified: ["Verified", "green"],
  settled: ["Paid", "green"],
  completed: ["Completed", "grey"],
  pending_approval: ["Pending Approval", "blue"],
  processing: ["Processing", "blue"],
  pending: ["Pending", "amber"],
  reserved: ["Pending", "amber"],
  refund_pending: ["Refund Pending", "amber"],
  kyc_pending: ["KYC Pending", "amber"],
  draft: ["Draft", "grey"],
  expired: ["Expired", "grey"],
  inactive: ["Inactive", "grey"],
  unpublished: ["Unpublished", "grey"],
  cancelled: ["Cancelled", "red"],
  rejected: ["Rejected", "red"],
  failed: ["Failed", "red"],
  refunded: ["Refunded", "red"],
  refund_failed: ["Refund Failed", "red"],
};

export const statusLabel = (status: string) => STATUS[status.toLowerCase()]?.[0] ?? status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

/** Pill with a dot. Pass `status` for API values, or `label` + `tone` for anything else. */
export function StatusBadge({ status, label, tone, dot = true, className }: { status?: string; label?: string; tone?: BadgeTone; dot?: boolean; className?: string }) {
  const known = status ? STATUS[status.toLowerCase()] : undefined;
  const text = label ?? (status ? statusLabel(status) : "");
  const color = tone ?? known?.[1] ?? "grey";
  return (
    <span className={cx("inline-flex h-[22px] w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[11.5px] font-semibold", BADGE_TONE[color], className)}>
      {dot && <span className="size-[5px] rounded-full bg-current" aria-hidden="true" />}
      {text}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Small pieces                                                         */
/* ------------------------------------------------------------------ */

export function ProgressBar({ value, label, className }: { value: number; label: string; className?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} className={cx("h-[6px] w-full overflow-hidden rounded-full bg-blush-strong", className)}>
      {/* A sliver stays visible at 0-1% so the bar reads as a bar, like the design. */}
      <div className="h-full rounded-full bg-[linear-gradient(90deg,#421824_0%,var(--color-brand-accent)_100%)]" style={{ width: `${pct > 0 ? Math.max(pct, 1.2) : 1.2}%` }} />
    </div>
  );
}

/** Gradient switch. `label` is for screen readers; render visible text next to it yourself. */
export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (next: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer",
        checked ? "bg-[linear-gradient(90deg,#421824_0%,var(--color-brand-accent)_100%)]" : "bg-line-neutral",
      )}
    >
      <span className={cx("size-[18px] rounded-full bg-surface shadow transition-transform", checked ? "translate-x-[23px]" : "translate-x-[3px]")} />
    </button>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <span className={cx("block animate-pulse rounded-md bg-hex-f1e9ea", className)} aria-hidden="true" />;
}

export function EmptyState({ icon: Icon, title, text, action, className }: { icon: React.ElementType; title: string; text?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cx("flex flex-col items-center px-6 py-14 text-center", className)}>
      <span className="grid size-16 place-items-center rounded-full bg-blush">
        <Icon className="size-7 text-brand-accent" aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-lg font-bold text-ink">{title}</h3>
      {text && <div className="mt-1.5 max-w-md text-sm leading-6 text-body">{text}</div>}
      {action && <div className="mt-5 flex flex-col items-center gap-2">{action}</div>}
    </div>
  );
}

/** Error state for a failed query, with retry. */
export function ErrorState({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  return (
    <div role="alert" className={cx("flex flex-col items-center gap-3 px-6 py-12 text-center", className)}>
      <p className="max-w-md text-sm text-destructive">{error instanceof Error ? error.message : "This couldn't be loaded."}</p>
      {onRetry && (
        <Button variant="ghost" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

/** Tinted chip ("Technology", tag chips in tables). */
export function Chip({ children, tone = "pink", className }: { children: React.ReactNode; tone?: "pink" | "grey"; className?: string }) {
  return (
    <span className={cx("inline-flex h-[22px] w-fit items-center rounded-full px-2.5 text-xs font-medium", tone === "pink" ? "bg-blush text-brand-accent" : "bg-hex-f4f4f5 text-hex-52525b", className)}>
      {children}
    </span>
  );
}
