"use client";

import { toast as sonnerToast } from "sonner";

export const NOTIFICATION_DURATION = {
  default: 4500,
  warning: 6000,
  error: 7000,
} as const;

/** Keep Sonner IDs, promise updates and loading behavior while giving plain messages an info icon. */
export const toast: typeof sonnerToast = Object.assign(
  (...args: Parameters<typeof sonnerToast>) => sonnerToast.info(...args),
  sonnerToast,
  {
    message: sonnerToast.info,
    warning: (
      message: Parameters<typeof sonnerToast>[0],
      options?: Parameters<typeof sonnerToast>[1],
    ) =>
      sonnerToast.warning(message, {
        duration: NOTIFICATION_DURATION.warning,
        ...options,
      }),
    error: (
      message: Parameters<typeof sonnerToast>[0],
      options?: Parameters<typeof sonnerToast>[1],
    ) =>
      sonnerToast.error(message, {
        duration: NOTIFICATION_DURATION.error,
        ...options,
      }),
  },
);
