import { redirect } from "next/navigation";

// The footer links here; the answers live on the Help Center.
export default function FaqPage() {
  redirect("/help#faqs");
}
