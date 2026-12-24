import { cn } from '@/lib/utils';

interface NavigationBadgeProps {
  count: number;
  label?: string;
  variant?: 'default' | 'urgent';
  className?: string;
}

export const NavigationBadge = ({
  count,
  label,
  variant = 'default',
  className,
}: NavigationBadgeProps) => {
  if (count === 0) return null;

  const displayCount = count > 99 ? '99+' : count.toString();
  const text = label ? `${displayCount} ${label}` : displayCount;

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-medium tabular-nums border',
        variant === 'urgent'
          ? 'bg-destructive/15 text-destructive border-destructive/30'
          : 'bg-warning/15 text-warning border-warning/30',
        className
      )}
    >
      {text}
    </span>
  );
};
