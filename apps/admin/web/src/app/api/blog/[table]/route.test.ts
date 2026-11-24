import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { authorizeAndGetClientMock, revalidateMock, readBlogQueueMock } =
  vi.hoisted(() => ({
    authorizeAndGetClientMock: vi.fn(),
    revalidateMock: vi.fn(),
    readBlogQueueMock: vi.fn(),
  }));

vi.mock("./helpers", async () => {
  const { NextResponse } = await import("next/server");
  const { validatePortfolioBlogWriteInput } = await import(
    "@jayantgoyal/portfolio-contracts"
  );

  function validateTable(table: string) {
    return table === "blog_posts"
      ? null
      : NextResponse.json({ error: "Invalid table" }, { status: 400 });
  }

  function validateBlogRequestBody(
    body: unknown,
    operation: "create" | "update",
  ) {
    const fields = validatePortfolioBlogWriteInput(body, operation);
    return fields.length === 0
      ? null
      : NextResponse.json(
          { error: "Invalid blog payload", fields },
          { status: 400 },
        );
  }

  return {
    validateTable,
    authorizeAndGetDataClient: authorizeAndGetClientMock,
    getBlogAdminSelectColumns: () =>
      "id, title, slug, excerpt, content, cover_image, tags, is_visible, is_published, published_at, created_at, updated_at",
    validateBlogRequestBody,
    revalidateBlogPublicContent: revalidateMock,
    TABLES_WITH_SORT_ORDER: [],
  };
});

vi.mock("@/lib/content-data", () => ({
  readBlogQueue: readBlogQueueMock,
  contentOperation: async (
    client: ReturnType<typeof makeClient>,
    table: string,
    operation: string,
    id: string | null,
    body: unknown,
  ) => {
    const query = client.schema("portfolio").from(table);
    if (operation === "create") return query.insert(body).select().single();
    if (operation === "update")
      return query.update(body).eq("id", id!).select().single();
    if (operation === "delete") return query.delete().eq("id", id!);
    if (id) return query.select().eq("id", id).single();
    return query.select();
  },
}));

import { GET, POST, PUT, DELETE } from "./route";

function request(
  url: string,
  init?: ConstructorParameters<typeof NextRequest>[1],
) {
  return new NextRequest(`https://admin.example.test${url}`, init);
}

function routeParams(table = "blog_posts") {
  return { params: Promise.resolve({ table }) };
}

function requireResponse(response: Response | undefined): Response {
  if (!response) throw new Error("Route handler returned no response");
  return response;
}

function makeClient({
  result = { data: { id: "post-1" }, error: null },
}: {
  result?: { data?: unknown; error?: { message: string } | null };
} = {}) {
  const builder = {
    select: vi.fn(() => builder),
    insert: vi.fn((payload?: unknown) => {
      void payload;
      return builder;
    }),
    update: vi.fn((payload?: unknown) => {
      void payload;
      return builder;
    }),
    eq: vi.fn((column?: string, value?: string) => {
      void column;
      void value;
      return builder;
    }),
    delete: vi.fn(() => builder),
    order: vi.fn(() => Promise.resolve(result)),
    single: vi.fn(() => Promise.resolve(result)),
    then: (resolve: (value: typeof result) => unknown) =>
      Promise.resolve(result).then(resolve),
  };

  return {
    schema: vi.fn((schema?: string) => {
      void schema;
      return {
        from: vi.fn((table?: string) => {
          void table;
          return builder;
        }),
      };
    }),
    builder,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Admin Blog CMS route contract", () => {
  it("requires the read capability and returns a private queue response", async () => {
    const req = request("/api/blog/blog_posts?view=queue");
    authorizeAndGetClientMock.mockResolvedValueOnce({
      error: new Response(null, { status: 403 }),
    });
    expect(requireResponse(await GET(req, routeParams())).status).toBe(403);
    expect(readBlogQueueMock).not.toHaveBeenCalled();

    const client = makeClient();
    const data = [{ id: "post-1", title: "Draft" }];
    authorizeAndGetClientMock.mockResolvedValueOnce({ client });
    readBlogQueueMock.mockResolvedValueOnce(data);
    const response = requireResponse(await GET(req, routeParams()));
    expect(authorizeAndGetClientMock).toHaveBeenLastCalledWith(
      "portfolio.content.read",
    );
    expect(readBlogQueueMock).toHaveBeenCalledWith(client);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await response.json()).toEqual({ data });
  });

  it("does not revalidate public pages on a read", async () => {
    const client = makeClient({ result: { data: [], error: null } });
    authorizeAndGetClientMock.mockResolvedValue({ client });

    const response = requireResponse(
      await GET(request("/api/blog/blog_posts"), routeParams()),
    );

    expect(response.status).toBe(200);
    expect(authorizeAndGetClientMock).toHaveBeenCalledWith(
      "portfolio.content.read",
    );
    expect(client.schema).toHaveBeenCalledWith("portfolio");
    expect(revalidateMock).not.toHaveBeenCalled();
  });

  it("rejects publishing without content and a publication timestamp", async () => {
    const client = makeClient();
    authorizeAndGetClientMock.mockResolvedValue({ client });

    const response = requireResponse(
      await POST(
        request("/api/blog/blog_posts", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title: "Draft",
            slug: "draft",
            content: "",
            is_visible: true,
            is_published: true,
            published_at: null,
          }),
        }),
        routeParams(),
      ),
    );

    expect(response.status).toBe(400);
    expect((await response.json()).fields).toEqual([
      "content is required",
      "published_at is required when publishing",
    ]);
    expect(client.builder.insert).not.toHaveBeenCalled();
  });

  it("revalidates the public Portfolio after a successful blog update", async () => {
    const client = makeClient();
    authorizeAndGetClientMock.mockResolvedValue({ client });

    const response = requireResponse(
      await PUT(
        request("/api/blog/blog_posts?id=post-1", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ title: "Updated note" }),
        }),
        routeParams(),
      ),
    );

    expect(response.status).toBe(200);
    expect(authorizeAndGetClientMock).toHaveBeenCalledWith(
      "portfolio.content.update",
    );
    expect(client.builder.update).toHaveBeenCalledWith({
      title: "Updated note",
    });
    expect(revalidateMock).toHaveBeenCalledOnce();
  });
});

it.each([
  ["POST", POST, "portfolio.content.create"],
  ["PUT", PUT, "portfolio.content.update"],
  ["DELETE", DELETE, "portfolio.content.delete"],
] as const)(
  "rejects a viewer's direct %s before any mutation",
  async (method, handler, capability) => {
    authorizeAndGetClientMock.mockResolvedValueOnce({
      error: new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
      }),
    });
    const response = await handler(
      request("/api/blog/blog_posts?id=post-1", { method }),
      routeParams(),
    );
    expect(requireResponse(response).status).toBe(403);
    expect(authorizeAndGetClientMock).toHaveBeenCalledWith(capability);
    expect(revalidateMock).not.toHaveBeenCalled();
  },
);
