"use client";

import React from "react";
import { CmsLoader } from "../../../components/enterprise/cms/CmsLoader";

export default function AboutPage() {
  const fallbackAboutData = {
    historyTitle: "A Decade of Exceptional Service",
    historyBody: "Founded in 2016, our medical center has grown into a leading regional hospital network with over 150 practitioners.",
    visionTitle: "Our Mission & Core Values",
    visionBody: "Compassion, integrity, accountability, and clinical innovation guide every decision we make.",
  };

  return (
    <div className="max-w-[800px] mx-auto px-4 py-12 space-y-12">
      <div>
        <h1 className="text-3xl font-bold text-neutral-900">About Our Healthcare Organization</h1>
        <p className="text-sm text-neutral-400 mt-1">
          Providing high-fidelity medical care, patient support, and clinical excellence.
        </p>
      </div>

      <CmsLoader slug="about" fallbackData={fallbackAboutData}>
        {(content) => (
          <div className="space-y-8">
            <div className="space-y-3 p-6 bg-white border border-neutral-200 rounded-xl">
              <h2 className="text-lg font-bold text-neutral-800">{content.historyTitle}</h2>
              <p className="text-sm text-neutral-500 font-normal leading-relaxed">{content.historyBody}</p>
            </div>

            <div className="space-y-3 p-6 bg-white border border-neutral-200 rounded-xl">
              <h2 className="text-lg font-bold text-neutral-800">{content.visionTitle}</h2>
              <p className="text-sm text-neutral-500 font-normal leading-relaxed">{content.visionBody}</p>
            </div>
          </div>
        )}
      </CmsLoader>
    </div>
  );
}
