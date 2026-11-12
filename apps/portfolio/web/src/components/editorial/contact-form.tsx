"use client";

import { Send } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "@jayantgoyal/web-ui/sonner";

import { CONTACT_LIMITS } from "@/lib/contact/limits";
import { EditorialInput, EditorialTextarea } from "./form-controls";
import { trackPortfolioEvent } from "@/lib/analytics/events";
import type { FormEvent } from "react";

export function ContactForm({
  initialMessage,
  leadSource = "direct",
}: {
  initialMessage?: string;
  leadSource?: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);

    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as {
        success?: boolean;
        error?: string;
      };

      if (!response.ok || !result.success) {
        throw new Error(result.error ?? "Unable to send your message.");
      }

      formRef.current?.reset();
      const messageField = formRef.current?.elements.namedItem("message");
      if (messageField instanceof HTMLTextAreaElement) messageField.value = "";
      trackPortfolioEvent("generate_lead", {
        form_name: "portfolio_contact",
        lead_source: leadSource,
      });
      toast.success("Message sent. I’ll get back to you as soon as possible.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to send your message.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      ref={formRef}
      className="contact-form"
      onSubmit={submit}
      aria-busy={pending}
    >
      <label>
        <span>Name</span>
        <EditorialInput
          name="name"
          required
          maxLength={CONTACT_LIMITS.name}
          autoComplete="name"
        />
      </label>
      <label>
        <span>Email</span>
        <EditorialInput
          name="email"
          type="email"
          required
          maxLength={CONTACT_LIMITS.email}
          autoComplete="email"
        />
      </label>
      <label>
        <span>Message</span>
        <EditorialTextarea
          name="message"
          required
          maxLength={CONTACT_LIMITS.message}
          rows={4}
          defaultValue={initialMessage}
          placeholder="What would you like to talk about?"
        />
      </label>
      <div className="contact-form__submit">
        <button type="submit" disabled={pending}>
          {pending ? "Sending…" : "Send message"}
          <Send aria-hidden="true" />
        </button>
        <p>I normally reply within one business day.</p>
      </div>
    </form>
  );
}
