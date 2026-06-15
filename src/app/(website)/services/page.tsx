"use client";

import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../../components/ui/card";
import { Layers } from "lucide-react";

export default function ServicesPage() {
  const services = [
    { title: "Renal Diagnostics & Dialysis Support", desc: "Equipped with state-of-the-art hemodialysis machines, fluid balance diagnostics, and kidney transplant consulting." },
    { title: "Cardiovascular Telemetry & Diagnostics", desc: "Non-invasive ECG monitoring, cardiac ultrasound scans, and hypertension management advice." },
    { title: "Pediatric Primary Care & Health Maintenance", desc: "Routine vaccinations, growth monitoring, and dedicated pediatric consultants." },
  ];

  return (
    <div className="max-w-[800px] mx-auto px-4 py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-neutral-900 flex items-center gap-2">
          <Layers className="text-brand-500" />
          <span>Our Clinical Services</span>
        </h1>
        <p className="text-sm text-neutral-400 mt-1">
          Explore the clinical support services, treatment guidelines, and diagnostic programs we offer.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {services.map((svc, idx) => (
          <Card key={idx} className="bg-white border-neutral-200">
            <CardHeader>
              <CardTitle className="text-base font-bold text-neutral-800">{svc.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-neutral-500 font-normal leading-relaxed">{svc.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
