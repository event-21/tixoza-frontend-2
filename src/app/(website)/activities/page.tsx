import type { Metadata } from "next";
import { Palette } from "lucide-react";
import { CategoryPage } from "@/components/events/CategoryPage";

export const metadata: Metadata = {
  title: "Activities | TixOza",
  description: "Workshops, classes, tours and hands-on experiences near you.",
};

export default function ActivitiesPage() {
  return (
    <CategoryPage
      icon={Palette}
      title="Activities"
      intro="Workshops, classes, tours and hands-on experiences. Learn something new or try something different this weekend."
      category={["Activities", "Activity", "Workshop", "Workshops", "Experiences"]}
    />
  );
}
