"use client";

import {
  Children,
  Fragment,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Combobox } from "./combobox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select";
import { cn } from "../lib/utils";

type Choice = { value: string; label: string; disabled?: boolean };

function textContent(children: ReactNode): string {
  return Children.toArray(children)
    .map((child) =>
      isValidElement<{ children?: ReactNode }>(child)
        ? textContent(child.props.children)
        : String(child),
    )
    .join("");
}

function choices(children: ReactNode): Choice[] {
  return Children.toArray(children).flatMap((child) => {
    if (
      !isValidElement<{
        children?: ReactNode;
        value?: string | number;
        disabled?: boolean;
      }>(child)
    )
      return [];
    if (child.type === Fragment || child.type === "optgroup")
      return choices(child.props.children);
    if (child.type !== "option") return [];
    const label = textContent(child.props.children);
    return [
      {
        value: String(child.props.value ?? label),
        label,
        disabled: child.props.disabled,
      },
    ];
  });
}

type SelectFieldProps = Omit<
  ComponentProps<"select">,
  "onChange" | "value" | "defaultValue" | "multiple" | "size"
> & {
  value?: string | number;
  defaultValue?: string | number;
  onValueChange?: (value: string) => void;
  searchable?: boolean;
};

/** Styled selection with real HTML form values, reset behavior and required validation, including empty-value choices. */
export function SelectField({
  children,
  value,
  defaultValue,
  onValueChange,
  searchable = false,
  id,
  name,
  disabled,
  required,
  className,
  onInvalid,
  ...props
}: SelectFieldProps) {
  const options = choices(children);
  const [internal, setInternal] = useState(
    String(defaultValue ?? options[0]?.value ?? ""),
  );
  const [invalid, setInvalid] = useState(false);
  const selected = String(value ?? internal);
  const generated = useId();
  const fieldId = id ?? generated;
  const errorId = `${fieldId}-error`;
  const control = useRef<HTMLButtonElement>(null);
  const native = useRef<HTMLSelectElement>(null);
  const initial = String(defaultValue ?? options[0]?.value ?? "");
  useEffect(() => {
    const form = native.current?.form;
    const reset = () => {
      setInternal(initial);
      setInvalid(false);
    };
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [initial]);
  function change(next: string) {
    setInternal(next);
    setInvalid(false);
    // Keep native validation summaries in containing forms in sync with the styled control.
    if (native.current) {
      native.current.value = next;
      native.current.dispatchEvent(new Event("input", { bubbles: true }));
    }
    onValueChange?.(next);
  }
  const accessible = {
    id: fieldId,
    disabled,
    "aria-label": props["aria-label"],
    "aria-labelledby": props["aria-labelledby"],
    "aria-describedby":
      [props["aria-describedby"], invalid ? errorId : undefined]
        .filter(Boolean)
        .join(" ") || undefined,
    "aria-invalid": props["aria-invalid"] || invalid,
    "aria-required": required,
  };
  return (
    <div className="min-w-0">
      <select
        {...props}
        ref={native}
        id={undefined}
        name={name}
        disabled={disabled}
        required={required}
        value={selected}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        onChange={(e) => change(e.target.value)}
        onInvalid={(e) => {
          onInvalid?.(e);
          e.preventDefault();
          setInvalid(true);
          control.current?.focus();
        }}
      >
        {children}
      </select>
      {searchable ? (
        <Combobox
          {...accessible}
          ref={control}
          className={className}
          options={options}
          value={selected}
          onValueChange={change}
        />
      ) : (
        <Select
          value={`choice:${selected}`}
          onValueChange={(next) => change(next.slice(7))}
          disabled={disabled}
        >
          <SelectTrigger
            {...accessible}
            ref={control}
            className={cn("min-h-11 w-full rounded-xl", className)}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" className="max-h-72">
            {options.map((option) => (
              <SelectItem
                key={option.value}
                value={`choice:${option.value}`}
                disabled={option.disabled}
                className="min-h-11"
              >
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {invalid && (
        <p id={errorId} role="alert" className="mt-1 text-sm text-destructive">
          Choose an option.
        </p>
      )}
    </div>
  );
}
