import type { Metadata } from "next";
import { Drama } from "lucide-react";
import { CategoryPage } from "@/components/events/CategoryPage";

export const metadata: Metadata = {
  title: "Plays | TixOza",
  description: "Theatre, drama and stage performances near you.",
};

export default function PlaysPage() {
  return (
    <CategoryPage
      icon={Drama}
      title="Plays"
      intro="Theatre, drama and stage performances, from classic productions to new work by local companies."
      category={["Plays", "Play", "Theatre", "Theater", "Drama"]}
    />
  );
}
