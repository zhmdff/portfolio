"use client";

import React, { useEffect, useId } from "react";

export interface AdminModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: "md" | "lg" | "xl";
  children: React.ReactNode;
}

const MAX_WIDTH_CLASS: Record<"md" | "lg" | "xl", string> = {
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-3xl",
};

export function AdminModal({
  open,
  onClose,
  title,
  description,
  headerActions,
  footer,
  maxWidth = "lg",
  children,
}: AdminModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-foreground/40 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full ${MAX_WIDTH_CLASS[maxWidth]} max-h-[90vh] flex flex-col border border-border bg-background`}
      >
        <div className="px-6 py-4 border-b border-border flex flex-wrap items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-xs uppercase tracking-[0.18em] font-medium text-foreground"
            >
              {title}
            </h2>
            {description && (
              <p className="text-xs text-muted mt-1 leading-relaxed">
                {description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="w-8 h-8 inline-flex items-center justify-center border border-transparent text-muted hover:text-foreground hover:border-border transition-colors cursor-pointer text-lg leading-none"
            >
              ×
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-5">{children}</div>

        {footer && (
          <div className="px-6 py-4 border-t border-border flex flex-wrap items-center justify-between gap-4 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminModal;
