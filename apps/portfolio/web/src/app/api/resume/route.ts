import { createSign } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { NextResponse } from "next/server";

import { getPortfolioShellData } from "@/lib/portfolio/editorial-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const DRIVE_EXPORT_MIME_TYPE = "application/pdf";
const DRIVE_READONLY_SCOPE = "https://www.googleapis.com/auth/drive.readonly";
const RESUME_FILE_NAME = "Jayant_Goyal_Full_Stack_Software_Engineer.pdf";
const RESUME_CACHE_DURATION_MS = 5 * 60 * 1000;
const STATIC_RESUME_PATH = join(
  process.cwd(),
  "public",
  "documents",
  RESUME_FILE_NAME,
);
let cachedGoogleResume: { pdf: ArrayBuffer; expiresAt: number } | null = null;
let googleResumeRequest: Promise<ArrayBuffer> | null = null;
let staticResumeRequest: Promise<ArrayBuffer> | null = null;

function base64Url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function getPrivateKey(): string | undefined {
  return process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, "\n");
}

function createServiceAccountAssertion(
  email: string,
  privateKey: string,
): string {
  const now = Math.floor(Date.now() / 1000);
  const header = {
    alg: "RS256",
    typ: "JWT",
  };
  const payload = {
    iss: email,
    scope: DRIVE_READONLY_SCOPE,
    aud: GOOGLE_TOKEN_URL,
    exp: now + 60 * 60,
    iat: now,
  };

  const unsignedToken = `${base64Url(JSON.stringify(header))}.${base64Url(JSON.stringify(payload))}`;
  const signature = createSign("RSA-SHA256")
    .update(unsignedToken)
    .sign(privateKey);

  return `${unsignedToken}.${base64Url(signature)}`;
}

async function getAccessToken(
  email: string,
  privateKey: string,
): Promise<string> {
  const assertion = createServiceAccountAssertion(email, privateKey);
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `Google token request failed with status ${response.status}`,
    );
  }

  const data = (await response.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error("Google token response did not include an access token");
  }

  return data.access_token;
}

async function exportResumePdf(
  documentId: string,
  accessToken: string,
): Promise<ArrayBuffer> {
  const exportUrl = new URL(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(documentId)}/export`,
  );
  exportUrl.searchParams.set("mimeType", DRIVE_EXPORT_MIME_TYPE);

  const response = await fetch(exportUrl, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `Google Drive export failed with status ${response.status}`,
    );
  }

  return response.arrayBuffer();
}

function getGoogleResumePdf(
  documentId: string,
  email: string,
  privateKey: string,
): Promise<ArrayBuffer> {
  if (cachedGoogleResume && cachedGoogleResume.expiresAt > Date.now()) {
    return Promise.resolve(cachedGoogleResume.pdf);
  }

  if (!googleResumeRequest) {
    googleResumeRequest = getAccessToken(email, privateKey)
      .then((accessToken) => exportResumePdf(documentId, accessToken))
      .then((pdf) => {
        cachedGoogleResume = {
          pdf,
          expiresAt: Date.now() + RESUME_CACHE_DURATION_MS,
        };
        return pdf;
      })
      .finally(() => {
        googleResumeRequest = null;
      });
  }

  return googleResumeRequest;
}

function readStaticResume(): Promise<ArrayBuffer> {
  if (!staticResumeRequest) {
    staticResumeRequest = readFile(STATIC_RESUME_PATH)
      .then((buffer) => buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength))
      .catch((error) => {
        staticResumeRequest = null;
        throw error;
      });
  }

  return staticResumeRequest;
}

function resumeResponse(pdf: Buffer | ArrayBuffer): NextResponse {
  const bytes =
    pdf instanceof ArrayBuffer ? new Uint8Array(pdf.slice(0)) : Buffer.from(pdf);

  return new NextResponse(bytes as unknown as BodyInit, {
    headers: {
      "Content-Type": DRIVE_EXPORT_MIME_TYPE,
      "Content-Disposition": 'inline; filename="' + RESUME_FILE_NAME + '"',
      "Cache-Control":
        "public, max-age=300, s-maxage=300, stale-while-revalidate=3600",
    },
  });
}

export async function GET(request: Request) {
  const { profile } = await getPortfolioShellData();
  const documentId = process.env.GOOGLE_RESUME_DOCUMENT_ID;
  const serviceAccountEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = getPrivateKey();

  if (!documentId || !serviceAccountEmail || !privateKey) {
    try {
      return resumeResponse(await readStaticResume());
    } catch (error) {
      console.error("Static resume fallback failed", error);
      const configuredResume = new URL(profile.resume, request.url);
      if (configuredResume.pathname !== "/api/resume") {
        return NextResponse.redirect(configuredResume, 307);
      }

      return NextResponse.json(
        { error: "The CMS resume source is not currently available." },
        { status: 503 },
      );
    }
  }

  try {
    const staticPdf = await readStaticResume().catch(() => null);
    if (staticPdf) {
      void getGoogleResumePdf(documentId, serviceAccountEmail, privateKey).catch(
        (error) => {
          console.error("Background resume refresh failed", error);
        },
      );
      return resumeResponse(staticPdf);
    }

    const pdf = await getGoogleResumePdf(
      documentId,
      serviceAccountEmail,
      privateKey,
    );

    return resumeResponse(pdf);
  } catch (error) {
    console.error("Resume export failed", error);

    try {
      return resumeResponse(await readStaticResume());
    } catch (fallbackError) {
      console.error("Static resume fallback failed", fallbackError);
      return NextResponse.json(
        { error: "Unable to export resume PDF." },
        { status: 502 },
      );
    }
  }
}
