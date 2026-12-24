import { useState, type FormEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";

import { cn } from "@/lib/utils";

import { decoration, inset } from "./decoration";

// What is wrong with a field, in the page's own words: the browser's check finds it
// (`validity`), but its message follows the browser's language and quotes what was typed. A
// field fails only by being empty, by not being an email address or, the repeated password, by
// differing from the new one. An empty field names itself by its `data-missing`.
function wrong(input: HTMLInputElement | HTMLTextAreaElement) {
  const { valueMissing, typeMismatch } = input.validity;
  if (valueMissing) return input.dataset.missing ?? "";
  if (typeMismatch) return "Enter an email address like name@example.com.";
  return "The passwords do not match.";
}

// Every field of the form the browser's check finds wanting, by its name; a field named
// `repeat` must hold what the one named `password` holds.
function check(form: HTMLFormElement) {
  const password = form.elements.namedItem("password");
  const repeat = form.elements.namedItem("repeat");
  if (
    password instanceof HTMLInputElement &&
    repeat instanceof HTMLInputElement
  )
    repeat.setCustomValidity(repeat.value === password.value ? "" : "differs");
  const found: Record<string, string> = {};
  for (const element of form.elements)
    if (
      (element instanceof HTMLInputElement ||
        element instanceof HTMLTextAreaElement) &&
      !element.validity.valid
    )
      found[element.name] = wrong(element);
  return found;
}

// A form checked on submit: what is wrong, by field name, and whether the last submit found
// nothing wrong, which `onValid` then gets; `form` goes on the form element. A shown error
// follows the typing; a new one waits for the next submit, which takes the focus to the first
// field found wanting. A form that opens with a notice counts as sent until its first submit
// (`sentAtFirst`).
export function useCheckedForm(
  onValid?: (form: HTMLFormElement) => void,
  sentAtFirst = false,
) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(sentAtFirst);
  const form = {
    noValidate: true,
    onInput: (event: FormEvent<HTMLFormElement>) => {
      const found = check(event.currentTarget);
      setErrors((shown) =>
        Object.fromEntries(
          Object.entries(found).filter(([name]) => name in shown),
        ),
      );
    },
    onSubmit: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const found = check(event.currentTarget);
      // the errors are in the page before the first wanting field takes the focus
      flushSync(() => {
        setErrors(found);
        setSent(Object.keys(found).length === 0);
      });
      event.currentTarget
        .querySelector<HTMLElement>("[aria-invalid='true']")
        ?.focus();
      if (Object.keys(found).length === 0) onValid?.(event.currentTarget);
    },
  };
  return { errors, sent, form };
}

// What is wrong with a field, under its label: `id` is what the field's `aria-describedby`
// names.
export function Problem({
  id,
  className,
  children,
}: {
  id: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <p
      id={id}
      className={cn(
        inset,
        "flex items-center gap-3 text-xs sm:text-sm",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 shrink-0 bg-current", decoration)}
      />
      {children}
    </p>
  );
}
