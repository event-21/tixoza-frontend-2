import type { Metadata, Viewport } from "next";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "Gate Scanner | TixOza",
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#c73f50" };

export default function ScanLayout({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      {children}
      <Toaster position="top-center" />
    </QueryProvider>
  );
}
