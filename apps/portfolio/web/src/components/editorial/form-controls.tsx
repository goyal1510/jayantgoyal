"use client";

import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import type { ComponentProps } from "react";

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
  id: string;
  options: readonly { value: string; label: string }[];
  value: string;
  onValueChange: (value: string) => void;
};

export function EditorialSelect({
  id,
  options,
  value,
  onValueChange,
}: EditorialSelectProps) {
  return (
    <div className="editorial-select">
      <Select.Root value={value} onValueChange={onValueChange}>
        <Select.Trigger id={id} className="editorial-select__trigger">
          <Select.Value />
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
    </div>
  );
}
