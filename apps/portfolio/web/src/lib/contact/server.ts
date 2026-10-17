import { Resend } from "resend";

import { CONTACT_LIMITS } from "./limits";
import { getPortfolioContactEmail } from "../portfolio/editorial-server";

export type ContactDeliveryResult =
  | { success: true; messageId?: string }
  | { success: false; error: string; status: 400 | 500 };

function normalizeField(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "'": "&#39;",
      '"': "&quot;",
    };
    return entities[character] ?? character;
  });
}

/** Validates the three contact fields, loads the CMS recipient, and delivers escaped HTML plus plain text through Resend. */
export async function deliverContactSubmission(
  input: Record<string, unknown>,
): Promise<ContactDeliveryResult> {
  const name = normalizeField(input.name);
  const email = normalizeField(input.email);
  const message = normalizeField(input.message);

  if (!name || !email || !message) {
    return {
      success: false,
      error: "Name, email and message are required.",
      status: 400,
    };
  }
  for (const field of ["name", "email", "message"] as const) {
    if (normalizeField(input[field]).length > CONTACT_LIMITS[field]) {
      const label = field.charAt(0).toUpperCase() + field.slice(1);
      return {
        success: false,
        error: `${label} must be ${CONTACT_LIMITS[field].toLocaleString("en-US")} characters or fewer.`,
        status: 400,
      };
    }
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { success: false, error: "Invalid email format", status: 400 };
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("RESEND_API_KEY is not configured");
    return {
      success: false,
      error: "Email service is not configured. Please contact support.",
      status: 500,
    };
  }

  try {
    const recipient = await getPortfolioContactEmail();
    const resend = new Resend(apiKey);
    const from =
      process.env.RESEND_FROM_EMAIL ??
      "Portfolio Contact <onboarding@resend.dev>";
    const { data, error } = await resend.emails.send({
      from,
      to: [recipient],
      replyTo: email,
      subject: "New Portfolio message",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>New Portfolio message</h2>
          <p><strong>Name:</strong> ${escapeHtml(name)}</p>
          <p><strong>Email:</strong> ${escapeHtml(email)}</p>
          <p style="white-space: pre-wrap;">${escapeHtml(message)}</p>
        </div>
      `,
      text: `New Portfolio message

Name: ${name}
Email: ${email}

${message}`,
    });

    if (error) {
      console.error("Resend error:", error);
      return {
        success: false,
        error: "Failed to send email. Please try again later.",
        status: 500,
      };
    }

    return { success: true, messageId: data?.id };
  } catch (error) {
    console.error("Error submitting contact form:", error);
    return {
      success: false,
      error: "Failed to send message. Please try again.",
      status: 500,
    };
  }
}
