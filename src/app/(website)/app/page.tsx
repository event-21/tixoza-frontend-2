import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Monitor, ScanLine, Smartphone, Tablet } from "lucide-react";
import { CONTAINER, OUTLINE_BUTTON, PageHero, PageShell, SectionHeading } from "@/components/content/kit";
import { InstallTixozaButton } from "@/components/pwa/InstallTixozaButton";

export const metadata: Metadata = {
  title: "Get the App | TixOza",
  description: "Install the TixOza app for your tickets, and TixOza Scanner for gate staff. No app store needed.",
};

const TIXOZA_POINTS = ["Your tickets and gate passes one tap away", "Opens full screen, just like an app", "Pages you opened recently still work offline"];
const SCANNER_POINTS = ["Scan ticket QR codes with the phone camera", "Download the ticket list and keep scanning offline", "Offline scans sync on their own when you're back online"];

const STEPS = [
  { icon: Smartphone, title: "Android", text: "Open this page in Chrome and tap Install App. Or use the menu (⋮) → Install app." },
  { icon: Tablet, title: "iPhone & iPad", text: "Open this page in Safari, tap Share, then Add to Home Screen." },
  { icon: Monitor, title: "Computer", text: "In Chrome or Edge, tap Install App, or the install icon at the right of the address bar." },
];

function AppCard({
  icon,
  name,
  audience,
  points,
  children,
}: {
  icon: string;
  name: string;
  audience: string;
  points: string[];
  children: React.ReactNode;
}) {
  return (
    <article className="flex flex-col rounded-[24px] bg-surface p-6 shadow-[0_18px_44px_-20px_rgba(66,24,36,0.22)] sm:p-8">
      <div className="flex items-center gap-4">
        <Image src={icon} alt="" width={72} height={72} className="size-16 shrink-0 rounded-2xl sm:size-[72px]" />
        <div>
          <h2 className="text-[22px] font-bold leading-7 text-hex-171513">{name}</h2>
          <p className="mt-0.5 text-sm text-brand-accent">{audience}</p>
        </div>
      </div>
      <ul className="mt-6 flex-1 space-y-3">
        {points.map((p) => (
          <li key={p} className="flex gap-2.5 text-[15px] leading-6 text-hex-55484c">
            <CheckCircle2 className="mt-1 size-4 shrink-0 text-brand-accent" aria-hidden="true" />
            {p}
          </li>
        ))}
      </ul>
      <div className="mt-7">{children}</div>
    </article>
  );
}

export default function AppPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="TixOza Apps"
        accent="Get the app"
        title="– no app store needed"
        intro="Install TixOza on your phone or computer straight from this website. It's the same TixOza, connected to your account, opening from your home screen like any other app."
      />

      <section className={`${CONTAINER} pb-14 sm:pb-[72px]`} aria-label="Apps">
        <div className="grid gap-6 lg:grid-cols-2">
          <AppCard icon="/icons/tixoza-512.png" name="TixOza" audience="For everyone going to events" points={TIXOZA_POINTS}>
            <InstallTixozaButton />
          </AppCard>
          <AppCard icon="/icons/scanner-512.png" name="TixOza Scanner" audience="For organizers' gate staff" points={SCANNER_POINTS}>
            <Link href="/scan?install=1" className={OUTLINE_BUTTON}>
              <ScanLine className="size-4" aria-hidden="true" /> Get Scanner App
            </Link>
            <p className="mt-2.5 text-xs leading-5 text-body">Opens the scanner; tap Install at the top. Staff sign in with the access code from the organizer.</p>
          </AppCard>
        </div>
      </section>

      <section className={`${CONTAINER} pb-14 sm:pb-[72px]`}>
        <SectionHeading title="How to install" sub="Works on Android, iPhone, iPad and computers." />
        <ol className="mt-6 grid gap-3 sm:mt-10 sm:gap-5 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4 rounded-[20px] border border-hex-f4ecee bg-surface p-6">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-accent dark:bg-[#c73f50] text-white">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-[18px] font-semibold leading-6 text-hex-171513">{title}</h3>
                <p className="mt-1.5 text-[14px] leading-6 text-body">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </PageShell>
  );
}
