"use client";

import React from "react";

/* -------------------------------------------------------------------------- */
/* FormSection                                                                */
/* -------------------------------------------------------------------------- */

interface FormSectionProps {
  title: string;
  description?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function FormSection({
  title,
  description,
  headerRight,
  children,
  className = "",
}: FormSectionProps) {
  return (
    <section className={`border border-border bg-background ${className}`}>
      <div className="px-5 py-4 sm:px-6 border-b border-border flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xs uppercase tracking-[0.18em] font-medium text-foreground">
            {title}
          </h2>
          {description && (
            <p className="text-xs text-muted mt-1 leading-relaxed">{description}</p>
          )}
        </div>
        {headerRight && <div className="shrink-0">{headerRight}</div>}
      </div>
      <div className="p-5 sm:p-6 space-y-5">{children}</div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* FormField                                                                  */
/* -------------------------------------------------------------------------- */

interface FormFieldProps {
  id?: string;
  label: string;
  required?: boolean;
  meta?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
}

export function FormField({
  id,
  label,
  required,
  meta,
  hint,
  error,
  children,
}: FormFieldProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        {id ? (
          <label
            htmlFor={id}
            className="text-xs font-medium tracking-wide text-foreground"
          >
            {label}
            {required && <span className="text-error ml-0.5">*</span>}
          </label>
        ) : (
          <span className="text-xs font-medium tracking-wide text-foreground">
            {label}
            {required && <span className="text-error ml-0.5">*</span>}
          </span>
        )}
        {meta && <span className="text-[11px] font-mono text-muted shrink-0">{meta}</span>}
      </div>
      {children}
      {error ? (
        <p role="alert" className="text-xs text-error leading-snug">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted leading-snug">{hint}</p>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* TextInput                                                                  */
/* -------------------------------------------------------------------------- */

interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  prefix?: string;
  invalid?: boolean;
}

export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(
  function TextInput({ prefix, invalid, className = "", ...props }, ref) {
    const borderCls = invalid
      ? "border-error focus:border-error"
      : "border-border focus:border-foreground";

    if (prefix) {
      return (
        <div
          className={`flex items-stretch border transition-colors bg-transparent ${borderCls} focus-within:border-foreground ${
            invalid ? "focus-within:border-error" : ""
          }`}
        >
          <span className="inline-flex items-center px-3 text-xs font-mono text-muted border-r border-border bg-foreground/[0.03] select-none shrink-0">
            {prefix}
          </span>
          <input
            ref={ref}
            aria-invalid={invalid || undefined}
            className={`w-full min-w-0 px-3 py-2 text-sm bg-transparent text-foreground placeholder:text-muted/60 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
            {...props}
          />
        </div>
      );
    }

    return (
      <input
        ref={ref}
        aria-invalid={invalid || undefined}
        className={`w-full border px-3 py-2 text-sm bg-transparent text-foreground placeholder:text-muted/60 transition-colors focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed ${borderCls} ${className}`}
        {...props}
      />
    );
  }
);

/* -------------------------------------------------------------------------- */
/* TextArea                                                                   */
/* -------------------------------------------------------------------------- */

interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const TextArea = React.forwardRef<HTMLTextAreaElement, TextAreaProps>(
  function TextArea({ invalid, className = "", ...props }, ref) {
    const borderCls = invalid
      ? "border-error focus:border-error"
      : "border-border focus:border-foreground";

    return (
      <textarea
        ref={ref}
        aria-invalid={invalid || undefined}
        className={`w-full border px-3 py-2 text-sm bg-transparent text-foreground placeholder:text-muted/60 leading-relaxed transition-colors focus:outline-none resize-y disabled:opacity-50 disabled:cursor-not-allowed ${borderCls} ${className}`}
        {...props}
      />
    );
  }
);

/* -------------------------------------------------------------------------- */
/* ToggleSwitch                                                               */
/* -------------------------------------------------------------------------- */

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  title: string;
  description?: string;
  disabled?: boolean;
}

export function ToggleSwitch({
  checked,
  onChange,
  title,
  description,
  disabled,
}: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="w-full flex items-start justify-between gap-4 text-left group cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <div className="min-w-0 space-y-0.5">
        <span className="block text-sm font-medium text-foreground leading-tight">
          {title}
        </span>
        {description && (
          <span className="block text-xs text-muted leading-snug">
            {description}
          </span>
        )}
      </div>
      <span
        aria-hidden="true"
        className={`relative shrink-0 mt-0.5 inline-flex h-5 w-9 items-center border transition-colors ${
          checked
            ? "bg-foreground border-foreground"
            : "bg-transparent border-foreground/30 group-hover:border-foreground/60"
        }`}
      >
        <span
          className={`inline-block h-3 w-3 transition-transform duration-150 ${
            checked
              ? "translate-x-5 bg-background"
              : "translate-x-1 bg-foreground/60"
          }`}
        />
      </span>
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* AlertBanner                                                                */
/* -------------------------------------------------------------------------- */

interface AlertBannerProps {
  variant?: "error" | "warning" | "info";
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function AlertBanner({
  variant = "info",
  title,
  children,
  className = "",
}: AlertBannerProps) {
  const styles = {
    error: "border-error/50 bg-error/[0.06] text-error",
    warning: "border-warning/50 bg-warning/[0.06] text-warning",
    info: "border-border bg-foreground/[0.03] text-foreground",
  }[variant];

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`border px-4 py-3 text-xs leading-relaxed ${styles} ${className}`}
    >
      {title && <p className="font-medium uppercase tracking-wider mb-1">{title}</p>}
      <div className={variant === "info" ? "text-foreground/85" : undefined}>{children}</div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* AdminButton                                                                */
/* -------------------------------------------------------------------------- */

type AdminButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type AdminButtonSize = "sm" | "md";

interface AdminButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: AdminButtonVariant;
  size?: AdminButtonSize;
}

export function AdminButton({
  variant = "secondary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: AdminButtonProps) {
  const sizeCls =
    size === "sm"
      ? "px-3 py-1.5 text-[11px] tracking-[0.14em]"
      : "px-4 py-2.5 text-xs tracking-[0.16em]";

  const variantCls: Record<AdminButtonVariant, string> = {
    primary:
      "border border-foreground bg-foreground text-background hover:bg-foreground/90",
    secondary:
      "border border-border bg-transparent text-foreground hover:border-foreground hover:bg-foreground hover:text-background",
    ghost:
      "border border-transparent bg-transparent text-muted hover:text-foreground hover:bg-foreground/[0.05]",
    danger:
      "border border-error/40 bg-transparent text-error hover:border-error hover:bg-error hover:text-background",
  };

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 uppercase font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${sizeCls} ${variantCls[variant]} ${className}`}
      {...props}
    />
  );
}
