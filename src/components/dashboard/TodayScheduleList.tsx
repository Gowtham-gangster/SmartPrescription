import { useEffect, useRef, useState } from 'react';
import { useStore } from '@/store/useStore';
import { getTodaysDoses } from '@/services/api';
import { PillTag } from '@/components/ui/PillTag';
import { Button } from '@/components/ui/button';
import { StatusBadge, type StatusKind } from '@/components/ui/status-badge';
import { cn } from '@/lib/utils';
import { Check, Moon, SkipForward, Sun, Sunrise, Sunset, Volume2 } from 'lucide-react';
import { useVoiceReminder } from '@/hooks/useVoiceReminder';
import { DoseActionModal } from './DoseActionModal';
import { format } from 'date-fns';

type SelectedDose = {
  medicineId: string;
  medicineName: string;
  scheduledTime: string;
  action: 'TAKEN' | 'SKIPPED';
};

interface TodayScheduleListProps {
  externalSelectedDose?: SelectedDose | null;
  onClearExternalDose?: () => void;
}

const periodMeta = {
  morning: { label: 'Morning', time: '5 AM – 12 PM', icon: Sunrise },
  afternoon: { label: 'Afternoon', time: '12 PM – 5 PM', icon: Sun },
  evening: { label: 'Evening', time: '5 PM – 9 PM', icon: Sunset },
  night: { label: 'Night', time: '9 PM – 5 AM', icon: Moon },
};

