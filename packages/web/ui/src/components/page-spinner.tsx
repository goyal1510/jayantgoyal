import { Spinner } from "./spinner";
import { PendingIndicator } from "./pending-indicator";

export function PageSpinner({ label = "Loading page" }: { label?: string }) {
  return (
    <PendingIndicator label={label} className="min-h-[50vh] flex-1">
      <Spinner size="lg" />
    </PendingIndicator>
  );
}
