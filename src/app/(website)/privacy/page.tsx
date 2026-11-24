import React from "react";
import type { Metadata } from "next";
import { LegalDocument, type LegalSection } from "@/components/content/LegalDocument";

export const metadata: Metadata = {
  title: "Privacy Policy | TixOza",
  description: "What personal data TixOza collects, why, and the choices you have.",
};

const SECTIONS: LegalSection[] = [
  {
    id: "overview",
    title: "Overview",
    body: [
      "This Privacy Policy explains what personal data TixOza collects when you use our website and services, how we use it and the choices you have. We collect only what we need to run the platform.",
    ],
  },
  {
    id: "collect",
    title: "Information we collect",
    body: [
      [
        "Account details: your name, email address, phone number and password.",
        "Booking details: the events you book, attendee names you enter and your order history.",
        "Payment details: payments are handled by our payment partner. We receive the payment status and reference, not your full card or bank details.",
        "Organizer details: organization information, KYC documents and payout account details.",
        "Usage data: pages visited, the device and browser you use, and signed-in sessions.",
      ],
    ],
  },
  {
    id: "use",
    title: "How we use it",
    body: [
      [
        "To create your account, process bookings and issue gate passes.",
        "To process payments, cancellations, refunds and organizer payouts.",
        "To send booking confirmations, tickets and important account messages.",
        "To keep the platform secure and prevent fraud.",
        "To improve TixOza and show events relevant to your city.",
      ],
    ],
  },
  {
    id: "sharing",
    title: "Sharing with others",
    body: [
      "We don't sell your personal data. We share it only where needed to provide the service:",
      [
        "With the organizer of an event you book, so they can manage entry and contact attendees about the event.",
        "With service providers such as payment, email and hosting partners, who process data on our behalf.",
        "With authorities where the law requires it.",
      ],
    ],
  },
  {
    id: "retention",
    title: "How long we keep it",
    body: ["We keep your data for as long as your account is active and as needed for bookings, refunds, legal, tax and accounting purposes. After that, it is deleted or anonymised."],
  },
  {
    id: "security",
    title: "Security",
    body: ["We use encryption in transit, access controls and monitoring to protect your data. You can review and sign out of signed-in devices from your account settings at any time."],
  },
  {
    id: "rights",
    title: "Your choices and rights",
    body: [
      [
        "View and update your profile details from your account.",
        "Change which notifications you receive.",
        "Ask for a copy of your data, a correction or deletion of your account.",
      ],
      "To make a request, contact us through the Help Center. We may need to confirm your identity first.",
    ],
  },
  {
    id: "cookies",
    title: "Cookies and local storage",
    body: ["We use cookies and browser storage to keep you signed in, remember your chosen city and keep the site working properly."],
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: ["We may update this policy from time to time. When we do, we'll change the date at the top of this page, and let you know of significant changes."],
  },
];

export default function PrivacyPage() {
  return (
    <LegalDocument
      eyebrow="Legal"
      title="Privacy Policy"
      intro="How TixOza collects, uses and protects your personal data."
      updated="2026-11-24"
      sections={SECTIONS}
    />
  );
}
