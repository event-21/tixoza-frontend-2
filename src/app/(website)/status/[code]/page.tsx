import { notFound } from "next/navigation";
import { StatusScreen, type StatusCode } from "@/components/ui/StatusScreen";

// Dev-only preview of the status pages: /status/401, /status/404, /status/500.
export default async function StatusPreviewPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const n = Number(code);
  if (process.env.NODE_ENV === "production" || ![401, 404, 500].includes(n)) notFound();
  return <StatusScreen code={n as StatusCode} />;
}
