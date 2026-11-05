import type { Metadata } from "next";
import { UserDetailView } from "@/components/portal/users/UserDetailView";

export const metadata: Metadata = {
  title: "User Details | TixOza Organizer",
  robots: { index: false },
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <UserDetailView id={decodeURIComponent(id)} />;
}
