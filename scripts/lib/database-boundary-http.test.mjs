import { describe, expect, it } from "vitest";
import { databaseAuthHeaders } from "./database-boundary-http.mjs";

describe("modern Supabase API key headers", () => {
  it.each(["sb_publishable_synthetic", "sb_secret_synthetic"])(
    "does not send %s as a JWT",
    (key) => {
      expect(databaseAuthHeaders(key, "studio")).toEqual({
        apikey: key,
        "accept-profile": "studio",
        "content-profile": "studio",
      });
    },
  );
});
