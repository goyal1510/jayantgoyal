"use client";
import { useState } from "react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { SelectField } from "@jayantgoyal/web-ui/select-field";
import { Label } from "@jayantgoyal/web-ui/label";
import {
  isProtectedCapability,
  type AccessCatalog,
  type AccessChange,
  type AccessRule,
} from "@/lib/access-control";

export function RuleEditor({
  rule,
  capabilities,
  disabled,
  onSave,
  onCancel,
}: {
  rule: AccessRule | null;
  capabilities: AccessCatalog["capabilities"];
  disabled: boolean;
  onSave: (value: AccessChange) => void;
  onCancel: () => void;
}) {
  const [condition, setCondition] = useState(rule?.condition ?? "require_mfa");
  return (
    <form
      className="space-y-5 rounded-lg border p-4 sm:p-6"
      onInput={(event) => {
        const input = event.currentTarget.elements.namedItem(
          "end",
        ) as HTMLInputElement | null;
        input?.setCustomValidity("");
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        if (
          condition === "utc_hours" &&
          Number(data.get("end")) <= Number(data.get("start"))
        ) {
          const input = event.currentTarget.elements.namedItem(
            "end",
          ) as HTMLInputElement;
          input.setCustomValidity("Choose an end hour after the start hour.");
          input.reportValidity();
          return;
        }
        onSave({
          kind: "rule",
          action: "save",
          id: rule?.id ?? null,
          name: String(data.get("name")),
          capability: String(data.get("capability")),
          condition,
          start: condition === "utc_hours" ? Number(data.get("start")) : null,
          end: condition === "utc_hours" ? Number(data.get("end")) : null,
          enabled: data.get("enabled") === "on",
          revision: rule?.revision ?? null,
        });
      }}
    >
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-lg font-semibold">
          {rule ? "Edit Attribute Rule" : "New Attribute Rule"}
        </h2>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Close
        </Button>
      </div>
      <p className="text-sm leading-6 text-muted-foreground">
        An enabled rule adds a requirement for everyone using the selected
        permission. All enabled rules must pass. Rules never grant permissions
        or bypass ownership checks.
      </p>
      <fieldset disabled={disabled} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="rule-name">Name</Label>
          <Input
            id="rule-name"
            name="name"
            defaultValue={rule?.name ?? ""}
            required
            maxLength={100}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rule-capability">Permission</Label>
          <SelectField
            searchable
            id="rule-capability"
            name="capability"
            defaultValue={rule?.capability_key ?? ""}
            required
            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
          >
            <option value="" disabled>
              Choose a permission
            </option>
            {capabilities
              .filter((c) => !isProtectedCapability(c.key))
              .map((c) => (
                <option key={c.key} value={c.key}>
                  {c.key}
                </option>
              ))}
          </SelectField>
        </div>
        <div className="space-y-2">
          <Label htmlFor="rule-condition">Attribute condition</Label>
          <SelectField
            searchable
            id="rule-condition"
            value={condition}
            onValueChange={(value) => setCondition(value as typeof condition)}
          >
            <option value="require_mfa">
              Session assurance: require verified MFA
            </option>
            <option value="utc_hours">
              Environment: allow only within UTC hours
            </option>
          </SelectField>
        </div>
        {condition === "require_mfa" ? (
          <p className="text-sm text-muted-foreground">
            The verified session must have assurance level AAL2. A password-only
            session will be denied this permission.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="rule-start">Start hour (UTC, inclusive)</Label>
              <Input
                id="rule-start"
                name="start"
                type="number"
                min={0}
                max={23}
                step={1}
                defaultValue={rule?.start_hour ?? 9}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rule-end">End hour (UTC, exclusive)</Label>
              <Input
                id="rule-end"
                name="end"
                type="number"
                min={1}
                max={24}
                step={1}
                defaultValue={rule?.end_hour ?? 18}
                required
              />
            </div>
            <p className="col-span-2 text-sm text-muted-foreground">
              Use a same-day window with the end after the start. Outside this
              window, the permission is denied.
            </p>
          </div>
        )}
        <label className="flex items-center gap-3 text-sm">
          <input
            name="enabled"
            type="checkbox"
            defaultChecked={rule?.enabled ?? true}
          />
          Rule enabled
        </label>
        <Button type="submit">Review and save</Button>
      </fieldset>
    </form>
  );
}
