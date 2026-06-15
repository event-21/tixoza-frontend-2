"use client";

import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../../components/ui/card";
import { HelpCircle } from "lucide-react";

export default function FaqPage() {
  const faqs = [
    { q: "How do I schedule an appointment?", a: "Go to the Doctors directory, select a practitioner, and click 'Book Appointment' to submit a request." },
    { q: "Do you offer emergency dialysis?", a: "Yes, our hemodialysis ward is open 24/7 for emergency clinical nephrology support." },
    { q: "What insurance plans do you accept?", a: "We partner with major corporate and national healthcare insurance providers. Contact our help desk for details." },
  ];

  return (
    <div className="max-w-[800px] mx-auto px-4 py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-neutral-900 flex items-center gap-2">
          <HelpCircle className="text-brand-500" />
          <span>Frequently Asked Questions</span>
        </h1>
        <p className="text-sm text-neutral-400 mt-1">
          Common queries regarding appointment scheduling, medical specialties, and billing.
        </p>
      </div>

      <div className="space-y-4">
        {faqs.map((faq, idx) => (
          <Card key={idx} className="bg-white border-neutral-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold text-neutral-800">Q: {faq.q}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-neutral-500 font-normal leading-relaxed">{faq.a}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
