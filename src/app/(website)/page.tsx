"use client";

import React from "react";
import { HeroSlider } from "../../components/home/HeroSlider";
import { ScheduleArea } from "../../components/home/ScheduleArea";

export default function HomePage() {
 
  return (
    <div className="space-y-16 pb-12">
      {/* Hero Slider Area */}
      <HeroSlider />

      {/* Schedule Area */}
      <ScheduleArea />
      
     
    </div>
  );
}
