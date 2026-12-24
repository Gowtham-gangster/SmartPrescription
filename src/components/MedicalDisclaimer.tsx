import { AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MedicalDisclaimerProps {
  compact?: boolean;
  highlightOcr?: boolean;
  className?: string;
}

export const MedicalDisclaimer = ({
  compact = false,
  highlightOcr = false,
  className,
}: MedicalDisclaimerProps) => {
  return (
    <div
      role="note"
      className={cn(
        'rounded-2xl border border-warning/30 bg-warning/10 text-foreground',
        compact ? 'px-4 py-2.5 text-xs' : 'p-4 text-sm',
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle
          size={compact ? 15 : 18}
          className="text-warning shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <p className="leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">Medical disclaimer: </span>
          {highlightOcr
            ? 'Please check all OCR results against your physical prescription before saving — automatic extraction can be inaccurate. '
            : ''}
          SmartPrescription is for informational and reminder purposes only and is{' '}
          <span className="font-medium text-foreground">not medical advice</span>. Always consult a
          qualified healthcare professional before changing any medication.
        </p>
      </div>
    </div>
  );
};
