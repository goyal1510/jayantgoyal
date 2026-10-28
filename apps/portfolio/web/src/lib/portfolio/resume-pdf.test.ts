import { afterEach, describe, expect, it, vi } from "vitest";

import { getResumePdf } from "./resume-pdf";

describe("résumé PDF loading", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shares the request while giving each renderer its own byte buffer", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(new Uint8Array([1, 2, 3])));
    vi.stubGlobal("fetch", fetchMock);

    const [first, second] = await Promise.all([
      getResumePdf(),
      getResumePdf(),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first).not.toBe(second);
    first[0] = 9;
    expect(second[0]).toBe(1);
  });
});