"use client";

// Modal 25 "Share Event": the device share sheet, four share links and a copyable link to the public event page.
import React from "react";
import { toast } from "sonner";
import { Link2, Share2 } from "lucide-react";
import { Button, cx } from "@/components/organizer-flow/ui/kit";
import { Modal } from "@/components/organizer-flow/ui/modal";

const TARGETS = [
  { name: "WhatsApp", letter: "W", color: "bg-hex-22c55e", href: (url: string, text: string) => `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}` },
  { name: "Facebook", letter: "F", color: "bg-hex-1877f2", href: (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
  { name: "Twitter", letter: "T", color: "bg-[#111111]", href: (url: string, text: string) => `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}` },
  { name: "Email", letter: "E", color: "bg-brand-accent dark:bg-[#c73f50]", href: (url: string, text: string) => `mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(`${text}\n${url}`)}` },
];

export function ShareEventModal({ title, slug, published, onClose }: { title: string; slug: string; published: boolean; onClose: () => void }) {
  const url = `${window.location.origin}/events/${encodeURIComponent(slug)}`;
  const shown = url.replace(/^https?:\/\//, "");
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const text = `${title} on TixOza`;

  const shareNative = () =>
    navigator.share({ title, text, url }).catch((err: unknown) => {
      // Closing the share sheet rejects with AbortError: that's not a failure.
      if (!(err instanceof DOMException && err.name === "AbortError")) toast.error("Couldn't open the share sheet. Copy the link instead.");
    });

  const copy = () =>
    navigator.clipboard.writeText(url).then(
      () => toast.success("Link copied"),
      () => toast.error("Couldn't copy. Select the link and copy it by hand."),
    );

  return (
    <Modal title="Share Event" subtitle={title} icon={Share2} width={460} onClose={onClose}>
      <div className="space-y-5">
        <Button className="h-10 w-full" onClick={shareNative} disabled={!canShare} title={canShare ? undefined : "Your browser can't open a share sheet. Use a link below."}>
          <Share2 className="size-4" aria-hidden="true" />
          Share via Device
        </Button>
        <ul className="grid grid-cols-4 gap-2 sm:gap-3">
          {TARGETS.map((t) => (
            <li key={t.name}>
              <a
                href={t.href(url, text)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-[88px] flex-col items-center justify-center gap-2 rounded-xl border border-line bg-surface transition-colors hover:bg-page"
              >
                <span className={cx("grid size-10 place-items-center rounded-full text-base font-bold text-white", t.color)} aria-hidden="true">
                  {t.letter}
                </span>
                <span className="text-[12px] font-semibold text-ink sm:text-[13px]">{t.name}</span>
              </a>
            </li>
          ))}
        </ul>
        <div>
          <div className="flex h-[46px] items-center gap-2.5 rounded-xl border border-line pl-3.5 pr-[7px]">
            <Link2 className="size-4 shrink-0 text-body" aria-hidden="true" />
            <input readOnly value={shown} aria-label="Event link" className="min-w-0 flex-1 truncate bg-transparent text-sm text-body outline-none" />
            <button type="button" onClick={copy} className="h-8 shrink-0 cursor-pointer rounded-lg bg-blush px-3 text-[13px] font-semibold text-brand-accent transition-colors hover:bg-blush-strong">
              Copy Link
            </button>
          </div>
          {!published && <p className="mt-2 text-xs text-body">This link opens for attendees once the event is published.</p>}
        </div>
      </div>
    </Modal>
  );
}
