import { CircularLoader } from "@jayantgoyal/web-ui/circular-loader";
import { PendingIndicator } from "@jayantgoyal/web-ui/pending-indicator";

export default function Loading() {
  return (
    <PendingIndicator label="Loading Studio" className="min-h-svh">
      <CircularLoader />
    </PendingIndicator>
  );
}
