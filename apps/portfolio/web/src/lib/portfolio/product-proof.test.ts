import { describe, expect, it } from "vitest";
import { getProductProofPoints } from "./product-proof";

const cmsCopy = {
  eyebrow: "Insurance AR page-load time",
  headline: "15s → 2s",
  accent: "Manual claim checks",
  description: "70% fewer",
  supportingText: "",
  labels: {
    deliveryLabel: "Feature-development time",
    deliveryValue: "30% less through shared components",
  },
  isVisible: true,
};

describe("professional proof", () => {
  it("shows only CMS outcomes without inserting an application count", () => {
    expect(getProductProofPoints(cmsCopy)).toEqual([
      { label: cmsCopy.eyebrow, value: cmsCopy.headline },
      { label: cmsCopy.accent, value: cmsCopy.description },
      {
        label: cmsCopy.labels.deliveryLabel,
        value: cmsCopy.labels.deliveryValue,
      },
    ]);
  });
  it("omits an incomplete proof point rather than inventing one", () => {
    expect(getProductProofPoints({ ...cmsCopy, labels: {} })).toHaveLength(2);
  });
});
