import type { Metadata } from "next";
import { Trophy } from "lucide-react";
import { CategoryPage } from "@/components/events/CategoryPage";

export const metadata: Metadata = {
  title: "Sports | TixOza",
  description: "Matches, marathons, tournaments and fitness events near you.",
};

export default function SportsPage() {
  return (
    <CategoryPage
      icon={Trophy}
      title="Sports"
      intro="Cricket, football, marathons, tournaments and fitness events. Book your seat or your spot at the start line."
      category={["Sports", "Sport", "Fitness"]}
    />
  );
}
