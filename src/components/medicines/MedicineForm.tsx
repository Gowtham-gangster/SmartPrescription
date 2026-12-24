import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type {
  Medicine,
  Schedule,
  PillColor,
  MedicineForm as MedicineFormType,
  FrequencyType,
} from '@/types';
import { useStore } from '@/store/useStore';
import { generateId } from '@/services/api';
import { Button } from '@/components/ui/button';
import { ButtonEnhanced } from '@/components/ui/button-enhanced';
import { InputEnhanced } from '@/components/ui/input-enhanced';
import { CardEnhanced } from '@/components/ui/card-enhanced';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PillTag } from '@/components/ui/PillTag';
import { cn } from '@/lib/utils';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

interface MedicineFormProps {
  existingMedicine?: Medicine;
  existingSchedule?: Schedule;
}

type FormStep = 'medicine' | 'schedule' | 'stock' | 'review';

const STEPS: { id: FormStep; label: string }[] = [
  { id: 'medicine', label: 'Medicine' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'stock', label: 'Stock' },
  { id: 'review', label: 'Review' },
];

const pillColors: PillColor[] = [
  'teal',
  'blue',
  'green',
  'yellow',
  'purple',
  'orange',
  'pink',
  'red',
];
const medicineFormTypes: { value: MedicineFormType; label: string }[] = [
  { value: 'tablet', label: 'Tablet' },
  { value: 'capsule', label: 'Capsule' },
  { value: 'liquid', label: 'Liquid' },
  { value: 'injection', label: 'Injection' },
  { value: 'inhaler', label: 'Inhaler' },
  { value: 'other', label: 'Other' },
];

const frequencyTypes: { value: FrequencyType; label: string }[] = [
  { value: 'DAILY', label: 'Every day' },
  { value: 'WEEKDAYS', label: 'Weekdays only (Mon–Fri)' },
  { value: 'CUSTOM_DAYS', label: 'Specific days of the week' },
  { value: 'EVERY_X_DAYS', label: 'Every X days' },
];

const daysOfWeek = [
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
];

