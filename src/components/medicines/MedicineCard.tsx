import { Link, useNavigate } from 'react-router-dom';
import type { Medicine, Schedule } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PillTag } from '@/components/ui/PillTag';
import { StatusBadge } from '@/components/ui/status-badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/useStore';
import { Clock, Edit, MoreVertical, Trash2 } from 'lucide-react';
import { getNextDoseTime } from '@/services/api';
import { format, differenceInMinutes, isPast } from 'date-fns';
import { toast } from 'sonner';

interface MedicineCardProps {
  medicine: Medicine;
  schedule?: Schedule;
}

export const MedicineCard = ({ medicine, schedule }: MedicineCardProps) => {
  const navigate = useNavigate();
  const { deleteMedicine, deleteSchedule, elderlyMode } = useStore();

  const nextDose = schedule ? getNextDoseTime(schedule) : null;
  const stock = medicine.stockCount ?? 0;
  const threshold = medicine.refillThreshold ?? 10;
  const isOutOfStock = stock === 0;
  const isLowStock = stock > 0 && stock <= threshold;

  const isDueSoon =
    nextDose &&
    differenceInMinutes(nextDose, new Date()) < 30 &&
    differenceInMinutes(nextDose, new Date()) >= 0;
  const isOverdue = nextDose && isPast(nextDose);

  const dosesPerDay = schedule
    ? Math.max(0, schedule.timesOfDay.length * (schedule.dosageAmount || 1))
    : 0;
  const estimatedDays =
    stock > 0 && dosesPerDay > 0 ? Math.floor(stock / dosesPerDay) : null;

  // Transparent bar scale: explicitly measured against 2x refill alert threshold (minimum 10)
  const scaleMax = Math.max(threshold * 2, stock, 1);
  const stockPercent = Math.min(100, Math.round((stock / scaleMax) * 100));

  const handleDelete = async () => {
    if (!confirm(`Delete ${medicine.name}?`)) return;
    try {
      if (schedule) {
        await deleteSchedule(schedule.id);
      }
      await deleteMedicine(medicine.id);
      toast.success(`${medicine.name} deleted`);
    } catch {
      // Error toast shown by store
    }
  };

  return (
    <Card
      className={cn(
        'h-full flex flex-col border transition-colors duration-150 hover:border-primary/40',
        isOutOfStock
          ? 'border-destructive/40'
          : isLowStock
          ? 'border-warning/40'
          : 'border-border'
      )}
    >
      <CardContent className={cn('p-4 flex flex-col gap-3 flex-1', elderlyMode && 'p-5')}>
        {/* Top Row: Icon + Name + Menu */}
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/medicines/${medicine.id}/edit`}
            className="flex items-start gap-3 min-w-0 flex-1 group"
          >
            <PillTag
              color={medicine.colorTag}
              form={medicine.form}
              name={medicine.name}
              size="md"
            />
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-foreground leading-snug truncate group-hover:text-primary transition-colors">
                {medicine.name}
              </h3>
              {medicine.nickname && (
                <p className="text-xs text-muted-foreground truncate">{medicine.nickname}</p>
              )}
              <p className="text-xs text-muted-foreground capitalize mt-0.5 tabular-nums">
                {medicine.strength} · {medicine.form}
                {schedule ? ` · ${schedule.timesOfDay.length}x daily` : ''}
              </p>
            </div>
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 shrink-0 -mr-1.5 -mt-1"
                aria-label={`Actions for ${medicine.name}`}
              >
                <MoreVertical size={17} aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => navigate(`/medicines/${medicine.id}/edit`)}>
                <Edit size={15} className="mr-2" aria-hidden="true" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => void handleDelete()}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 size={15} className="mr-2" aria-hidden="true" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Next Dose */}
        {schedule && nextDose && (
          <div className="flex items-center justify-between gap-2 text-xs rounded-[10px] bg-muted/60 px-3 py-2">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Clock size={14} aria-hidden="true" />
              <span>{isOverdue ? 'Overdue' : isDueSoon ? 'Due soon' : 'Next dose'}</span>
            </span>
            <span className="font-semibold text-foreground tabular-nums">
              {format(nextDose, 'h:mm a')}
            </span>
          </div>
        )}

        {/* Stock Readout + Transparent Scale Bar */}
        <div className="mt-auto space-y-1.5 pt-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-foreground tabular-nums">
              {stock} left
              {estimatedDays !== null ? `, about ${estimatedDays} day${estimatedDays === 1 ? '' : 's'}` : ''}
            </span>
            <StatusBadge
              status={isOutOfStock ? 'out-of-stock' : isLowStock ? 'low-stock' : 'in-stock'}
            />
          </div>

          <div
            className="w-full h-2 rounded-full bg-muted overflow-hidden"
            role="progressbar"
            aria-valuenow={stock}
            aria-valuemin={0}
            aria-valuemax={scaleMax}
            aria-label={`${medicine.name} stock: ${stock} remaining, refill alert at ${threshold}`}
          >
            <div
              className={cn(
                'h-full rounded-full transition-all duration-200',
                isOutOfStock
                  ? 'bg-destructive'
                  : isLowStock
                  ? 'bg-warning'
                  : 'bg-success'
              )}
              style={{ width: `${stock > 0 ? Math.max(6, stockPercent) : 0}%` }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground tabular-nums">
            Refill alert at {threshold} · scale max {scaleMax}
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
