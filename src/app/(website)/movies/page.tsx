import type { Metadata } from "next";
import { Clapperboard } from "lucide-react";
import { CategoryPage } from "@/components/events/CategoryPage";

export const metadata: Metadata = {
  title: "Movies | TixOza",
  description: "Film screenings, premieres and movie nights near you.",
};

export default function MoviesPage() {
  return (
    <CategoryPage
      icon={Clapperboard}
      title="Movies"
      intro="Special screenings, premieres, film festivals and open-air movie nights happening near you."
      category={["Movies", "Movie", "Film", "Films", "Cinema"]}
    />
  );
}
