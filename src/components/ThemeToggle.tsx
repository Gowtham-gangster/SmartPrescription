import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemeMode } from '@/components/ThemeProvider';
import { cn } from '@/lib/utils';

const OPTIONS: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

interface ThemeToggleProps {
  compact?: boolean;
  className?: string;
}

export const ThemeToggle = ({ compact = false, className }: ThemeToggleProps) => {
  const { theme, setTheme } = useTheme();

  if (compact) {
    const cycleNext = () => {
      const order: ThemeMode[] = ['light', 'dark', 'system'];
      const next = order[(order.indexOf(theme) + 1) % order.length];
      setTheme(next);
    };
    const CurrentIcon = OPTIONS.find((o) => o.value === theme)?.icon ?? Monitor;
    const currentLabel = OPTIONS.find((o) => o.value === theme)?.label ?? 'System';

    return (
      <button
        type="button"
        onClick={cycleNext}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 h-10 px-2.5 rounded-[10px] border border-border bg-card text-foreground hover:bg-muted transition-colors duration-150 text-sm font-medium',
          className
        )}
        aria-label={`Theme: ${currentLabel}. Click to switch.`}
        title={`Theme: ${currentLabel}`}
      >
        <CurrentIcon size={17} aria-hidden="true" />
        <span className="sr-only sm:not-sr-only sm:text-xs">{currentLabel}</span>
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Theme preference"
      className={cn(
        'grid grid-cols-3 gap-1 rounded-[10px] bg-muted p-1 border border-border',
        className
      )}
    >
      {OPTIONS.map((option) => {
        const Icon = option.icon;
        const active = theme === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => setTheme(option.value)}
            aria-pressed={active}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-[8px] px-2 py-1.5 text-xs font-medium transition-colors duration-150',
              active
                ? 'bg-card text-foreground shadow-soft'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Icon size={14} aria-hidden="true" />
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
};
