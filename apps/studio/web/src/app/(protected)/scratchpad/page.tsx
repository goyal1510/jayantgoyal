import type { Metadata } from "next"
import { ScratchpadPage } from "@/components/scratchpad/scratchpad-page"

export const metadata: Metadata = {
  title: "Sync Scratchpad",
  robots: { index: false, follow: false },
  description: "Personal Kanban boards for notes, tasks, code, links, and documents.",
}

export default function ScratchpadRoute() {
  return <ScratchpadPage />
}
