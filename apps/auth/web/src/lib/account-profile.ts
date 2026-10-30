import { cache } from "react";
import { readOwnProfile as readProfile } from "@jayantgoyal/web-auth/profile-data";

/** RSC request-only reuse; API mutations always perform their own live read. */
export const readOwnProfile = cache(readProfile);
