import { CircleAlert, Info } from "lucide-react";
import { Badge } from "@jayantgoyal/web-ui/badge";

/** Keeps persistent panel states readable without duplicating toast notifications. */
export function QuickToolPanelState({
  title,
  description,
  alert = false,
}: {
  title: string;
  description: string;
  alert?: boolean;
}) {
  const Icon = alert ? CircleAlert : Info;
  return (
    <div
      role={alert ? "alert" : "status"}
      className="flex min-h-44 flex-col items-center justify-center gap-3 px-2 py-6 text-center"
    >
      <Badge variant="secondary" className="gap-2 px-3 py-1.5 font-medium">
        <Icon className="size-3.5 shrink-0" aria-hidden="true" />
        {title}
      </Badge>
      <p className="max-w-64 text-sm leading-6 text-muted-foreground">
        {description}
      </p>
    </div>
  );
}
