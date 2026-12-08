import React, { ButtonHTMLAttributes, forwardRef } from "react";
import { Spinner } from "./spinner";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = "primary",
      size = "md",
      isLoading = false,
      leftIcon,
      rightIcon,
      disabled,
      className = "",
      ...props
    },
    ref
  ) => {
    const baseClasses =
      "inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#090B10] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer select-none";

    const variantClasses = {
      primary:
        "bg-[#D6A85F] hover:bg-[#C4954B] text-[#090B10] font-semibold shadow-sm shadow-[#D6A85F]/20 focus:ring-[#D6A85F]",
      secondary:
        "bg-[#222833] hover:bg-[#2A323F] text-[#E5E9EF] border border-[#343B46] hover:border-[#AEB7C2]/40 focus:ring-[#AEB7C2]",
      outline:
        "bg-transparent hover:bg-[#171B23] text-[#AEB7C2] hover:text-[#E5E9EF] border border-[#343B46] hover:border-[#D6A85F]/50 focus:ring-[#D6A85F]",
      ghost:
        "bg-transparent hover:bg-[#171B23] text-[#929BA8] hover:text-[#E5E9EF] focus:ring-[#343B46]",
      danger:
        "bg-[#EF4444] hover:bg-[#DC2626] text-white shadow-sm focus:ring-[#EF4444]",
    };

    const sizeClasses = {
      sm: "text-xs px-3 py-1.5 gap-1.5",
      md: "text-sm px-4 py-2 gap-2",
      lg: "text-base px-5 py-2.5 gap-2.5",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
        {...props}
      >
        {isLoading ? (
          <Spinner size={size === "lg" ? "md" : "sm"} className="text-current" />
        ) : (
          leftIcon
        )}
        <span>{children}</span>
        {!isLoading && rightIcon}
      </button>
    );
  }
);

Button.displayName = "Button";
