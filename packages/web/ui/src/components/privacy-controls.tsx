"use client";

import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, X } from "lucide-react";
import { applicationUrl } from "@jayantgoyal/web-urls";
import { PRIVACY_OPEN_EVENT, savePrivacyConsent } from "../lib/privacy-consent";
import { usePrivacyConsent } from "./privacy-store";

/** Shared policy destinations; no sign-in is required to read them. */
export function PrivacyLinks({
  portfolioOrigin,
}: {
  portfolioOrigin?: string;
}) {
  const destination = (path: string) =>
    applicationUrl(
      "portfolio",
      path,
      portfolioOrigin ?? process.env.NEXT_PUBLIC_PORTFOLIO_URL,
    );
  return (
    <>
      <a href={destination("/terms")}>Terms &amp; Conditions</a>
      <a href={destination("/privacy")}>Privacy Policy</a>
      <a href={destination("/cookies")}>Cookie policy</a>
      <a href={destination("/contact")}>Contact</a>
    </>
  );
}

/** The icon and accessible label always describe the saved browser choice. */
export function CookiePreferencesButton({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { consent } = usePrivacyConsent();
  const state = consent
    ? consent.analytics
      ? "accepted"
      : "rejected"
    : "unknown";
  const label =
    state === "accepted"
      ? "Analytics accepted"
      : state === "rejected"
        ? "Optional cookies rejected"
        : "Cookie preferences";
  return (
    <button
      type="button"
      className={`privacy-preferences${compact ? " privacy-preferences--compact" : ""}`}
      data-consent={state}
      title={`${label}. Manage cookie preferences`}
      aria-label={`${compact ? "Legal and privacy. " : ""}${label}. Manage cookie preferences`}
      onClick={() => window.dispatchEvent(new Event(PRIVACY_OPEN_EVENT))}
    >
      <span className="privacy-status" aria-hidden="true">
        <span className="privacy-status__accept">
          <Check size={13} strokeWidth={2.6} />
        </span>
        <span className="privacy-status__reject">
          <X size={11} strokeWidth={2.4} />
        </span>
      </span>
      <span>{compact ? "Legal & privacy" : "Cookie Preferences"}</span>
    </button>
  );
}

/** Non-blocking first-visit notice plus a reusable, keyboard-accessible preference dialog. */
export function PrivacyControls({
  portfolioOrigin,
}: {
  portfolioOrigin?: string;
}) {
  const destination = (path: string) =>
    applicationUrl(
      "portfolio",
      path,
      portfolioOrigin ?? process.env.NEXT_PUBLIC_PORTFOLIO_URL,
    );
  const { consent, ready } = usePrivacyConsent();
  const [open, setOpen] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const show = () => {
      setAnalytics(consent?.analytics ?? false);
      setError("");
      setOpen(true);
    };
    window.addEventListener(PRIVACY_OPEN_EVENT, show);
    return () => window.removeEventListener(PRIVACY_OPEN_EVENT, show);
  }, [consent?.analytics]);

  function save(value: boolean) {
    try {
      if (!savePrivacyConsent(value)) throw new Error("storage");
      setError("");
      setOpen(false);
    } catch {
      setAnalytics(false);
      setOpen(true);
      setError(
        "Your browser could not save this choice. Optional analytics is off for this page. Allow first-party cookies and try again to save your preference for future visits.",
      );
    }
  }

  return (
    <>
      {ready && !consent && !open && (
        <section
          className="privacy-banner privacy-ui"
          aria-label="Cookie choices"
        >
          <strong>Your privacy, your choice</strong>
          <p>
            Essential storage keeps sign-in and requested features working.
            Optional Google Analytics helps understand site usage. It stays off
            until you accept.
          </p>
          <div className="privacy-actions">
            <button type="button" onClick={() => save(false)}>
              Reject optional
            </button>
            <button type="button" onClick={() => save(true)}>
              Accept optional
            </button>
            <button
              type="button"
              onClick={() => {
                setAnalytics(false);
                setOpen(true);
              }}
            >
              Manage preferences
            </button>
          </div>
          {error && (
            <p role="alert" className="privacy-error">
              {error}
            </p>
          )}
          <a href={destination("/privacy")}>Read the privacy policy</a>
        </section>
      )}
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="privacy-overlay" />
          <Dialog.Content className="privacy-dialog privacy-ui">
            <Dialog.Title className="privacy-title">
              Privacy &amp; cookies
            </Dialog.Title>
            <Dialog.Description>
              Choose whether to allow optional browser analytics. These choices
              apply across Jayant Goyal’s production sites on this browser and
              device. Essential storage stays enabled.
            </Dialog.Description>
            <label className="privacy-option">
              <span>
                <strong>Essential storage</strong>
                <small>
                  Sign-in, security, this choice, and features you request.
                  Blocking it may prevent those features from working.
                </small>
              </span>
              <input
                type="checkbox"
                checked
                disabled
                aria-label="Essential storage always enabled"
              />
            </label>
            <label className="privacy-option">
              <span>
                <strong>Optional analytics</strong>
                <small>
                  Allow Google Analytics on Portfolio and Studio. No advertising
                  or ad-personalization storage is enabled by this choice.
                </small>
              </span>
              <input
                type="checkbox"
                checked={analytics}
                onChange={(event) => setAnalytics(event.target.checked)}
              />
            </label>
            <p className="privacy-note">
              Your choice is saved for 180 days. You can change it anytime from
              the footer. Rejecting analytics does not sign you out or delete
              your workspace data.
            </p>
            <div className="privacy-actions">
              <button type="button" onClick={() => save(false)}>
                Reject optional
              </button>
              <button type="button" onClick={() => save(true)}>
                Accept optional
              </button>
              <button type="button" onClick={() => save(analytics)}>
                Save preferences
              </button>
            </div>
            {error && (
              <p role="alert" className="privacy-error">
                {error}
              </p>
            )}
            <nav className="privacy-policy-links" aria-label="Legal documents">
              <PrivacyLinks portfolioOrigin={portfolioOrigin} />
            </nav>
            <Dialog.Close
              className="privacy-close"
              aria-label="Close privacy preferences"
            >
              <X size={18} />
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
