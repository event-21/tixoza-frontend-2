"use client";

// Profile & Settings (Figma 17–20): account details, organizer profile with KYC and payout, password.
import React from "react";
import { useCurrentUser } from "@/lib/session";
import { firstNameOf } from "@/lib/organizer-flow/profile";
import type { OrganizerProfileTab } from "@/lib/organizer";
import { GradientTitle, PageContainer, PillTabs, useActiveTab } from "../ui/kit";
import { ProfileTab } from "./ProfileTab";
import { OrganizerProfileTab as OrganizerTab } from "./OrganizerProfileTab";
import { SettingsTab } from "./SettingsTab";
import { TabFade } from "@/components/ui/SlidingTabs";

const TABS: { id: OrganizerProfileTab; label: string }[] = [
  { id: "profile", label: "Profile" },
  { id: "organizer", label: "Organizer Profile" },
  { id: "settings", label: "Settings" },
];

export function ProfileSettingsView() {
  const me = useCurrentUser().data;
  const tab = useActiveTab(TABS.map((t) => t.id));
  const firstName = firstNameOf(me);

  return (
    <PageContainer>
      <GradientTitle>Profile &amp; Settings</GradientTitle>
      <p className="mt-0.5 text-sm leading-5 text-body sm:text-[15px] sm:leading-[22px]">{firstName ? `Welcome back, ${firstName}` : "Welcome back"}</p>
      <div className="mt-4 sm:mt-[26px]">
        <PillTabs tabs={TABS} label="Profile sections" />
      </div>
      <TabFade tabKey={tab} className="mt-4 sm:mt-[30px]">
        {tab === "profile" && <ProfileTab />}
        {tab === "organizer" && <OrganizerTab />}
        {tab === "settings" && <SettingsTab />}
      </TabFade>
    </PageContainer>
  );
}
