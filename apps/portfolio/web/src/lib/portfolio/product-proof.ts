import { getSectionLabel } from "@jayantgoyal/portfolio-contracts";

import type { PortfolioSectionContent } from "./editorial-data";

/** Three CMS-owned outcomes; counts of applications are not impact evidence. */
export function getProductProofPoints(content: PortfolioSectionContent) {
  return [
    { label: content.eyebrow, value: content.headline },
    { label: content.accent, value: content.description },
    {
      label: getSectionLabel(content.labels, "deliveryLabel", ""),
      value: getSectionLabel(content.labels, "deliveryValue", ""),
    },
  ].filter((point) => point.label && point.value);
}
