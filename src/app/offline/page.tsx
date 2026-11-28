// Shown by the service worker when a page is opened without a network and no saved copy of it exists.
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = { title: "You're offline | TixOza", robots: { index: false } };

export default function OfflinePage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[#FFFAFA] px-6 text-center font-['Roboto',sans-serif]">
      <div className="max-w-sm">
        <Image src="/icons/tixoza-192.png" alt="TixOza" width={72} height={72} className="mx-auto size-[72px] rounded-2xl" priority />
        <h1 className="mt-6 text-2xl font-bold text-[#2A1218]">You&apos;re offline</h1>
        <p className="mt-2 text-[15px] leading-6 text-[#6C6C6C]">
          Check your internet connection and try again. Pages you opened recently still work, and gate staff can keep scanning in the Scanner app.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link href="/" className="inline-flex h-11 items-center justify-center rounded-full bg-[linear-gradient(97deg,#421824_0%,#C73F50_100%)] px-6 text-sm font-semibold text-white">
            Try again
          </Link>
          <Link href="/scan" className="inline-flex h-11 items-center justify-center rounded-full border border-[#C73F50] px-6 text-sm font-semibold text-[#C73F50]">
            Open Scanner
          </Link>
        </div>
      </div>
    </main>
  );
}
