import type { Metadata } from "next";
import { CategoriesView } from "@/components/portal/categories/CategoriesView";

export const metadata: Metadata = {
  title: "Category Management | TixOza Organizer",
  robots: { index: false },
};

export default function OrganizerCategoriesPage() {
  return <CategoriesView />;
}
