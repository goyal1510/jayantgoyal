"use client";

import { Send } from "lucide-react";
import { useRef, useState } from "react";

import {
  CONTACT_STAGE_OPTIONS,
  CONTACT_TIMELINE_OPTIONS,
} from "@/lib/contact/options";
import {
  EditorialInput,
  EditorialSelect,
  EditorialTextarea,
} from "./form-controls";
import { trackPortfolioEvent } from "@/lib/analytics/events";
import type { FormEvent } from "react";

type FormStatus =
  | { type: "idle" }
  | { type: "success"; message: string }
  | { type: "error"; message: string };

export function ContactForm({
  initialProject,
  leadSource = "direct",
}: {
  initialProject?: string;
  leadSource?: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<FormStatus>({ type: "idle" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setStatus({ type: "idle" });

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
      const projectField = formRef.current?.elements.namedItem("project");
      if (projectField instanceof HTMLTextAreaElement) projectField.value = "";
      trackPortfolioEvent("generate_lead", {
        form_name: "portfolio_contact",
        lead_source: leadSource,
      });
      setStatus({
        type: "success",
        message: "Message sent. I’ll get back to you as soon as possible.",
      });
    } catch (error) {
      setStatus({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to send your message.",
      });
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
      <div className="contact-form__row">
        <label>
          <span>Name</span>
          <EditorialInput
            name="name"
            required
            maxLength={120}
            autoComplete="name"
          />
        </label>
        <label>
          <span>Email</span>
          <EditorialInput
            name="email"
            type="email"
            required
            maxLength={320}
            autoComplete="email"
          />
        </label>
      </div>
      <label>
        <span>What are you building?</span>
        <EditorialTextarea
          name="project"
          required
          maxLength={600}
          rows={3}
          defaultValue={initialProject}
        />
      </label>
      <div className="contact-form__row">
        <div className="contact-form__field">
          <label htmlFor="contact-stage">Current stage</label>
          <EditorialSelect
            id="contact-stage"
            name="stage"
            required
            placeholder="Select stage"
            options={CONTACT_STAGE_OPTIONS}
          />
        </div>
        <div className="contact-form__field">
          <label htmlFor="contact-timeline">Target timeline</label>
          <EditorialSelect
            id="contact-timeline"
            name="timeline"
            required
            placeholder="Select timeline"
            options={CONTACT_TIMELINE_OPTIONS}
          />
        </div>
      </div>
      <label>
        <span>What outcome do you need?</span>
        <EditorialTextarea name="outcome" required maxLength={1_200} rows={3} />
      </label>
      <label>
        <span>Anything else that would help?</span>
        <EditorialTextarea name="context" maxLength={3_000} rows={4} />
      </label>
      <div className="contact-form__submit">
        <button type="submit" disabled={pending}>
          {pending ? "Sending…" : "Send message"}
          <Send aria-hidden="true" />
        </button>
        <p
          className={
            status.type === "error"
              ? "is-error"
              : status.type === "success"
                ? "is-success"
                : undefined
          }
          aria-live="polite"
        >
          {status.type === "idle"
            ? "A short brief is enough. I normally reply within one business day."
            : status.message}
        </p>
      </div>
    </form>
  );
}
