"use client";

import React from "react";
import { CmsLoader } from "../../components/enterprise/cms/CmsLoader";
import { Button } from "../../components/ui/button";
import Link from "next/link";

export default function HomePage() {
  const fallbackHomeData = {
    heroTitle: "World-Class Medical Care for a Healthier Life",
    heroSubtitle: "Empowering communities with advanced clinical diagnostics, expert physicians, and dynamic treatment centers.",
    servicesTitle: "Our Premier Medical Specialties",
    servicesSubtitle: "Bringing the highest standards of professional clinical support close to you.",
  };

  return (
    <div className="space-y-16 py-12">
      {/* Hero Banner Section */}
      <CmsLoader slug="home" fallbackData={fallbackHomeData}>
        {(content) => (
          <>
            <section className="max-w-[1000px] mx-auto text-center px-4 space-y-6">
              <h1 className="text-4xl sm:text-5xl font-extrabold text-neutral-900 tracking-tight leading-tight">
                {content.heroTitle}
              </h1>
              <p className="text-sm sm:text-base text-neutral-500 max-w-2xl mx-auto font-normal">
                {content.heroSubtitle}
              </p>
              <div className="flex items-center justify-center space-x-3 pt-4">
                <Link href="/doctors">
                  <Button size="lg">Consult a Doctor</Button>
                </Link>
                <Link href="/about">
                  <Button variant="outline" size="lg" className="bg-white">
                    Learn More
                  </Button>
                </Link>
              </div>
            </section>

            {/* Features/Specialties grid */}
            <section className="max-w-[1200px] mx-auto px-4 space-y-10 border-t border-neutral-100 pt-16">
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-bold text-neutral-900">{content.servicesTitle}</h2>
                <p className="text-xs text-neutral-400 max-w-md mx-auto">
                  {content.servicesSubtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { title: "Kidney Care & Urology", desc: "Advanced diagnostics, dialysis support, and kidney transplant consultants." },
                  { title: "Cardiology Center", desc: "Heart failure specialists, invasive treatments, and cardiac telemetry." },
                  { title: "Pediatric Primary", desc: "Passionate clinical healthcare for babies, children, and young adults." },
                  { title: "Neurology Expert", desc: "Expert treatment for complex brain, spinal cord, and nerve disorders." },
                ].map((spec, index) => (
                  <div
                    key={index}
                    className="p-6 bg-white border border-neutral-200 rounded-xl space-y-3 hover:border-brand-300 transition-colors shadow-xxs"
                  >
                    <span className="font-bold text-neutral-800 text-sm block">{spec.title}</span>
                    <p className="text-xs text-neutral-500 font-normal leading-relaxed">{spec.desc}</p>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </CmsLoader>
    </div>
  );
}
