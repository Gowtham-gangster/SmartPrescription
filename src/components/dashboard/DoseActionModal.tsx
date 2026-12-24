import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { AlertTriangle, CheckCircle2, SkipForward } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/utils';

interface DoseActionModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (notes?: string) => void;
  medicineName: string;
  action: 'TAKEN' | 'SKIPPED';
  warningMessage?: string;
}

const quickNotes = [
  'Felt fine',
  'Slight nausea',
  'Headache',
  'Took with food',
  'Dizzy',
  'No side effects',
];

export const DoseActionModal = ({
  open,
  onClose,
  onConfirm,
  medicineName,
  action,
  warningMessage,
}: DoseActionModalProps) => {
  const [notes, setNotes] = useState('');
  const { elderlyMode } = useStore();

  const handleConfirm = () => {
    onConfirm(notes || undefined);
    setNotes('');
  };

  const handleQuickNote = (note: string) => {
    setNotes((prev) => (prev ? `${prev}, ${note}` : note));
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className={cn('sm:max-w-md rounded-2xl', elderlyMode && 'sm:max-w-lg')}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5">
            {action === 'TAKEN' ? (
              <>
                <div className="w-9 h-9 rounded-[10px] bg-success/15 text-success flex items-center justify-center">
                  <CheckCircle2 size={20} aria-hidden="true" />
                </div>
                <span>Mark as taken</span>
              </>
            ) : (
              <>
                <div className="w-9 h-9 rounded-[10px] bg-muted text-muted-foreground flex items-center justify-center">
                  <SkipForward size={20} aria-hidden="true" />
                </div>
                <span>Skip dose</span>
              </>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {warningMessage && (
            <div className="p-3 rounded-[10px] border border-warning/40 bg-warning/10 text-sm text-foreground flex items-start gap-2">
              <AlertTriangle size={16} className="text-warning shrink-0 mt-0.5" aria-hidden="true" />
              <span>{warningMessage}</span>
            </div>
          )}

          <p className="text-sm text-muted-foreground">
            {action === 'TAKEN'
              ? `Confirm that you took ${medicineName}.`
              : `Skip this scheduled dose of ${medicineName}?`}
          </p>

          <div className="space-y-2">
            <Label htmlFor="dose-notes">Notes (optional)</Label>
            <div className="flex flex-wrap gap-2">
              {quickNotes.map((note) => (
                <Button
                  key={note}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleQuickNote(note)}
                >
                  {note}
                </Button>
              ))}
            </div>
            <Textarea
              id="dose-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="How are you feeling? Any side effects?"
              rows={3}
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleConfirm}>
            {action === 'TAKEN' ? 'Confirm taken' : 'Skip dose'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
