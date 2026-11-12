"use client";

import type { ComponentProps } from "react";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@jayantgoyal/web-ui/input-otp";

/** Six-digit MFA input supporting paste and one-time-code autofill without changing the submitted field name. */
export function VerificationCodeInput(
  props: Omit<
    ComponentProps<typeof InputOTP>,
    "maxLength" | "render" | "children"
  >,
) {
  return (
    <InputOTP
      {...props}
      maxLength={6}
      minLength={6}
      inputMode="numeric"
      autoComplete="one-time-code"
      aria-label={props["aria-label"] ?? "Authenticator code"}
      containerClassName="justify-center"
      pattern="^[0-9]*$"
    >
      <InputOTPGroup>
        {Array.from({ length: 6 }, (_, index) => (
          <InputOTPSlot
            key={index}
            index={index}
            className="size-10 border-muted-foreground min-[360px]:size-11"
          />
        ))}
      </InputOTPGroup>
    </InputOTP>
  );
}
