import { cn } from "@/lib/cn";
import { ButtonHTMLAttributes, forwardRef } from "react";

const variants = {
  default: "bg-nord-primary text-white hover:bg-nord-primary/85",
  secondary: "bg-nord-500 text-nord-100 hover:bg-nord-400",
  ghost: "hover:bg-nord-400 text-nord-200",
  danger: "bg-nord-red text-white hover:bg-red-600",
  outline: "border border-nord-400 text-nord-200 hover:bg-nord-500",
} as const;

const sizes = {
  sm: "h-8 px-3 text-xs",
  default: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-base",
  icon: "h-10 w-10",
} as const;

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-nord-accent/50 disabled:opacity-50 disabled:pointer-events-none cursor-pointer",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  )
);
Button.displayName = "Button";
