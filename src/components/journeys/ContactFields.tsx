"use client";

import { useState } from "react";
import { useLocale } from "@/context/LocaleContext";
import { getJourneysCopy } from "@/lib/i18n/journeys";
import { getKeptField, keepField } from "@/lib/useKeptField";

const REQUIRED = ["firstName", "lastName", "email", "phone"] as const;
type Field = (typeof REQUIRED)[number] | "notes";
type Values = Record<Field, string>;

const FIELDS = [
  { key: "firstName", type: "text", autoComplete: "given-name" },
  { key: "lastName", type: "text", autoComplete: "family-name" },
  { key: "email", type: "email", autoComplete: "email" },
  { key: "phone", type: "tel", autoComplete: "tel" },
] as const;

/** Contact details shared by every request for a whole journey. */
export function useContact(idPrefix: string) {
  const { messages } = useLocale();
  const text = messages.checkout.validation;
  const [values, setValues] = useState<Values>(() => ({
    firstName: getKeptField("firstName"),
    lastName: getKeptField("lastName"),
    email: getKeptField("email"),
    phone: getKeptField("phone"),
    // A note belongs to one request, the contact to the guest.
    notes: getKeptField(`${idPrefix}-notes`),
  }));
  const [errors, setErrors] = useState<Partial<Values>>({});

  const set = (field: Field, value: string) => {
    keepField(field === "notes" ? `${idPrefix}-notes` : field, value);
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  /** True when complete; otherwise shows what is missing and goes there. */
  const validate = (): boolean => {
    const next: Partial<Values> = {};
    if (!values.firstName.trim()) next.firstName = text.firstNameRequired;
    if (!values.lastName.trim()) next.lastName = text.lastNameRequired;
    if (!values.email.trim()) next.email = text.emailRequired;
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()))
      next.email = text.emailInvalid;
    if (values.phone.trim().length < 6) next.phone = text.phoneRequired;
    setErrors(next);
    const first = REQUIRED.find((field) => next[field]);
    if (first) document.getElementById(`${idPrefix}-${first}`)?.focus();
    return !first;
  };

  const lead = {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    type: "adult" as const,
  };

  return { idPrefix, values, errors, set, validate, lead };
}

export function ContactFields({
  contact: { idPrefix, values, errors, set },
}: {
  contact: ReturnType<typeof useContact>;
}) {
  const { locale } = useLocale();
  const copy = getJourneysCopy(locale).contact;
  return (
    <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
      {FIELDS.map(({ key, type, autoComplete }) => {
        const id = `${idPrefix}-${key}`;
        return (
          <div key={key} className="min-w-0">
            <label htmlFor={id} className="block text-[13px] font-medium text-slate">
              {copy[key]} *
            </label>
            <input
              id={id}
              name={key}
              type={type}
              inputMode={type === "text" ? undefined : type}
              autoComplete={autoComplete}
              required
              value={values[key]}
              onChange={(event) => set(key, event.target.value)}
              aria-invalid={errors[key] ? "true" : undefined}
              aria-describedby={errors[key] ? `${id}-error` : undefined}
              className="field mt-1.5"
            />
            {errors[key] && (
              <p
                id={`${id}-error`}
                role="alert"
                className="mt-1 text-sm font-semibold text-accent"
              >
                {errors[key]}
              </p>
            )}
          </div>
        );
      })}
      <div className="min-w-0 sm:col-span-2">
        <label
          htmlFor={`${idPrefix}-notes`}
          className="block text-[13px] font-medium text-slate"
        >
          {copy.notes}
        </label>
        <textarea
          id={`${idPrefix}-notes`}
          name="notes"
          rows={3}
          maxLength={1500}
          value={values.notes}
          onChange={(event) => set("notes", event.target.value)}
          placeholder={copy.notesHint}
          className="field mt-1.5"
        />
      </div>
    </div>
  );
}
