import { Mail } from "lucide-react";

/** Public contact information remains usable before JavaScript loads. */
export function EmailLink({
  email,
  variant,
}: {
  email: string;
  variant: "detail" | "icon";
}) {
  return (
    <a
      href={`mailto:${email}`}
      aria-label={variant === "icon" ? "Email me" : undefined}
      data-analytics-event="contact_intent"
      data-analytics-source="contact"
      data-analytics-destination="email"
    >
      <Mail aria-hidden="true" />
      {variant === "detail" ? (
        <span>
          <small>Email</small>
          {email}
        </span>
      ) : null}
    </a>
  );
}
