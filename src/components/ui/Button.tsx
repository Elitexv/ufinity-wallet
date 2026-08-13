import { type ButtonHTMLAttributes } from "react";
import clsx from "clsx";

type Variant = "primary" | "secondary" | "ghost" | "danger";

export function Button({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={clsx(
        "inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed",
        variant === "primary" && "bg-accent text-accent-contrast hover:bg-accent-hover",
        variant === "secondary" && "bg-surface-2 text-ink hover:opacity-80",
        variant === "ghost" && "bg-transparent text-ink-muted hover:bg-surface-2",
        variant === "danger" && "bg-danger-bg text-danger hover:opacity-80 border border-danger-border",
        className
      )}
      {...props}
    />
  );
}
