import { cn } from '@/lib/utils';
import type { MedicineForm, PillColor } from '@/types';
import { Pill, Droplet, Syringe, CircleDot, Wind } from 'lucide-react';

interface PillTagProps {
  color?: PillColor;
  form: MedicineForm;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const colorClasses: Record<PillColor, string> = {
  red: 'bg-pill-red/15 text-pill-red border-pill-red/30',
  blue: 'bg-pill-blue/15 text-pill-blue border-pill-blue/30',
  green: 'bg-pill-green/15 text-pill-green border-pill-green/30',
  yellow: 'bg-pill-yellow/15 text-pill-yellow border-pill-yellow/30',
  purple: 'bg-pill-purple/15 text-pill-purple border-pill-purple/30',
  orange: 'bg-pill-orange/15 text-pill-orange border-pill-orange/30',
  pink: 'bg-pill-pink/15 text-pill-pink border-pill-pink/30',
  teal: 'bg-pill-teal/15 text-pill-teal border-pill-teal/30',
};

const sizeClasses = {
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
};

const iconSizes = {
  sm: 15,
  md: 18,
  lg: 22,
};

const FormIcon = ({ form, size }: { form: MedicineForm; size: number }) => {
  switch (form) {
    case 'tablet':
      return <Pill size={size} aria-hidden="true" />;
    case 'capsule':
      return <CircleDot size={size} aria-hidden="true" />;
    case 'liquid':
      return <Droplet size={size} aria-hidden="true" />;
    case 'injection':
      return <Syringe size={size} aria-hidden="true" />;
    case 'inhaler':
      return <Wind size={size} aria-hidden="true" />;
    default:
      return <Pill size={size} aria-hidden="true" />;
  }
};

export const PillTag = ({ color = 'teal', form, name, size = 'md', className }: PillTagProps) => {
  return (
    <div
      className={cn(
        'rounded-[10px] border flex items-center justify-center shrink-0',
        colorClasses[color],
        sizeClasses[size],
        className
      )}
      title={`${name} (${form})`}
      aria-hidden="true"
    >
      <FormIcon form={form} size={iconSizes[size]} />
    </div>
  );
};
