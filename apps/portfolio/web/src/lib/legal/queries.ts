import "server-only";
import { cache } from "react";
import { withPublicDatabase } from "@jayantgoyal/web-auth/database";
import { readPublicPolicy } from "@jayantgoyal/web-auth/policies";

/** Live published release lookup; no hard-coded content can mask a failed policy read. */
export const getLegalDocument = cache((key: string) =>
  withPublicDatabase((tx) => readPublicPolicy(tx, key)),
);
