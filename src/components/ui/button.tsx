import { forwardRef } from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "gradient" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-navy-900 text-white shadow-sm hover:bg-navy-800 hover:shadow-md focus-visible:ring-navy-800",
  secondary: "bg-gold-400 text-navy-900 shadow-sm hover:bg-gold-300 hover:shadow-md focus-visible:ring-gold-400",
  ghost: "bg-transparent text-navy-700 hover:bg-navy-50 hover:text-navy-900 focus-visible:ring-navy-800",
  gradient:
    "bg-gradient-to-r from-navy-900 via-indigo-800 to-purple-800 text-white shadow-md hover:shadow-glow focus-visible:ring-indigo-600",
  danger: "bg-red-600 text-white shadow-sm hover:bg-red-500 hover:shadow-md focus-visible:ring-red-500",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2.5 text-sm",
  lg: "px-6 py-3 text-base",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none",
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";
