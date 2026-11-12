"use client";

import { useRef, useState } from "react";

import {
  cancelMfaEnrollmentAction,
  disableMfaAction,
  startMfaEnrollmentAction,
  verifyMfaEnrollmentAction,
} from "@/app/actions/mfa";
import type { MfaEnrollmentResult } from "@/lib/auth/action-support";
import { Button } from "@jayantgoyal/web-ui/button";
import { VerificationCodeInput } from "@/components/auth/verification-code-input";
import { SecuritySection } from "./security-section";
import { Label } from "@jayantgoyal/web-ui/label";
import { Switch } from "@jayantgoyal/web-ui/switch";

type Enrollment = NonNullable<MfaEnrollmentResult["enrollment"]>;

export function MfaManager({
  initialFactorId,
}: {
  initialFactorId: string | null;
}) {
  const [factorId, setFactorId] = useState(initialFactorId);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [confirmDisable, setConfirmDisable] = useState(false);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);
  const authenticatorSwitch = useRef<HTMLButtonElement>(null);

  function showResult(result: { error?: string; success?: string }) {
    setError(Boolean(result.error));
    setMessage(result.error ?? result.success ?? "");
  }

  async function startEnrollment() {
    setPending(true);
    setMessage("");
    const result = await startMfaEnrollmentAction();
    showResult(result);
    if (result.enrollment) setEnrollment(result.enrollment);
    setPending(false);
  }

  async function cancelEnrollment() {
    if (!enrollment) return;
    setPending(true);
    const result = await cancelMfaEnrollmentAction(enrollment.factorId);
    showResult(result);
    if (!result.error) {
      setEnrollment(null);
      setCode("");
    }
    setPending(false);
  }

  async function verifyEnrollment() {
    if (!enrollment) return;
    setPending(true);
    const result = await verifyMfaEnrollmentAction({
      factorId: enrollment.factorId,
      code,
    });
    showResult(result);
    if (!result.error) {
      setFactorId(enrollment.factorId);
      setEnrollment(null);
      setCode("");
    }
    setPending(false);
  }

  async function disableMfa() {
    if (!factorId || !confirmDisable || pending || code.length !== 6) return;
    setPending(true);
    setMessage("");
    try {
      const result = await disableMfaAction({ factorId, code });
      showResult(result);
      if (!result.error) {
        setFactorId(null);
        setConfirmDisable(false);
        setCode("");
        requestAnimationFrame(() => authenticatorSwitch.current?.focus());
      }
    } catch {
      showResult({ error: "Unable to turn off the authenticator. Try again." });
    } finally {
      setPending(false);
    }
  }

  function resetConfirmation() {
    setConfirmDisable(false);
    setCode("");
    setMessage("");
  }

  // Keep the switch in its verified state while a change awaits confirmation.
  function requestChange(nextEnabled: boolean) {
    resetConfirmation();
    if (nextEnabled) void startEnrollment();
    else if (!confirmDisable) setConfirmDisable(true);
  }

  const resultMessage = message ? (
    <p
      role={error ? "alert" : "status"}
      className={error ? "text-destructive text-sm" : "text-sm"}
    >
      {message}
    </p>
  ) : null;

  function renderControls() {
    if (enrollment) {
      return (
        <div className="space-y-4">
          <p className="text-center text-sm">
            Scan the QR code, then enter the six-digit code.
          </p>
          <div className="mx-auto w-fit rounded-lg border bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={enrollment.qrCode}
              alt="Authenticator QR code"
              width={180}
              height={180}
            />
          </div>
          <p className="text-muted-foreground break-all text-center font-mono text-xs">
            Manual key: {enrollment.secret}
          </p>
          <VerificationCodeInput value={code} onChange={setCode} />
          <div className="grid grid-cols-2 gap-2">
            <Button
              onClick={verifyEnrollment}
              disabled={pending || code.length !== 6}
            >
              Verify and enable
            </Button>
            <Button
              variant="ghost"
              onClick={cancelEnrollment}
              disabled={pending}
            >
              Cancel
            </Button>
          </div>
        </div>
      );
    }

    if (!confirmDisable) return null;

    return (
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void disableMfa();
        }}
      >
        <VerificationCodeInput
          aria-label="Authenticator code to turn off two-factor authentication"
          autoFocus
          required
          value={code}
          onChange={setCode}
        />
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="submit"
            variant="destructive"
            disabled={pending || code.length !== 6}
          >
            {pending ? "Turning off…" : "Turn off"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={() => {
              resetConfirmation();
              authenticatorSwitch.current?.focus();
            }}
          >
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  return (
    <SecuritySection
      section="mfa"
      title="Two-Factor Authentication"
      status={factorId ? "Enabled" : "Not set up"}
      action={factorId ? "Manage" : "Set up"}
      onClose={resetConfirmation}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="authenticator">Authenticator</Label>
          <Switch
            ref={authenticatorSwitch}
            id="authenticator"
            className="border-muted-foreground data-[state=checked]:bg-foreground"
            checked={Boolean(factorId)}
            disabled={pending || Boolean(enrollment)}
            onCheckedChange={requestChange}
          />
        </div>
        {renderControls()}
        {resultMessage}
      </div>
    </SecuritySection>
  );
}
