import { describe, expect, it, vi } from "vitest";
import { createDatabase } from "./client";

const postgres = vi.hoisted(() => vi.fn(() => ({ end: vi.fn() })));
vi.mock("postgres", () => ({ default: postgres }));
vi.mock("drizzle-orm/postgres-js", () => ({ drizzle: vi.fn(() => ({})) }));

describe("PostgreSQL connection boundary", () => {
  it("uses a bounded pool with TLS verification for hosted PostgreSQL", () => {
    createDatabase({
      connectionString: "postgresql://runtime:secret@db.example.com/postgres",
    });
    expect(postgres).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.objectContaining({
        max: 1,
        prepare: false,
        ssl: { rejectUnauthorized: true },
        connect_timeout: 10,
      }),
    );
  });

  it("permits local verification without weakening hosted TLS", () => {
    createDatabase({
      connectionString: "postgresql://postgres@127.0.0.1:5432/postgres",
    });
    expect(postgres).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.objectContaining({ ssl: false }),
    );
  });

  it.each([
    "not-a-url",
    "https://user:secret@example.com",
    "postgresql://user:secret@example.com/db?sslmode=disable",
    "postgresql://postgres@localhost/db?host=example.com",
  ])(
    "rejects invalid/overriding settings without including credentials",
    (url) => {
      expect(() => createDatabase({ connectionString: url })).toThrow();
      try {
        createDatabase({ connectionString: url });
      } catch (error) {
        expect((error as Error).message).not.toContain("secret");
      }
    },
  );

  it.each([0, -1, 1.5, 11])(
    "rejects unbounded/invalid pools: %s",
    (maxConnections) => {
      expect(() =>
        createDatabase({
          connectionString: "postgresql://localhost/db",
          maxConnections,
        }),
      ).toThrow();
    },
  );
});

it("pins a valid public Supabase root only for exact provider hosts", async () => {
  const { X509Certificate } = await import("node:crypto");
  const { supabaseCa } = await import("./supabase-ca");
  const certificate = new X509Certificate(supabaseCa);
  expect(certificate.ca).toBe(true);
  expect(certificate.fingerprint256.replaceAll(":", "").toLowerCase()).toBe(
    "807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa",
  );
  expect(Date.parse(certificate.validTo)).toBeGreaterThan(
    Date.now() + 90 * 86400000,
  );
  createDatabase({
    connectionString:
      "postgresql://runtime:secret@aws-1-ap-south-1.pooler.supabase.com/postgres",
  });
  expect(postgres).toHaveBeenLastCalledWith(
    expect.any(String),
    expect.objectContaining({
      ssl: { rejectUnauthorized: true, ca: supabaseCa },
    }),
  );
  createDatabase({
    connectionString:
      "postgresql://runtime:secret@pooler.supabase.com.attacker.invalid/postgres",
  });
  expect(postgres).toHaveBeenLastCalledWith(
    expect.any(String),
    expect.objectContaining({ ssl: { rejectUnauthorized: true } }),
  );
});
