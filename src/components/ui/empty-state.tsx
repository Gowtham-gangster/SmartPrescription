import * as React from "react";
import { ButtonEnhanced } from "./button-enhanced";

export interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
  };
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className,
}) => (
  <div
    className={`flex flex-col items-center justify-center py-12 px-4 text-center rounded-2xl border border-dashed border-border bg-card ${className || ''}`}
    role="status"
    aria-live="polite"
  >
    <div
      className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4 text-primary"
      aria-hidden="true"
    >
      {icon}
    </div>
    <h3 className="text-lg font-semibold text-foreground mb-1.5">{title}</h3>
    <p className="text-muted-foreground mb-6 max-w-md text-sm leading-relaxed">{description}</p>
    {action && (
      <ButtonEnhanced
        onClick={action.onClick}
        leftIcon={action.icon}
        aria-label={action.label}
      >
        {action.label}
      </ButtonEnhanced>
    )}
  </div>
);

EmptyState.displayName = "EmptyState";
