/** Bounds synchronous decoding and JSON rendering for pasted tokens. */
export const MAX_JWT_LENGTH = 100_000;

function decodeSegment(segment: string, label: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]*$/.test(segment) || segment.length % 4 === 1) {
    throw new Error(`${label} must use unpadded Base64url encoding.`);
  }

  const binary = atob(segment.replace(/-/g, "+").replace(/_/g, "/"));
  // Reject nonzero unused bits rather than silently accepting altered encodings.
  const canonical = btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  if (canonical !== segment) {
    throw new Error(`${label} must use canonical Base64url encoding.`);
  }
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function decodeObject(segment: string, label: string): Record<string, unknown> {
  const bytes = decodeSegment(segment, label);
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      bytes,
    );
  } catch {
    throw new Error(`${label} must contain valid UTF-8 text.`);
  }

  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error(`${label} must contain valid JSON.`);
  }
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be a JSON object.`);
  }
  return value as Record<string, unknown>;
}

/**
 * Inspects a compact, three-part JWT entirely locally. This checks decodability,
 * not authenticity, algorithm support, claim validity, or authorization.
 * Error messages never include token contents. Encrypted JWTs are unsupported.
 */
export function parseJWT(input: string) {
  if (input.length > MAX_JWT_LENGTH) {
    throw new Error(
      "Token is too large. Use a token of 100,000 characters or fewer.",
    );
  }
  const parts = input.trim().split(".");
  if (parts.length === 5) {
    throw new Error(
      "Encrypted JWTs (five parts) cannot be decoded by this tool.",
    );
  }
  const [headerPart, payloadPart, signature] = parts;
  if (
    parts.length !== 3 ||
    !headerPart ||
    !payloadPart ||
    signature === undefined
  ) {
    throw new Error(
      "Enter a compact JWT with three dot-separated parts: header.payload.signature.",
    );
  }

  const header = decodeObject(headerPart, "Header");
  if (typeof header.alg !== "string" || !header.alg.trim()) {
    throw new Error("Header must include an alg string.");
  }
  if (header.b64 === false) {
    throw new Error(
      "Unencoded payloads are not supported by this JWT decoder.",
    );
  }
  const payload = decodeObject(payloadPart, "Payload");
  decodeSegment(signature, "Signature");
  if (header.alg === "none" ? signature !== "" : signature === "") {
    throw new Error(
      "An unsecured token must have an empty signature; other tokens must include one.",
    );
  }

  return { header, payload, signature };
}
