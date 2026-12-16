import React from "react";

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-xs font-medium text-error">
      {message}
    </p>
  );
}

interface BaseFieldProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
}

export interface TextFieldProps
  extends BaseFieldProps,
    Omit<React.InputHTMLAttributes<HTMLInputElement>, "id"> {}

export function TextField({
  id,
  label,
  required,
  error,
  hint,
  className = "",
  readOnly,
  ...rest
}: TextFieldProps) {
  const errId = `${id}-error`;
  return (
    <div className="w-full">
      <label htmlFor={id} className="block text-sm font-medium text-neutral-700 mb-1.5">
        {label}
        {required && <span className="text-error ml-0.5">*</span>}
      </label>
      <input
        id={id}
        required={required}
        readOnly={readOnly}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errId : undefined}
        className={`w-full px-3.5 py-2.5 text-sm rounded-xl border transition-colors bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
          error ? "border-error focus:border-error focus:ring-error/20" : "border-neutral-300"
        } ${readOnly ? "bg-neutral-100 text-neutral-600 cursor-not-allowed" : ""} ${className}`}
        {...rest}
      />
      {hint && !error && <p className="mt-1 text-xs text-neutral-500">{hint}</p>}
      <FieldError id={errId} message={error} />
    </div>
  );
}

export interface TextareaFieldProps
  extends BaseFieldProps,
    Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> {}

export function TextareaField({
  id,
  label,
  required,
  error,
  hint,
  className = "",
  readOnly,
  rows = 3,
  ...rest
}: TextareaFieldProps) {
  const errId = `${id}-error`;
  return (
    <div className="w-full">
      <label htmlFor={id} className="block text-sm font-medium text-neutral-700 mb-1.5">
        {label}
        {required && <span className="text-error ml-0.5">*</span>}
      </label>
      <textarea
        id={id}
        rows={rows}
        required={required}
        readOnly={readOnly}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errId : undefined}
        className={`w-full px-3.5 py-2.5 text-sm rounded-xl border transition-colors bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
          error ? "border-error focus:border-error focus:ring-error/20" : "border-neutral-300"
        } ${readOnly ? "bg-neutral-100 text-neutral-600 cursor-not-allowed" : ""} ${className}`}
        {...rest}
      />
      {hint && !error && <p className="mt-1 text-xs text-neutral-500">{hint}</p>}
      <FieldError id={errId} message={error} />
    </div>
  );
}

export interface SuggestFieldProps extends TextFieldProps {
  suggestions: string[];
}

export function SuggestField({ id, suggestions, ...rest }: SuggestFieldProps) {
  const listId = `${id}-datalist`;
  return (
    <>
      <TextField id={id} list={listId} {...rest} />
      <datalist id={listId}>
        {suggestions.map((item) => (
          <option key={item} value={item} />
        ))}
      </datalist>
    </>
  );
}
