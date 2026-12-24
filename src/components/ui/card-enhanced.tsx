import * as React from "react";
import { cn } from "@/lib/utils";

export interface CardEnhancedProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'glass' | 'elevated' | 'bordered';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
  glow?: boolean;
}

export const CardEnhanced = React.forwardRef<HTMLDivElement, CardEnhancedProps>(
  (
    {
      variant = 'default',
      padding = 'md',
      hover = false,
      glow = false,
      className,
      children,
      ...props
    },
    ref
  ) => {
    void glow;
    const baseStyles = 'rounded-2xl bg-card text-card-foreground border border-border transition-colors duration-150';

    const variants = {
      default: 'bg-card border-border',
      glass: 'bg-card border-border',
      elevated: 'bg-card border-border shadow-soft',
      bordered: 'bg-card border-border',
    };

    const paddings = {
      none: '',
      sm: 'p-4',
      md: 'p-6',
      lg: 'p-8',
    };

    return (
      <div
        ref={ref}
        className={cn(
          baseStyles,
          variants[variant],
          paddings[padding],
          hover && 'hover:border-primary/50',
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

CardEnhanced.displayName = "CardEnhanced";
