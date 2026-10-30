import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { authorizeAndGetDataClientMock, revalidateMock, callMock } = vi.hoisted(
  () => ({
    authorizeAndGetDataClientMock: vi.fn(),
    revalidateMock: vi.fn(),
    callMock: vi.fn(),
  }),
);

vi.mock("../[table]/helpers", () => ({
  authorizeAndGetDataClient: authorizeAndGetDataClientMock,
  revalidatePortfolioPublicContent: revalidateMock,
}));

vi.mock("@jayantgoyal/web-auth/data", () => ({ callData: callMock }));

import { PUT } from "./route";

function request(body: unknown) {
  return new NextRequest(
    "https://admin.example.test/api/portfolio/section-presentation",
    {
      method: "PUT",
      body: JSON.stringify(body),
      headers: { "content-type": "application/json" },
    },
  );
}

function requireResponse(response: Response | undefined): Response {
  if (!response) throw new Error("Route handler returned no response");
  return response;
}

const validCopy = {
  eyebrow: "About",
  headline: "A considered practice",
  accent: "practice",
  description: "Description",
  supporting_text: "Supporting text",
  labels: {},
  is_visible: true,
};

const validNavigation = {
  label: "About",
  note: "Story",
  sort_order: 1,
  is_visible: true,
};

function makeRpcClient(result: {
  data: unknown;
  error: { message: string } | null;
}) {
  const rpc = callMock.mockResolvedValue(result);
  const schema = vi.fn(() => ({ rpc }));
  return { client: { schema }, schema, rpc };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Admin section presentation route", () => {
  it("rejects malformed presentation payloads before authorization", async () => {
    const response = requireResponse(
      await PUT(request({ section_key: "unknown" })),
    );

    expect(response.status).toBe(400);
    expect((await response.json()).fields).toEqual(
      expect.arrayContaining([
        "section_key must be a supported Portfolio section",
        "copy is required",
        "navigation is required",
      ]),
    );
    expect(authorizeAndGetDataClientMock).not.toHaveBeenCalled();
  });

  it("saves copy and navigation through one transactional RPC", async () => {
    const saved = {
      sectionContent: { id: "copy-1", section_key: "about", ...validCopy },
      navigation: {
        id: "nav-1",
        section_id: "about",
        ...validNavigation,
      },
    };
    const rpcClient = makeRpcClient({ data: saved, error: null });
    authorizeAndGetDataClientMock.mockResolvedValue({
      client: rpcClient.client,
    });

    const response = requireResponse(
      await PUT(
        request({
          section_key: "about",
          copy: validCopy,
          navigation: validNavigation,
        }),
      ),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: saved });
    expect(authorizeAndGetDataClientMock).toHaveBeenCalledWith(
      "portfolio.content.update",
    );
    expect(rpcClient.rpc).toHaveBeenCalledWith(
      rpcClient.client,
      "portfolio.save_section_presentation",
      {
        p_section_key: "about",
        p_copy: validCopy,
        p_navigation: validNavigation,
      },
      true,
    );
    expect(revalidateMock).toHaveBeenCalledOnce();
  });

  it("passes null navigation without creating a second write path", async () => {
    const saved = {
      sectionContent: { id: "copy-1", section_key: "hero", ...validCopy },
      navigation: null,
    };
    const rpcClient = makeRpcClient({ data: saved, error: null });
    authorizeAndGetDataClientMock.mockResolvedValue({
      client: rpcClient.client,
    });

    const response = requireResponse(
      await PUT(
        request({
          section_key: "hero",
          copy: validCopy,
          navigation: null,
        }),
      ),
    );

    expect(response.status).toBe(200);
    expect(rpcClient.rpc).toHaveBeenCalledWith(
      rpcClient.client,
      "portfolio.save_section_presentation",
      {
        p_section_key: "hero",
        p_copy: validCopy,
        p_navigation: null,
      },
      true,
    );
  });

  it("does not revalidate when the transaction fails", async () => {
    const rpcClient = makeRpcClient({
      data: null,
      error: { message: "transaction failed" },
    });
    authorizeAndGetDataClientMock.mockResolvedValue({
      client: rpcClient.client,
    });

    const response = requireResponse(
      await PUT(
        request({
          section_key: "about",
          copy: validCopy,
          navigation: validNavigation,
        }),
      ),
    );

    expect(response.status).toBe(500);
    expect((await response.json()).error).toBe("transaction failed");
    expect(revalidateMock).not.toHaveBeenCalled();
  });
});
