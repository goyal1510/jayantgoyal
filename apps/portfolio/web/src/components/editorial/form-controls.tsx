"use client";

import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useId, useRef, useState, type ComponentProps } from "react";

export function EditorialInput(props: ComponentProps<"input">) {
  return (
    <input {...props} className={`editorial-input ${props.className ?? ""}`} />
  );
}

export function EditorialTextarea(props: ComponentProps<"textarea">) {
  return (
    <textarea
      {...props}
      className={`editorial-textarea ${props.className ?? ""}`}
    />
  );
}

type EditorialSelectProps = {
  id?: string;
  name?: string;
  "aria-label"?: string;
  options: readonly { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
};

/** Editorial Radix selection backed by native form validation, serialization and reset. */
export function EditorialSelect({
  id,
  name,
  options,
  placeholder,
  required,
  disabled,
  value,
  defaultValue,
  onValueChange,
  "aria-label": ariaLabel,
}: EditorialSelectProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const initial =
    defaultValue ?? (placeholder ? "" : (options[0]?.value ?? ""));
  const [internal, setInternal] = useState(initial);
  const [invalid, setInvalid] = useState(false);
  const selected = value ?? internal;
  const native = useRef<HTMLSelectElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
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
    if (native.current) {
      native.current.value = next;
      native.current.dispatchEvent(new Event("input", { bubbles: true }));
    }
    onValueChange?.(next);
  }
  return (
    <div className="editorial-select">
      <select
        ref={native}
        className="editorial-select__native"
        aria-hidden="true"
        tabIndex={-1}
        name={name}
        required={required}
        disabled={disabled}
        value={selected}
        onChange={(event) => change(event.target.value)}
        onInvalid={(event) => {
          event.preventDefault();
          setInvalid(true);
          trigger.current?.focus();
        }}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <Select.Root value={selected} onValueChange={change} disabled={disabled}>
        <Select.Trigger
          ref={trigger}
          id={fieldId}
          className="editorial-select__trigger"
          aria-label={ariaLabel}
          aria-required={required}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? `${fieldId}-error` : undefined}
        >
          <Select.Value placeholder={placeholder} />
          <Select.Icon asChild>
            <ChevronDown aria-hidden="true" />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            className="editorial-select__content"
            position="popper"
            sideOffset={6}
            collisionPadding={12}
          >
            <Select.ScrollUpButton className="editorial-select__scroll">
              <ChevronUp aria-hidden="true" />
            </Select.ScrollUpButton>
            <Select.Viewport>
              {options.map((option) => (
                <Select.Item
                  key={option.value}
                  value={option.value}
                  className="editorial-select__item"
                >
                  <Select.ItemText>{option.label}</Select.ItemText>
                  <Select.ItemIndicator>
                    <Check aria-hidden="true" />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Viewport>
            <Select.ScrollDownButton className="editorial-select__scroll">
              <ChevronDown aria-hidden="true" />
            </Select.ScrollDownButton>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
      {invalid && (
        <p
          id={`${fieldId}-error`}
          className="editorial-field-error"
          role="alert"
        >
          Choose an option.
        </p>
      )}
    </div>
  );
}
