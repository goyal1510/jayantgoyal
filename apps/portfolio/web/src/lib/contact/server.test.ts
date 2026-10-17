import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { send, recipient } = vi.hoisted(() => ({
  send: vi.fn(),
  recipient: vi.fn(),
}));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));
vi.mock("../portfolio/editorial-server", () => ({
  getPortfolioContactEmail: recipient,
}));

import { deliverContactSubmission } from "./server";
import { CONTACT_LIMITS } from "./limits";

const valid = {
  name: "Local Test",
  email: "local@example.com",
  message: "Hello, I'd like to talk.",
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("RESEND_API_KEY", "test-key");
  recipient.mockResolvedValue("recipient@example.com");
  send.mockResolvedValue({ data: { id: "test-message" }, error: null });
});
afterEach(() => vi.unstubAllEnvs());

describe("Portfolio contact delivery", () => {
  it.each([
    {},
    { ...valid, name: "  " },
    { ...valid, message: "\n " },
    { ...valid, email: null },
  ])("requires name, email and message before delivery", async (input) => {
    await expect(deliverContactSubmission(input)).resolves.toEqual({
      success: false,
      error: "Name, email and message are required.",
      status: 400,
    });
    expect(send).not.toHaveBeenCalled();
    expect(recipient).not.toHaveBeenCalled();
  });

  it("rejects invalid email addresses before delivery", async () => {
    await expect(
      deliverContactSubmission({ ...valid, email: "invalid" }),
    ).resolves.toEqual({
      success: false,
      error: "Invalid email format",
      status: 400,
    });
    expect(send).not.toHaveBeenCalled();
  });

  it.each(["name", "email", "message"] as const)(
    "rejects oversized %s rather than truncating it",
    async (field) => {
      const result = await deliverContactSubmission({
        ...valid,
        [field]: "a".repeat(CONTACT_LIMITS[field] + 1),
      });
      expect(result).toMatchObject({ success: false, status: 400 });
      expect(send).not.toHaveBeenCalled();
    },
  );

  it("delivers just the three fields with trimmed values, escaped HTML and a plain-text version", async () => {
    const message =
      "Hello <script>alert('test')</script>\nA second line & more.";
    await expect(
      deliverContactSubmission({
        name: "  Local <Test>  ",
        email: " local@example.com ",
        message: ` ${message} `,
      }),
    ).resolves.toEqual({ success: true, messageId: "test-message" });
    expect(recipient).toHaveBeenCalledOnce();
    expect(send).toHaveBeenCalledOnce();
    const payload = send.mock.calls[0]![0];
    expect(payload).toMatchObject({
      to: ["recipient@example.com"],
      replyTo: "local@example.com",
      subject: "New Portfolio message",
    });
    expect(payload.html).toContain("Local &lt;Test&gt;");
    expect(payload.html).toContain("&lt;script&gt;");
    expect(payload.html).not.toContain("<script>");
    expect(payload.text).toContain(message);
    expect(payload.text).not.toMatch(/Stage:|Timeline:|Outcome needed:/);
  });

  it("preserves a message at the maximum length", async () => {
    const message = "x".repeat(CONTACT_LIMITS.message);
    await expect(
      deliverContactSubmission({ ...valid, message }),
    ).resolves.toMatchObject({ success: true });
    expect(send.mock.calls[0]![0].text).toContain(message);
  });

  it("returns a safe error if the email provider rejects delivery", async () => {
    send.mockResolvedValue({
      data: null,
      error: { message: "Provider detail" },
    });
    const result = await deliverContactSubmission(valid);
    expect(result).toMatchObject({ success: false, status: 500 });
    expect(JSON.stringify(result)).not.toContain("Provider detail");
  });

  it("returns a safe error if recipient lookup or delivery fails", async () => {
    recipient.mockRejectedValue(new Error("Internal detail"));
    const result = await deliverContactSubmission(valid);
    expect(result).toMatchObject({ success: false, status: 500 });
    expect(send).not.toHaveBeenCalled();
    expect(JSON.stringify(result)).not.toContain("Internal detail");
  });
});
