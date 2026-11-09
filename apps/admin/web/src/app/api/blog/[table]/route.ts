import { contentOperation, readBlogQueue } from "@/lib/content-data";
import { NextResponse } from "next/server";
import {
  validateTable,
  authorizeAndGetDataClient,
  validateBlogRequestBody,
  revalidateBlogPublicContent,
} from "./helpers";
import { ADMIN_CAPABILITIES } from "@/lib/access";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ table: string }> },
) {
  try {
    const { table } = await params;

    const tableError = validateTable(table);
    if (tableError) return tableError;

    const auth = await authorizeAndGetDataClient(
      ADMIN_CAPABILITIES.portfolioRead,
    );
    if ("error" in auth) return auth.error;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id && searchParams.get("view") === "queue") {
      const data = await readBlogQueue(auth.client);
      return NextResponse.json(
        { data },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    const { data, error } = await contentOperation(
      auth.client,
      table,
      "read",
      id,
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error fetching Blog data:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ table: string }> },
) {
  try {
    const { table } = await params;

    const tableError = validateTable(table);
    if (tableError) return tableError;

    const auth = await authorizeAndGetDataClient(
      ADMIN_CAPABILITIES.portfolioCreate,
    );
    if ("error" in auth) return auth.error;

    const body = await request.json();
    const payloadError = validateBlogRequestBody(body, "create");
    if (payloadError) return payloadError;

    const { data, error } = await contentOperation(
      auth.client,
      table,
      "create",
      null,
      body,
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidateBlogPublicContent();
    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error creating Blog data:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ table: string }> },
) {
  try {
    const { table } = await params;

    const tableError = validateTable(table);
    if (tableError) return tableError;

    const auth = await authorizeAndGetDataClient(
      ADMIN_CAPABILITIES.portfolioUpdate,
    );
    if ("error" in auth) return auth.error;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "ID is required for update" },
        { status: 400 },
      );
    }

    const body = await request.json();
    const payloadError = validateBlogRequestBody(body, "update");
    if (payloadError) return payloadError;

    const { data, error } = await contentOperation(
      auth.client,
      table,
      "update",
      id,
      body,
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidateBlogPublicContent();
    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error updating Blog data:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ table: string }> },
) {
  try {
    const { table } = await params;

    const tableError = validateTable(table);
    if (tableError) return tableError;

    const auth = await authorizeAndGetDataClient(
      ADMIN_CAPABILITIES.portfolioDelete,
    );
    if ("error" in auth) return auth.error;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "ID is required for delete" },
        { status: 400 },
      );
    }

    const { error } = await contentOperation(auth.client, table, "delete", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidateBlogPublicContent();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting Blog data:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
