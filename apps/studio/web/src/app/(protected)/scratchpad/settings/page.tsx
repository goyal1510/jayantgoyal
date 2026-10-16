import type { Metadata } from "next";
import { ScratchpadPage } from "@/components/scratchpad/scratchpad-page";
export const metadata: Metadata = {
  title: "Settings | Sync Scratchpad",
  robots: { index: false, follow: false },
};
export default function ScratchpadSettingsPage() {
  return <ScratchpadPage view="settings" />;
}
