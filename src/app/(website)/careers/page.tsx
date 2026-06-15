"use client";

import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../../components/ui/card";
import { Button } from "../../../components/ui/button";
import { Badge } from "../../../components/ui/badge";

export default function CareersPage() {
  const jobs = [
    { title: "Senior Nephrologist Consultant", dept: "Nephrology", type: "Full Time", loc: "New York Medical Center" },
    { title: "Clinical Cardiology Specialist", dept: "Cardiology", type: "Full Time", loc: "New York Medical Center" },
    { title: "Registered ICU Nurse", dept: "Critical Care", type: "Shift Work", loc: "Boston Diagnostics Clinic" },
  ];

  return (
    <div className="max-w-[800px] mx-auto px-4 py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-neutral-900">Careers at Kidney Care</h1>
        <p className="text-sm text-neutral-400 mt-1">
          Join our clinical staff of physicians, nurses, and diagnostics engineers.
        </p>
      </div>

      <div className="space-y-4">
        {jobs.map((job, idx) => (
          <Card key={idx} className="hover:border-brand-300 transition-colors">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <div className="space-y-1">
                <CardTitle className="text-base font-bold text-neutral-800">{job.title}</CardTitle>
                <div className="flex items-center space-x-2 text-neutral-400 text-xs">
                  <span>{job.dept}</span>
                  <span>•</span>
                  <span>{job.loc}</span>
                </div>
              </div>
              <Badge variant="success">{job.type}</Badge>
            </CardHeader>
            <CardContent className="flex justify-end pt-2">
              <Button size="sm">Apply Position</Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
