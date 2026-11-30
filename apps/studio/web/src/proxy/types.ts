import type { NextRequest, NextResponse } from "next/server";
import type { StudioMfaStatus } from "@/lib/auth/mfa-status";

export interface ProxyContext {
  request: NextRequest;
  response: NextResponse;
  pathname: string;
  isAuthed: boolean;
  productAccess: boolean;
  productAccessError?: boolean;
  termsAccepted: boolean;
  isPublic: boolean;
  mfaStatus: StudioMfaStatus | null;
}

/**
 * A middleware function in the proxy chain.
 * Return a NextResponse to short-circuit (redirect/block).
 * Return null to pass through to the next middleware.
 */
export type ProxyMiddleware = (
  ctx: ProxyContext,
) => Promise<NextResponse | null>;
