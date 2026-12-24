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
        'rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-100',
        compact ? 'px-3 py-2 text-xs' : 'p-4 text-sm',
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle
          size={compact ? 14 : 18}
          className="text-amber-400 shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <p className="leading-relaxed">
          <span className="font-semibold text-amber-300">Medical Disclaimer: </span>
          {highlightOcr
            ? 'OCR results can be inaccurate — always check and verify every extracted medicine name, strength, frequency, and instruction against your physical prescription before saving. '
            : ''}
          SmartPrescription is for informational and reminder purposes only and is{' '}
          <span className="font-semibold">not medical advice</span>. Always consult a qualified
          healthcare professional before starting, stopping, or changing any medication.
        </p>
      </div>
    </div>
  );
};