export const TodayScheduleList = ({
  externalSelectedDose,
  onClearExternalDose,
}: TodayScheduleListProps) => {
  const { medicines, schedules, doseLogs, logDose, elderlyMode, addNotification, user } =
    useStore();
  const { speakDoseReminder, speakConfirmation } = useVoiceReminder();
  const [selectedDose, setSelectedDose] = useState<SelectedDose | null>(null);
  const [warningMessage, setWarningMessage] = useState<string | undefined>(undefined);
  const [, setTick] = useState(0);
  const firedBrowserAlerts = useRef<Set<string>>(new Set());

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(timer);
  }, []);

  const activeDose = externalSelectedDose ?? selectedDose;
  const todaysDoses = getTodaysDoses(medicines, schedules, doseLogs);

  useEffect(() => {
    if (!user?.notificationsEnabled || !user.notificationSettings.doseReminders) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (window.Notification.permission !== 'granted') return;

    const now = new Date();
    const today = now.toISOString().split('T')[0];

    for (const dose of todaysDoses) {
      if (dose.status !== 'PENDING') continue;
      const key = `${today}:${dose.medicine.id}:${dose.time}`;
      if (firedBrowserAlerts.current.has(key)) continue;

      const [hours, minutes] = dose.time.split(':').map(Number);
      const doseTime = new Date(today);
      doseTime.setHours(hours, minutes, 0, 0);
      const diffMinutes = (doseTime.getTime() - now.getTime()) / (1000 * 60);

      if (diffMinutes <= 5 && diffMinutes >= -15) {
        firedBrowserAlerts.current.add(key);
        new window.Notification('Time for your medication', {
          body: `${dose.medicine.name} (${dose.medicine.strength}) scheduled at ${dose.time}`,
        });
      }
    }
  }, [todaysDoses, user?.notificationsEnabled, user?.notificationSettings.doseReminders]);

  const groupedDoses = {
    morning: todaysDoses.filter((d) => {
      const hour = parseInt(d.time.split(':')[0], 10);
      return hour >= 5 && hour < 12;
    }),
    afternoon: todaysDoses.filter((d) => {
      const hour = parseInt(d.time.split(':')[0], 10);
      return hour >= 12 && hour < 17;
    }),
    evening: todaysDoses.filter((d) => {
      const hour = parseInt(d.time.split(':')[0], 10);
      return hour >= 17 && hour < 21;
    }),
    night: todaysDoses.filter((d) => {
      const hour = parseInt(d.time.split(':')[0], 10);
      return hour >= 21 || hour < 5;
    }),
  };

  const openTake = (medicineId: string, medicineName: string, scheduledTime: string) => {
    const schedule = schedules.find((s) => s.medicineId === medicineId);
    let warning: string | undefined;
    const today = new Date().toISOString().split('T')[0];
    if (schedule) {
      if (schedule.maxDosePerIntake && schedule.dosageAmount > schedule.maxDosePerIntake) {
        warning = `This intake exceeds the max per intake (${schedule.maxDosePerIntake}). Proceed with caution.`;
      }
      const takenToday =
        doseLogs.filter(
          (l) =>
            l.medicineId === medicineId &&
            l.status === 'TAKEN' &&
            l.scheduledTime.startsWith(today)
        ).length * (schedule.dosageAmount || 1);
      if (schedule.maxDosePerDay && takenToday + (schedule.dosageAmount || 1) > schedule.maxDosePerDay) {
        warning = `This will exceed the max daily dose (${schedule.maxDosePerDay}). Confirm to proceed.`;
      }
    }
    setWarningMessage(warning);
    setSelectedDose({ medicineId, medicineName, scheduledTime, action: 'TAKEN' });
  };

  const closeModal = () => {
    setSelectedDose(null);
    setWarningMessage(undefined);
    onClearExternalDose?.();
  };

  const handleConfirmAction = async (notes?: string) => {
    if (!activeDose) return;

    const today = new Date().toISOString().split('T')[0];
    try {
      await logDose(
        activeDose.medicineId,
        `${today}T${activeDose.scheduledTime}:00`,
        activeDose.action,
        notes
      );
      if (activeDose.action === 'TAKEN') {
        const schedule = schedules.find((s) => s.medicineId === activeDose.medicineId);
        if (schedule) {
          const perIntake = schedule.maxDosePerIntake || Infinity;
          const perDay = schedule.maxDosePerDay || Infinity;
          const intakeExceeded = (schedule.dosageAmount || 1) > perIntake;
          const takenTodayCount =
            doseLogs.filter(
              (l) =>
                l.medicineId === activeDose.medicineId &&
                l.status === 'TAKEN' &&
                l.scheduledTime.startsWith(today)
            ).length * (schedule.dosageAmount || 1);
          const dailyExceeded = takenTodayCount + (schedule.dosageAmount || 1) > perDay;
          if (intakeExceeded || dailyExceeded) {
            await addNotification({
              id: crypto.randomUUID(),
              userId: user?.id || '',
              type: 'CAREGIVER_ALERT',
              message: `High dose recorded for ${activeDose.medicineName}. Please review.`,
              medicineId: activeDose.medicineId,
              createdAt: new Date().toISOString(),
              read: false,
            });
          }
        }
      }
      speakConfirmation(activeDose.action.toLowerCase(), activeDose.medicineName);
    } catch {
      // Store surfaces error toast
    } finally {
      closeModal();
    }
  };

  if (todaysDoses.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
        <p className="font-semibold text-foreground mb-1">No doses scheduled for today</p>
        <p className="text-sm text-muted-foreground">
          Add a medicine and schedule to see your daily timeline here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {(Object.entries(groupedDoses) as [keyof typeof periodMeta, typeof todaysDoses][]).map(
        ([period, doses]) => {
          if (doses.length === 0) return null;
          const meta = periodMeta[period];
          const PeriodIcon = meta.icon;

          return (
            <section key={period} aria-label={`${meta.label} doses`} className="space-y-2.5">
              <div className="flex items-center gap-2 text-sm">
                <PeriodIcon size={16} className="text-primary" aria-hidden="true" />
                <h3 className="font-semibold text-foreground">{meta.label}</h3>
                <span className="text-xs text-muted-foreground">{meta.time}</span>
              </div>

              <div className="space-y-2">
                {doses.map((dose, idx) => {
                  const now = new Date();
                  const [hours, minutes] = dose.time.split(':').map(Number);
                  const doseTime = new Date();
                  doseTime.setHours(hours, minutes, 0, 0);
                  const diffMinutes = (doseTime.getTime() - now.getTime()) / (1000 * 60);
                  const isDueSoon = dose.status === 'PENDING' && diffMinutes > 0 && diffMinutes <= 30;

                  const badgeStatus: StatusKind =
                    dose.status === 'TAKEN'
                      ? 'taken'
                      : dose.status === 'MISSED'
                      ? 'missed'
                      : dose.status === 'SKIPPED'
                      ? 'skipped'
                      : isDueSoon
                      ? 'due-soon'
                      : 'pending';

                  const formattedTime = format(new Date(`2000-01-01T${dose.time}`), 'h:mm a');

                  return (
                    <div
                      key={`${dose.medicine.id}-${dose.time}-${idx}`}
                      className={cn(
                        'rounded-2xl border bg-card px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3',
                        dose.status === 'MISSED'
                          ? 'border-destructive/40'
                          : isDueSoon
                          ? 'border-primary/40'
                          : 'border-border'
                      )}
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <span className="w-[74px] shrink-0 text-sm font-semibold tabular-nums text-foreground">
                          {formattedTime}
                        </span>
                        <PillTag
                          color={dose.medicine.colorTag}
                          form={dose.medicine.form}
                          name={dose.medicine.name}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-foreground truncate">
                              {dose.medicine.nickname || dose.medicine.name}
                            </p>
                            <StatusBadge status={badgeStatus} />
                          </div>
                          <p className="text-sm text-muted-foreground tabular-nums truncate">
                            {dose.medicine.strength} · {dose.schedule.dosageAmount}{' '}
                            {dose.medicine.form}
                            {dose.schedule.dosageAmount > 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 sm:shrink-0">
                        {dose.status === 'PENDING' && (
                          <>
                            <Button
                              variant="ghost"
                              size={elderlyMode ? 'default' : 'icon'}
                              aria-label={`Speak reminder for ${dose.medicine.name}`}
                              title="Speak reminder"
                              onClick={() =>
                                speakDoseReminder(
                                  dose.medicine.name,
                                  dose.medicine.strength,
                                  formattedTime
                                )
                              }
                            >
                              <Volume2 size={17} aria-hidden="true" />
                              {elderlyMode && <span>Speak</span>}
                            </Button>
                            <Button
                              size="sm"
                              onClick={() =>
                                openTake(dose.medicine.id, dose.medicine.name, dose.time)
                              }
                              className="gap-1.5"
                            >
                              <Check size={15} aria-hidden="true" />
                              <span>Take</span>
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setSelectedDose({
                                  medicineId: dose.medicine.id,
                                  medicineName: dose.medicine.name,
                                  scheduledTime: dose.time,
                                  action: 'SKIPPED',
                                })
                              }
                              className="gap-1.5"
                            >
                              <SkipForward size={15} aria-hidden="true" />
                              <span>Skip</span>
                            </Button>
                          </>
                        )}

                        {dose.status === 'MISSED' && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() =>
                              openTake(dose.medicine.id, dose.medicine.name, dose.time)
                            }
                            className="gap-1.5"
                          >
                            <Check size={15} aria-hidden="true" />
                            <span>Take now</span>
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        }
      )}

      <DoseActionModal
        open={Boolean(activeDose)}
        onClose={closeModal}
        onConfirm={(notes) => void handleConfirmAction(notes)}
        medicineName={activeDose?.medicineName || ''}
        action={activeDose?.action || 'TAKEN'}
        warningMessage={warningMessage}
      />
    </div>
  );
};