export const MedicineForm = ({ existingMedicine, existingSchedule }: MedicineFormProps) => {
  const navigate = useNavigate();
  const {
    user,
    addMedicine,
    updateMedicine,
    addSchedule,
    updateSchedule,
    deleteMedicine,
    deleteSchedule,
  } = useStore();

  const [stepIndex, setStepIndex] = useState(0);
  const currentStep = STEPS[stepIndex].id;

  // Medicine state
  const [name, setName] = useState(existingMedicine?.name || '');
  const [nickname, setNickname] = useState(existingMedicine?.nickname || '');
  const [strength, setStrength] = useState(existingMedicine?.strength || '');
  const [form, setForm] = useState<MedicineFormType>(existingMedicine?.form || 'tablet');
  const [colorTag, setColorTag] = useState<PillColor>(existingMedicine?.colorTag || 'teal');
  const [stockCount, setStockCount] = useState(existingMedicine?.stockCount?.toString() || '30');
  const [refillThreshold, setRefillThreshold] = useState(
    existingMedicine?.refillThreshold?.toString() || '7'
  );
  const [instructions, setInstructions] = useState(existingMedicine?.instructions || '');

  // Schedule state
  const [frequencyType, setFrequencyType] = useState<FrequencyType>(
    existingSchedule?.frequencyType || 'DAILY'
  );
  const [timesOfDay, setTimesOfDay] = useState<string[]>(existingSchedule?.timesOfDay || ['08:00']);
  const [selectedDays, setSelectedDays] = useState<number[]>(
    existingSchedule?.daysOfWeek || [1, 2, 3, 4, 5]
  );
  const [intervalDays, setIntervalDays] = useState(
    existingSchedule?.intervalDays?.toString() || '2'
  );
  const [dosageAmount, setDosageAmount] = useState(
    existingSchedule?.dosageAmount?.toString() || '1'
  );
  const [startDate, setStartDate] = useState(
    existingSchedule?.startDate?.split('T')[0] || new Date().toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(existingSchedule?.endDate?.split('T')[0] || '');
  const [maxDosePerIntake, setMaxDosePerIntake] = useState(
    existingSchedule?.maxDosePerIntake?.toString() || ''
  );
  const [maxDosePerDay, setMaxDosePerDay] = useState(
    existingSchedule?.maxDosePerDay?.toString() || ''
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const parsedStock = parseInt(stockCount, 10) || 0;
  const parsedThreshold = parseInt(refillThreshold, 10) || 7;
  const parsedDosage = parseInt(dosageAmount, 10) || 1;
  const dailyUnits = timesOfDay.length * parsedDosage;
  const estimatedDaysLeft = dailyUnits > 0 ? Math.floor(parsedStock / dailyUnits) : null;

  const validateStep = (step: FormStep): boolean => {
    const errors: Record<string, string> = {};
    if (step === 'medicine') {
      if (!name.trim()) errors.name = 'Medicine name is required';
      if (!strength.trim()) errors.strength = 'Strength/dosage is required';
    }
    if (step === 'schedule') {
      if (timesOfDay.length === 0) errors.timesOfDay = 'Add at least one dose time';
      if (frequencyType === 'CUSTOM_DAYS' && selectedDays.length === 0) {
        errors.selectedDays = 'Select at least one day';
      }
    }
    if (step === 'stock') {
      if (parsedStock < 0) errors.stockCount = 'Stock cannot be negative';
      if (parsedThreshold < 0) errors.refillThreshold = 'Threshold cannot be negative';
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const goNext = () => {
    if (validateStep(currentStep)) {
      setStepIndex((i) => Math.min(STEPS.length - 1, i + 1));
    }
  };

  const goPrev = () => setStepIndex((i) => Math.max(0, i - 1));

  const toggleDay = (day: number) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const errors: Record<string, string> = {};
    if (!name.trim()) errors.name = 'Medicine name is required';
    if (!strength.trim()) errors.strength = 'Strength/dosage is required';
    if (timesOfDay.length === 0) errors.timesOfDay = 'Please add at least one dose time';

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      setStepIndex(errors.name || errors.strength ? 0 : 1);
      toast.error('Please fix the validation errors');
      return;
    }

    setValidationErrors({});
    setIsSubmitting(true);

    try {
      const medicineId = existingMedicine?.id || generateId();
      const scheduleId = existingSchedule?.id || generateId();

      const medicine: Medicine = {
        id: medicineId,
        userId: user?.id || '',
        name: name.trim(),
        nickname: nickname.trim() || undefined,
        strength: strength.trim(),
        form,
        colorTag,
        stockCount: parsedStock,
        refillThreshold: parsedThreshold,
        instructions: instructions.trim() || undefined,
        createdAt: existingMedicine?.createdAt || new Date().toISOString(),
      };

      const schedule: Schedule = {
        id: scheduleId,
        medicineId,
        frequencyType,
        timesOfDay: [...timesOfDay].sort(),
        daysOfWeek: frequencyType === 'CUSTOM_DAYS' ? selectedDays : undefined,
        intervalDays: frequencyType === 'EVERY_X_DAYS' ? parseInt(intervalDays, 10) : undefined,
        startDate: new Date(startDate).toISOString(),
        endDate: endDate ? new Date(endDate).toISOString() : undefined,
        dosageAmount: parsedDosage,
        dosageUnit: form === 'liquid' ? 'ml' : form,
        maxDosePerIntake: maxDosePerIntake ? parseInt(maxDosePerIntake, 10) : undefined,
        maxDosePerDay: maxDosePerDay ? parseInt(maxDosePerDay, 10) : undefined,
      };

      const perIntake = schedule.maxDosePerIntake ?? Infinity;
      const perDay = schedule.maxDosePerDay ?? Infinity;
      const dailyPlanned = schedule.timesOfDay.length * (schedule.dosageAmount || 1);
      if ((schedule.dosageAmount || 1) > perIntake || dailyPlanned > perDay) {
        const proceed = window.confirm('Dosage exceeds configured limits. Do you want to proceed?');
        if (!proceed) {
          setIsSubmitting(false);
          return;
        }
      }

      if (existingMedicine) {
        await updateMedicine(medicineId, medicine);
        if (existingSchedule) {
          await updateSchedule(scheduleId, schedule);
        } else {
          await addSchedule(schedule);
        }
        toast.success('Medicine updated successfully');
      } else {
        const saved = await addMedicine(medicine);
        await addSchedule({ ...schedule, medicineId: saved.id });
        toast.success('Medicine added successfully');
      }

      navigate('/medicines');
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!existingMedicine || !confirm(`Delete ${existingMedicine.name}?`)) return;
    try {
      if (existingSchedule) {
        await deleteSchedule(existingSchedule.id);
      }
      await deleteMedicine(existingMedicine.id);
      toast.success('Medicine deleted');
      navigate('/medicines');
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <Button type="button" variant="ghost" onClick={() => navigate('/medicines')} className="gap-2">
          <ArrowLeft size={18} aria-hidden="true" />
          Back to medicines
        </Button>
        {existingMedicine && (
          <Button type="button" variant="destructive" onClick={() => void handleDelete()} className="gap-2">
            <Trash2 size={16} aria-hidden="true" />
            Delete
          </Button>
        )}
      </div>

      {/* 4-Step Progress Bar */}
      <nav aria-label="Form steps" className="grid grid-cols-4 gap-2">
        {STEPS.map((step, idx) => {
          const isActive = idx === stepIndex;
          const isDone = idx < stepIndex;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => {
                if (idx < stepIndex || validateStep(currentStep)) setStepIndex(idx);
              }}
              aria-current={isActive ? 'step' : undefined}
              className={cn(
                'flex items-center justify-center gap-2 rounded-[10px] border px-2 py-2.5 text-xs sm:text-sm font-medium transition-colors duration-150',
                isActive
                  ? 'border-primary bg-accent text-accent-foreground'
                  : isDone
                  ? 'border-success/40 bg-success/10 text-success'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground'
              )}
            >
              <span className="tabular-nums font-semibold">
                {isDone ? <Check size={14} aria-hidden="true" /> : idx + 1}
              </span>
              <span className="truncate">{step.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Step 1: Medicine */}
      {currentStep === 'medicine' && (
        <CardEnhanced variant="default" padding="md" className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputEnhanced
              id="name"
              label="Medicine name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Metformin, Aspirin"
              required
              error={validationErrors.name}
            />
            <InputEnhanced
              id="nickname"
              label="Nickname (optional)"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="e.g., Morning blood sugar pill"
              helperText="A friendly label to help recognize it"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputEnhanced
              id="strength"
              label="Strength"
              value={strength}
              onChange={(e) => setStrength(e.target.value)}
              placeholder="e.g., 500mg, 10ml"
              required
              error={validationErrors.strength}
            />
            <div className="space-y-1.5">
              <Label htmlFor="form-select">Form</Label>
              <Select value={form} onValueChange={(v) => setForm(v as MedicineFormType)}>
                <SelectTrigger id="form-select" className="h-11 rounded-[10px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {medicineFormTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Color tag</Label>
            <div className="flex flex-wrap gap-2">
              {pillColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setColorTag(color)}
                  aria-label={`Select ${color} color tag`}
                  aria-pressed={colorTag === color}
                  className={cn(
                    'p-1 rounded-[12px] border-2 transition-colors duration-150',
                    colorTag === color ? 'border-primary' : 'border-transparent hover:border-border'
                  )}
                >
                  <PillTag color={color} form={form} name={name || 'Medicine'} size="md" />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="instructions">Instructions (optional)</Label>
            <Textarea
              id="instructions"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g., Take with food, avoid alcohol"
              rows={3}
            />
          </div>
        </CardEnhanced>
      )}

      {/* Step 2: Schedule */}
      {currentStep === 'schedule' && (
        <CardEnhanced variant="default" padding="md" className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="frequency-select">Frequency</Label>
              <Select value={frequencyType} onValueChange={(v) => setFrequencyType(v as FrequencyType)}>
                <SelectTrigger id="frequency-select" className="h-11 rounded-[10px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {frequencyTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <InputEnhanced
              id="dosageAmount"
              label="Amount per dose"
              type="number"
              min="1"
              value={dosageAmount}
              onChange={(e) => setDosageAmount(e.target.value)}
            />
          </div>

          {frequencyType === 'CUSTOM_DAYS' && (
            <div className="space-y-2">
              <Label>Select days</Label>
              <div className="flex flex-wrap gap-2">
                {daysOfWeek.map((day) => (
                  <Button
                    key={day.value}
                    type="button"
                    size="sm"
                    variant={selectedDays.includes(day.value) ? 'default' : 'outline'}
                    onClick={() => toggleDay(day.value)}
                  >
                    {day.label}
                  </Button>
                ))}
              </div>
              {validationErrors.selectedDays && (
                <p className="text-sm text-destructive flex items-center gap-1">
                  <AlertCircle size={14} /> {validationErrors.selectedDays}
                </p>
              )}
            </div>
          )}

          {frequencyType === 'EVERY_X_DAYS' && (
            <InputEnhanced
              id="intervalDays"
              label="Repeat every X days"
              type="number"
              min="2"
              value={intervalDays}
              onChange={(e) => setIntervalDays(e.target.value)}
            />
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Times of day</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTimesOfDay((prev) => [...prev, '12:00'])}
                className="gap-1.5"
              >
                <Plus size={15} aria-hidden="true" />
                Add time
              </Button>
            </div>
            {validationErrors.timesOfDay && (
              <p className="text-sm text-destructive flex items-center gap-1">
                <AlertCircle size={14} /> {validationErrors.timesOfDay}
              </p>
            )}
            <div className="space-y-2">
              {timesOfDay.map((time, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Input
                    type="time"
                    value={time}
                    onChange={(e) =>
                      setTimesOfDay((prev) =>
                        prev.map((t, i) => (i === index ? e.target.value : t))
                      )
                    }
                    className="w-40 tabular-nums"
                  />
                  {timesOfDay.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Remove dose time"
                      onClick={() => setTimesOfDay((prev) => prev.filter((_, i) => i !== index))}
                    >
                      <Trash2 size={16} className="text-destructive" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputEnhanced
              id="startDate"
              label="Start date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <InputEnhanced
              id="endDate"
              label="End date (optional)"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              helperText="Leave empty for ongoing medicine"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputEnhanced
              id="maxDosePerIntake"
              label="Max per intake (optional)"
              type="number"
              min="1"
              value={maxDosePerIntake}
              onChange={(e) => setMaxDosePerIntake(e.target.value)}
            />
            <InputEnhanced
              id="maxDosePerDay"
              label="Max per day (optional)"
              type="number"
              min="1"
              value={maxDosePerDay}
              onChange={(e) => setMaxDosePerDay(e.target.value)}
            />
          </div>
        </CardEnhanced>
      )}

      {/* Step 3: Stock */}
      {currentStep === 'stock' && (
        <CardEnhanced variant="default" padding="md" className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputEnhanced
              id="stockCount"
              label="Current stock"
              type="number"
              min="0"
              value={stockCount}
              onChange={(e) => setStockCount(e.target.value)}
              helperText="How many units you have on hand"
              error={validationErrors.stockCount}
            />
            <InputEnhanced
              id="refillThreshold"
              label="Refill alert threshold"
              type="number"
              min="0"
              value={refillThreshold}
              onChange={(e) => setRefillThreshold(e.target.value)}
              helperText="Warn when stock reaches this number"
              error={validationErrors.refillThreshold}
            />
          </div>

          <div className="rounded-2xl border border-border bg-muted/40 p-4 text-sm">
            <p className="font-medium text-foreground tabular-nums">
              Estimated supply: {parsedStock} {form}
              {parsedStock === 1 ? '' : 's'}
              {estimatedDaysLeft !== null ? ` (about ${estimatedDaysLeft} day${estimatedDaysLeft === 1 ? '' : 's'})` : ''}
            </p>
            <p className="text-xs text-muted-foreground mt-1 tabular-nums">
              Based on {dailyUnits} unit{dailyUnits === 1 ? '' : 's'} per day. Alert triggers at{' '}
              {parsedThreshold} remaining.
            </p>
          </div>
        </CardEnhanced>
      )}

      {/* Step 4: Review */}
      {currentStep === 'review' && (
        <CardEnhanced variant="default" padding="md" className="space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-border">
            <PillTag color={colorTag} form={form} name={name || 'Medicine'} size="lg" />
            <div>
              <h2 className="text-lg font-bold">{name || 'Untitled medicine'}</h2>
              {nickname && <p className="text-sm text-muted-foreground">{nickname}</p>}
              <p className="text-sm text-muted-foreground capitalize">
                {strength || '—'} · {form}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-muted-foreground">Frequency</dt>
              <dd className="font-medium text-foreground mt-0.5">
                {frequencyTypes.find((f) => f.value === frequencyType)?.label}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Times of day</dt>
              <dd className="font-medium text-foreground mt-0.5 tabular-nums">
                {timesOfDay.sort().join(', ')}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Dosage per intake</dt>
              <dd className="font-medium text-foreground mt-0.5 tabular-nums">
                {parsedDosage} {form}
                {parsedDosage > 1 ? 's' : ''}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Stock & alert</dt>
              <dd className="font-medium text-foreground mt-0.5 tabular-nums">
                {parsedStock} left (alert at {parsedThreshold})
              </dd>
            </div>
            {instructions && (
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">Instructions</dt>
                <dd className="font-medium text-foreground mt-0.5">{instructions}</dd>
              </div>
            )}
          </dl>
        </CardEnhanced>
      )}

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between gap-3">
        <Button type="button" variant="outline" onClick={goPrev} disabled={stepIndex === 0} className="gap-2">
          <ArrowLeft size={16} aria-hidden="true" />
          Previous
        </Button>

        {stepIndex < STEPS.length - 1 ? (
          <Button type="button" onClick={goNext} className="gap-2">
            Next
            <ArrowRight size={16} aria-hidden="true" />
          </Button>
        ) : (
          <ButtonEnhanced
            type="submit"
            variant="primary"
            size="lg"
            leftIcon={<Save size={18} aria-hidden="true" />}
            isLoading={isSubmitting}
          >
            {existingMedicine ? 'Save changes' : 'Add medicine'}
          </ButtonEnhanced>
        )}
      </div>
    </form>
  );
};
