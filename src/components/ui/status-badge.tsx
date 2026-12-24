import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Package,
  SkipForward,
  AlertTriangle,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type StatusKind =
  | 'taken'
  | 'pending'
  | 'due-soon'
  | 'missed'
  | 'skipped'
  | 'in-stock'
  | 'low-stock'
  | 'out-of-stock';

const STATUS_META: Record<
  StatusKind,
  { label: string; icon: typeof CheckCircle2; classes: string }
> = {
  taken: {
    label: 'Taken',
    icon: CheckCircle2,
    classes: 'bg-success/15 text-success border-success/30',
  },
  pending: {
    label: 'Upcoming',
    icon: Clock,
    classes: 'bg-muted text-muted-foreground border-border',
  },
  'due-soon': {
    label: 'Due soon',
    icon: Clock,
    classes: 'bg-primary/15 text-primary border-primary/30',
  },
  missed: {
    label: 'Missed',
    icon: AlertCircle,
    classes: 'bg-destructive/15 text-destructive border-destructive/30',
  },
  skipped: {
    label: 'Skipped',
    icon: SkipForward,
    classes: 'bg-muted text-muted-foreground border-border',
  },
  'in-stock': {
    label: 'In stock',
    icon: Package,
    classes: 'bg-success/15 text-success border-success/30',
  },
  'low-stock': {
    label: 'Low stock',
    icon: AlertTriangle,
    classes: 'bg-warning/15 text-warning border-warning/30',
  },
  'out-of-stock': {
    label: 'Out of stock',
    icon: AlertCircle,
    classes: 'bg-destructive/15 text-destructive border-destructive/30',
  },
};

interface StatusBadgeProps {
  status: StatusKind;
  label?: string;
  className?: string;
}

export const StatusBadge = ({ status, label, className }: StatusBadgeProps) => {
  const meta = STATUS_META[status];
  const Icon = meta.icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        meta.classes,
        className
      )}
    >
      <Icon size={13} aria-hidden="true" />
      <span>{label ?? meta.label}</span>
    </span>
  );
};
