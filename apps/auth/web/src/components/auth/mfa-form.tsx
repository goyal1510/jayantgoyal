"use client";

import { useActionState } from "react";

import { verifyMfaAction } from "@/app/actions/mfa";
import { ActionMessage } from "@/components/auth/action-message";
import { SubmitButton } from "@/components/auth/submit-button";
import { AuthCard } from "@jayantgoyal/web-ui/auth-presentation";
import { VerificationCodeInput } from "@/components/auth/verification-code-input";

const initialState = {};

export function MfaForm({ returnTo }: { returnTo: string }) {
  const [state, action] = useActionState(verifyMfaAction, initialState);
  return (
    <AuthCard bare>
      <form action={action} className="space-y-5">
        <input type="hidden" name="return_to" value={returnTo} />
        <h1 className="text-center text-2xl font-bold">
          Two-Factor Authentication
        </h1>
        <VerificationCodeInput name="code" required />
        <ActionMessage state={state} />
        <SubmitButton idleLabel="Verify" pendingLabel="Verifying..." />
      </form>
    </AuthCard>
  );
}
