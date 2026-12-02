"use client";

import {
  useId,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { ApiClientError } from "@/lib/api";

interface BaseFormFieldProps {
  label: string;
  name: string;
  id?: string;
  error?: string | null;
  hint?: string;
  required?: boolean;
  labelRight?: ReactNode;
  className?: string;
  controlClassName?: string;
}

type InputFieldProps = BaseFormFieldProps & {
  as?: "input";
  passwordToggle?: boolean;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "id">;

type SelectFieldProps = BaseFormFieldProps & {
  as: "select";
  children: ReactNode;
} & Omit<SelectHTMLAttributes<HTMLSelectElement>, "name" | "id">;

type TextareaFieldProps = BaseFormFieldProps & {
  as: "textarea";
} & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "name" | "id">;

export type FormFieldProps =
  | InputFieldProps
  | SelectFieldProps
  | TextareaFieldProps;

const BASE_CONTROL_CLASSES =
  "w-full rounded-lg border bg-white px-3.5 py-2.5 text-left text-base leading-6 text-text placeholder:text-slate/60 transition-colors focus:outline-none focus:ring-2";

function getControlStateClasses(hasError: boolean): string {
  return hasError
    ? "border-red-500 focus:border-red-600 focus:ring-red-200"
    : "border-azure/30 hover:border-azure/60 focus:border-azure focus:ring-sky/35";
}

export function FormField(props: FormFieldProps) {
  const generatedId = useId();
  const fieldId = props.id ?? `${props.name}-${generatedId}`;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  const hasError = Boolean(props.error);
  const [showPassword, setShowPassword] = useState(false);

  const describedBy =
    [props.hint ? hintId : null, hasError ? errorId : null]
      .filter(Boolean)
      .join(" ") || undefined;

  const stateClasses = getControlStateClasses(hasError);
  const controlClasses = `${BASE_CONTROL_CLASSES} ${stateClasses} ${props.controlClassName ?? ""}`;

  const renderControl = () => {
    if (props.as === "select") {
      const {
        as: _as,
        label: _label,
        id: _id,
        error: _error,
        hint: _hint,
        labelRight: _labelRight,
        className: _className,
        controlClassName: _controlClassName,
        children,
        ...selectProps
      } = props;

      return (
        <div className="relative">
          <select
            id={fieldId}
            data-custom-select=""
            aria-invalid={hasError}
            aria-describedby={describedBy}
            className={`${controlClasses} h-[46px] appearance-none pr-10`}
            {...selectProps}
          >
            {children}
          </select>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-slate"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              className="size-4 stroke-current"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5.5 7.5 10 12l4.5-4.5" />
            </svg>
          </span>
        </div>
      );
    }

    if (props.as === "textarea") {
      const {
        as: _as,
        label: _label,
        id: _id,
        error: _error,
        hint: _hint,
        labelRight: _labelRight,
        className: _className,
        controlClassName: _controlClassName,
        ...textareaProps
      } = props;

      return (
        <textarea
          id={fieldId}
          aria-invalid={hasError}
          aria-describedby={describedBy}
          className={`block ${controlClasses} min-h-[104px] resize-y`}
          {...textareaProps}
        />
      );
    }

    const {
      as: _as,
      label: _label,
      id: _id,
      error: _error,
      hint: _hint,
      labelRight: _labelRight,
      className: _className,
      controlClassName: _controlClassName,
      passwordToggle,
      type,
      ...inputProps
    } = props;

    const isPassword = type === "password" && passwordToggle;
    const effectiveType = isPassword
      ? showPassword
        ? "text"
        : "password"
      : type;

    if (isPassword) {
      return (
        <div className="relative">
          <input
            id={fieldId}
            type={effectiveType}
            aria-invalid={hasError}
            aria-describedby={describedBy}
            className={`${controlClasses} pr-16`}
            {...inputProps}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute inset-y-1.5 right-1.5 rounded-md px-2.5 text-xs font-semibold text-azure transition-colors hover:bg-pale hover:text-text"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      );
    }

    return (
      <input
        id={fieldId}
        type={effectiveType}
        aria-invalid={hasError}
        aria-describedby={describedBy}
        className={controlClasses}
        {...inputProps}
      />
    );
  };

  return (
    <div className={props.className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label
          htmlFor={fieldId}
          className="block text-sm font-semibold text-text"
        >
          {props.label}
          {props.required ? (
            <span aria-hidden="true" className="ml-0.5 text-red-600">
              *
            </span>
          ) : null}
        </label>
        {props.labelRight ? (
          <div className="text-xs font-medium">{props.labelRight}</div>
        ) : null}
      </div>

      {renderControl()}

      {props.hint && !hasError ? (
        <p id={hintId} className="mt-1 text-xs text-slate">
          {props.hint}
        </p>
      ) : null}

      {hasError ? (
        <p
          id={errorId}
          role="alert"
          className="mt-1 text-xs font-medium text-red-600"
        >
          {props.error}
        </p>
      ) : null}
    </div>
  );
}

export interface FormAlertProps {
  variant: "error" | "success" | "info";
  title?: string;
  message: string;
  children?: ReactNode;
}

const ALERT_STYLES: Record<FormAlertProps["variant"], string> = {
  error: "border-red-300 bg-red-50 text-red-800",
  success: "border-emerald-300 bg-emerald-50 text-emerald-900",
  info: "border-azure/30 bg-pale text-text",
};

export function FormAlert({
  variant,
  title,
  message,
  children,
}: FormAlertProps) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`rounded-lg border px-4 py-3 text-sm ${ALERT_STYLES[variant]}`}
    >
      {title ? <p className="font-semibold">{title}</p> : null}
      <p className={title ? "mt-0.5" : undefined}>{message}</p>
      {children ? <div className="mt-2.5">{children}</div> : null}
    </div>
  );
}

export interface AuthSubmitButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  loadingLabel?: string;
}

export function AuthSubmitButton({
  loading = false,
  loadingLabel = "Please wait...",
  disabled,
  className = "",
  children,
  ...props
}: AuthSubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={disabled || loading}
      className={`inline-flex min-h-[48px] w-full items-center justify-center rounded-lg bg-azure px-5 py-2.5 text-base font-bold text-white shadow-sm transition-colors hover:bg-ocean disabled:cursor-not-allowed disabled:opacity-65 ${className}`}
      {...props}
    >
      {loading ? loadingLabel : children}
    </button>
  );
}

export function extractFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiClientError) || !Array.isArray(error.details)) {
    return {};
  }

  const mapped: Record<string, string> = {};
  for (const detail of error.details) {
    if (detail.field && !(detail.field in mapped)) {
      mapped[detail.field] =
        detail.message || detail.issue || "Please check this field.";
    }
  }
  return mapped;
}

export function extractErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiClientError) {
    return error.message || fallback;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
