import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { useStore } from '@/store/useStore';
import { generateId, parseFrequencyToSchedule } from '@/services/api';
import { ocrService } from '@/services/ocr-service';
import { medicationParser } from '@/services/medication-parser';
import { sectionBasedParser } from '@/services/section-based-parser';
import { Button } from '@/components/ui/button';
import { ButtonEnhanced } from '@/components/ui/button-enhanced';
import { InputEnhanced } from '@/components/ui/input-enhanced';
import { CardEnhanced } from '@/components/ui/card-enhanced';
import { MedicalDisclaimer } from '@/components/MedicalDisclaimer';
import {
  ALLOWED_PRESCRIPTION_MIME_TYPES,
  MAX_PRESCRIPTION_FILE_BYTES,
} from '@/services/api/prescriptions-service';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import {
  Upload,
  FileText,
  Image,
  Loader2,
  Check,
  ArrowLeft,
  Camera,
  Plus,
  Pill,
  Sparkles,
  AlertCircle,
  Clock
} from 'lucide-react';
import { toast } from 'sonner';
import { ParsedMedicine, Prescription, Medicine, Schedule } from '@/types';

export const PrescriptionUpload = () => {
  const navigate = useNavigate();
  const { addPrescription, addMedicine, addSchedule, user, elderlyMode } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStage, setScanStage] = useState('');
  const [extractedText, setExtractedText] = useState('');
  const [sectionSummaries, setSectionSummaries] = useState<{ section: string; content: string; medicationCount: number }[]>([]);
  const [parsedMedicines, setParsedMedicines] = useState<ParsedMedicine[]>([]);
  const [step, setStep] = useState<'upload' | 'review' | 'schedule'>('upload');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [scheduleTimes, setScheduleTimes] = useState<string[]>(['08:00']);
  const [saving, setSaving] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.size > MAX_PRESCRIPTION_FILE_BYTES) {
        toast.error('File is too large. Maximum allowed size is 10 MB.');
        return;
      }
      if (
        !ALLOWED_PRESCRIPTION_MIME_TYPES.includes(
          selectedFile.type as (typeof ALLOWED_PRESCRIPTION_MIME_TYPES)[number]
        )
      ) {
        toast.error('Unsupported file type. Upload JPG, PNG, WebP, or PDF.');
        return;
      }
      setFile(selectedFile);

      // Create preview for images
      if (selectedFile.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setPreview(e.target?.result as string);
        };
        reader.readAsDataURL(selectedFile);
      } else {
        setPreview(null);
      }
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setParsing(true);
    setScanProgress(0);
    
    try {
      // Stage 1: OCR Text Extraction
      setScanStage('Extracting text from prescription...');
      setScanProgress(20);
      
      const ocrResult = await ocrService.extractText(file);
      setScanProgress(50);

      if (!ocrResult.text || ocrResult.text.trim().length === 0) {
        toast.error('No text found in image. Please try a clearer image.');
        setParsing(false);
        return;
      }

      if (ocrResult.confidence < 0.5) {
        toast.warning('Low confidence scan. Please review the extracted information carefully.');
      }

      setExtractedText(ocrResult.text);
      
      // Stage 2: Identify Sections
      setScanStage('Identifying PRECAUTIONS and GUIDELINES sections...');
      setScanProgress(60);
      
      const summaries = sectionBasedParser.getSectionSummaries(ocrResult.text);
      setSectionSummaries(summaries);
      
      // Stage 3: Parse Medications from Sections
      setScanStage('Extracting medications from sections...');
      setScanProgress(80);
      
      const parsedMeds = sectionBasedParser.extractFromSections(ocrResult.text);
      
      // Convert to ParsedMedicine format
      const medicines: ParsedMedicine[] = parsedMeds.map(med => ({
        name: med.name,
        strength: med.strength,
        frequency: med.frequency.timesPerDay 
          ? `${med.frequency.timesPerDay} times daily`
          : med.frequency.interval
          ? `Every ${med.frequency.interval} hours`
          : 'As directed',
        instructions: med.instructions || undefined,
        confirmed: true
      }));

      setScanProgress(100);
      setScanStage('Scan complete!');
      
      if (medicines.length === 0) {
        toast.warning('No medications detected. You can add them manually.');
        // Add empty medicine for manual entry
        setParsedMedicines([{ name: '', strength: '', frequency: '', confirmed: true }]);
      } else {
        setParsedMedicines(medicines);
        toast.success(`Successfully extracted ${medicines.length} medication(s)!`);
      }
      
      setStep('review');
    } catch (error) {
      console.error('Scan failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to scan prescription. Please try again.';
      toast.error(errorMessage);
      setScanStage('');
      setScanProgress(0);
    } finally {
      setParsing(false);
    }
  };

  const toggleMedicineConfirmed = (index: number) => {
    setParsedMedicines(prev =>
      prev.map((med, i) =>
        i === index ? { ...med, confirmed: !med.confirmed } : med
      )
    );
  };

  const updateParsedMedicine = (index: number, field: keyof ParsedMedicine, value: string) => {
    setParsedMedicines(prev =>
      prev.map((med, i) =>
        i === index ? { ...med, [field]: value } : med
      )
    );
  };

  const validateReviewStep = (): boolean => {
    const errors: string[] = [];
    const confirmedMedicines = parsedMedicines.filter(m => m.confirmed);

    if (confirmedMedicines.length === 0) {
      errors.push('Please confirm at least one medicine');
    }

    confirmedMedicines.forEach((med, index) => {
      if (!med.name.trim()) {
        errors.push(`Medicine ${index + 1}: Name is required`);
      }
      if (!med.strength.trim()) {
        errors.push(`Medicine ${index + 1}: Strength is required`);
      }
      if (!med.frequency.trim()) {
        errors.push(`Medicine ${index + 1}: Frequency is required`);
      }
    });

    setValidationErrors(errors);
    return errors.length === 0;
  };

  const handleContinueToSchedule = () => {
    if (validateReviewStep()) {
      setStep('schedule');
    } else {
      toast.error('Please fix the validation errors before continuing');
    }
  };

  const handleSave = async () => {
    const confirmedMedicines = parsedMedicines.filter(m => m.confirmed);

    if (confirmedMedicines.length === 0) {
      toast.error('Please confirm at least one medicine');
      return;
    }

    setSaving(true);
    try {
      // Save prescription record + upload file to private Supabase Storage bucket
      const prescription: Prescription = {
        id: generateId(),
        userId: user?.id || '',
        fileName: file?.name || 'Prescription',
        uploadedAt: new Date().toISOString(),
        parsedMedicines: confirmedMedicines,
        status: 'processed',
      };
      await addPrescription(prescription, file ?? undefined);

      // Create Medicine and Schedule entries in Supabase
      for (const parsed of confirmedMedicines) {
        const medicineId = generateId();
        const medicine: Medicine = {
          id: medicineId,
          userId: user?.id || '',
          name: parsed.name.trim(),
          strength: parsed.strength.trim(),
          form: 'tablet',
          colorTag: 'blue',
          stockCount: 30,
          refillThreshold: 5,
          instructions: parsed.instructions?.trim() || undefined,
          createdAt: new Date().toISOString(),
        };
        const savedMedicine = await addMedicine(medicine);

        const parsedSchedule = parseFrequencyToSchedule(parsed.frequency);
        const times =
          scheduleTimes.length > 0 ? [...scheduleTimes].sort() : parsedSchedule.times;
        const schedule: Schedule = {
          id: generateId(),
          medicineId: savedMedicine.id,
          frequencyType: parsedSchedule.type,
          timesOfDay: times,
          startDate: new Date().toISOString(),
          dosageAmount: 1,
          dosageUnit: 'tablet',
        };
        await addSchedule(schedule);
      }

      toast.success(`${confirmedMedicines.length} medicine(s) saved to your schedule`);
      navigate('/medicines');
    } catch {
      // Error toast already shown by store
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout>
      <div className={cn('mx-auto space-y-6', step === 'review' ? 'max-w-5xl' : 'max-w-2xl')}>
        <Button
          variant="ghost"
          onClick={() => {
            if (step === 'schedule') setStep('review');
            else if (step === 'review') setStep('upload');
            else navigate('/prescriptions');
          }}
          className="gap-2"
        >
          <ArrowLeft size={18} />
          Back
        </Button>

        {/* Multi-step Progress Indicator */}
        <CardEnhanced variant="glass" padding="md">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className={cn(
                'flex items-center gap-2 mb-2',
                step === 'upload' && 'text-violet-400'
              )}>
                <div className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center font-semibold',
                  step === 'upload' ? 'bg-violet-600 text-white' : 'bg-gray-700 text-gray-400'
                )}>
                  1
                </div>
                <span className={cn('text-sm font-medium', elderlyMode && 'text-base')}>
                  Upload
                </span>
              </div>
            </div>
            <div className="flex-1 h-0.5 bg-gray-700 mx-2">
              <div className={cn(
                'h-full bg-violet-600 transition-all duration-300',
                (step === 'review' || step === 'schedule') ? 'w-full' : 'w-0'
              )} />
            </div>
            <div className="flex-1">
              <div className={cn(
                'flex items-center gap-2 mb-2',
                step === 'review' && 'text-violet-400'
              )}>
                <div className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center font-semibold',
                  step === 'review' ? 'bg-violet-600 text-white' : 
                  step === 'schedule' ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-400'
                )}>
                  {step === 'schedule' ? <Check size={16} /> : '2'}
                </div>
                <span className={cn('text-sm font-medium', elderlyMode && 'text-base')}>
                  Review
                </span>
              </div>
            </div>
            <div className="flex-1 h-0.5 bg-gray-700 mx-2">
              <div className={cn(
                'h-full bg-violet-600 transition-all duration-300',
                step === 'schedule' ? 'w-full' : 'w-0'
              )} />
            </div>
            <div className="flex-1">
              <div className={cn(
                'flex items-center gap-2 mb-2',
                step === 'schedule' && 'text-violet-400'
              )}>
                <div className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center font-semibold',
                  step === 'schedule' ? 'bg-violet-600 text-white' : 'bg-gray-700 text-gray-400'
                )}>
                  3
                </div>
                <span className={cn('text-sm font-medium', elderlyMode && 'text-base')}>
                  Schedule
                </span>
              </div>
            </div>
          </div>
        </CardEnhanced>

        <div>
          <h1 className={cn('text-2xl font-bold', elderlyMode && 'text-3xl')}>
            {step === 'upload' ? 'Upload Prescription' : 
             step === 'review' ? 'Review Extracted Medicines' : 
             'Set Dosage Schedule'}
          </h1>
          <p className={cn('text-muted-foreground', elderlyMode && 'text-lg')}>
            {step === 'upload'
              ? 'Upload a photo or PDF of your prescription to extract medication information'
              : step === 'review'
              ? 'Verify the extracted information and confirm the medicines to add'
              : 'Configure when and how often to take each medication'
            }
          </p>
        </div>

        {/* Validation Summary */}
        <MedicalDisclaimer compact highlightOcr />

        {validationErrors.length > 0 && (
          <CardEnhanced variant="bordered" padding="md" className="border-red-500/50 bg-red-500/10">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="font-semibold text-red-500 mb-2">Please fix the following errors:</h3>
                <ul className="list-disc list-inside space-y-1 text-sm text-red-400">
                  {validationErrors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </div>
            </div>
          </CardEnhanced>
        )}

        {step === 'upload' && (
          <CardEnhanced variant="glass" padding="lg">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf"
              onChange={handleFileSelect}
              className="hidden"
            />
            <input
              id="camera-capture"
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileSelect}
              className="hidden"
            />

            {!file ? (
              <div className="space-y-4">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.currentTarget.classList.add('border-violet-500', 'bg-violet-500/10');
                  }}
                  onDragLeave={(e) => {
                    e.currentTarget.classList.remove('border-violet-500', 'bg-violet-500/10');
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.currentTarget.classList.remove('border-violet-500', 'bg-violet-500/10');
                    const droppedFile = e.dataTransfer.files?.[0];
                    if (droppedFile) {
                      setFile(droppedFile);
                      if (droppedFile.type.startsWith('image/')) {
                        const reader = new FileReader();
                        reader.onload = (e) => {
                          setPreview(e.target?.result as string);
                        };
                        reader.readAsDataURL(droppedFile);
                      }
                    }
                  }}
                  className={cn(
                    'border-2 border-dashed border-border rounded-xl p-12 text-center cursor-pointer',
                    'hover:border-primary hover:bg-primary/5 transition-all duration-200',
                    'focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-500/20'
                  )}
                >
                  <div className="w-16 h-16 bg-primary text-primary-foreground rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Upload size={32} aria-hidden="true" />
                  </div>
                  <h3 className={cn('font-semibold text-lg mb-2', elderlyMode && 'text-xl')}>
                    Drag & Drop or Click to Upload
                  </h3>
                  <p className={cn('text-muted-foreground mb-4', elderlyMode && 'text-base')}>
                    Upload a clear photo or PDF of your prescription
                  </p>
                  <div className="flex justify-center gap-6 text-sm text-muted-foreground">
                    <span className="flex items-center gap-2 bg-muted px-3 py-2 rounded-[10px]">
                      <Image size={16} className="text-primary" /> 
                      <span>JPG, PNG</span>
                    </span>
                    <span className="flex items-center gap-2 bg-muted px-3 py-2 rounded-[10px]">
                      <FileText size={16} className="text-primary" /> 
                      <span>PDF</span>
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-4">
                    Tip: Ensure good lighting and all text is clearly visible
                  </p>
                </div>

                {/* Mobile Camera Button */}
                <div className="md:hidden">
                  <ButtonEnhanced
                    variant="outline"
                    size={elderlyMode ? 'xl' : 'lg'}
                    fullWidth
                    leftIcon={<Camera size={20} />}
                    onClick={() => document.getElementById('camera-capture')?.click()}
                  >
                    Take Photo with Camera
                  </ButtonEnhanced>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {preview && (
                  <div className="relative rounded-2xl overflow-hidden border border-border">
                    <img
                      src={preview}
                      alt="Prescription preview"
                      className="w-full max-h-64 object-contain bg-muted"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between p-4 bg-muted/50 rounded-2xl border border-border">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-[10px] bg-accent flex items-center justify-center">
                      <FileText size={24} className="text-primary" />
                    </div>
                    <div>
                      <p className={cn('font-medium', elderlyMode && 'text-lg')}>{file.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {(file.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setFile(null);
                      setPreview(null);
                    }}
                  >
                    Remove
                  </Button>
                </div>

                {parsing ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <Loader2 className="animate-spin text-primary" size={24} />
                      <div className="flex-1">
                        <p className={cn('font-medium', elderlyMode && 'text-lg')}>{scanStage}</p>
                        <Progress value={scanProgress} className="mt-2" />
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground text-center">
                      {scanProgress}% complete
                    </p>
                  </div>
                ) : (
                  <ButtonEnhanced
                    variant="primary"
                    size={elderlyMode ? 'xl' : 'lg'}
                    fullWidth
                    leftIcon={<Sparkles size={20} />}
                    onClick={handleUpload}
                  >
                    Scan Prescription with AI
                  </ButtonEnhanced>
                )}
              </div>
            )}
          </CardEnhanced>
        )}

        {step === 'review' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left pane: Image preview + extracted OCR text */}
              <div className="lg:col-span-5 space-y-4">
                {preview && (
                  <CardEnhanced variant="default" padding="sm">
                    <p className="text-xs font-semibold text-muted-foreground mb-2">
                      Uploaded image
                    </p>
                    <img
                      src={preview}
                      alt="Uploaded prescription preview"
                      className="w-full max-h-72 object-contain rounded-[10px] bg-muted"
                    />
                  </CardEnhanced>
                )}

                {sectionSummaries.length > 0 && (
                  <CardEnhanced variant="default" padding="md">
                    <div className="flex items-center gap-2 mb-3">
                      <Sparkles size={16} className="text-primary" aria-hidden="true" />
                      <h3 className="font-semibold text-sm">Identified sections</h3>
                    </div>
                    <div className="space-y-2">
                      {sectionSummaries.map((summary, index) => (
                        <div key={index} className="bg-muted/50 rounded-[10px] p-3">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium text-xs text-primary">
                              {summary.section}
                            </span>
                            {summary.medicationCount > 0 && (
                              <span className="text-[11px] bg-success/15 text-success border border-success/30 px-2 py-0.5 rounded-full">
                                {summary.medicationCount} found
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">{summary.content}</p>
                        </div>
                      ))}
                    </div>
                  </CardEnhanced>
                )}

                {extractedText && (
                  <CardEnhanced variant="default" padding="md">
                    <div className="flex items-center gap-2 mb-2">
                      <FileText size={16} className="text-primary" aria-hidden="true" />
                      <h3 className="font-semibold text-sm">Extracted text</h3>
                    </div>
                    <div className="bg-muted/50 rounded-[10px] p-3 max-h-64 overflow-y-auto">
                      <p className="text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed">
                        {extractedText}
                      </p>
                    </div>
                  </CardEnhanced>
                )}
              </div>

              {/* Right pane: Editable medicines */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex justify-between items-center gap-2">
                  <h2 className="text-lg font-semibold">Extracted medicines</h2>
                  <ButtonEnhanced
                    variant="outline"
                    size="sm"
                    leftIcon={<Plus size={16} />}
                    onClick={() =>
                      setParsedMedicines((prev) => [
                        ...prev,
                        { name: '', strength: '', frequency: '', confirmed: true },
                      ])
                    }
                  >
                    Add row
                  </ButtonEnhanced>
                </div>

                {parsedMedicines.map((medicine, index) => (
                  <CardEnhanced
                    key={index}
                    variant="default"
                    padding="md"
                    className={cn(medicine.confirmed && 'border-primary/40')}
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={medicine.confirmed}
                        onCheckedChange={() => toggleMedicineConfirmed(index)}
                        className="mt-1"
                        aria-label={`Confirm medicine ${index + 1}`}
                      />
                      <div className="flex-1 space-y-3">
                        <InputEnhanced
                          value={medicine.name}
                          onChange={(e) => updateParsedMedicine(index, 'name', e.target.value)}
                          placeholder="e.g., Aspirin, Metformin"
                          label="Medicine name"
                          required
                          error={
                            !medicine.name.trim() && medicine.confirmed
                              ? 'Name is required'
                              : undefined
                          }
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <InputEnhanced
                            value={medicine.strength}
                            onChange={(e) =>
                              updateParsedMedicine(index, 'strength', e.target.value)
                            }
                            placeholder="e.g., 500mg"
                            label="Strength"
                            required
                            error={
                              !medicine.strength.trim() && medicine.confirmed
                                ? 'Strength is required'
                                : undefined
                            }
                          />
                          <InputEnhanced
                            value={medicine.frequency}
                            onChange={(e) =>
                              updateParsedMedicine(index, 'frequency', e.target.value)
                            }
                            placeholder="e.g., 2 times daily"
                            label="Frequency"
                            required
                            error={
                              !medicine.frequency.trim() && medicine.confirmed
                                ? 'Frequency is required'
                                : undefined
                            }
                          />
                        </div>
                        <InputEnhanced
                          value={medicine.instructions || ''}
                          onChange={(e) =>
                            updateParsedMedicine(index, 'instructions', e.target.value)
                          }
                          placeholder="e.g., Take with food"
                          label="Instructions (optional)"
                        />
                      </div>
                    </div>
                  </CardEnhanced>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <ButtonEnhanced
                variant="outline"
                size="lg"
                fullWidth
                onClick={() => setStep('upload')}
              >
                Scan again
              </ButtonEnhanced>
              <ButtonEnhanced
                variant="primary"
                size="lg"
                fullWidth
                leftIcon={<Check size={18} />}
                onClick={handleContinueToSchedule}
              >
                Continue ({parsedMedicines.filter((m) => m.confirmed).length} selected)
              </ButtonEnhanced>
            </div>
          </div>
        )}

        {step === 'schedule' && (
          <div className="space-y-4">
            <CardEnhanced variant="glass" padding="md">
              <h2 className={cn('text-lg font-semibold mb-4', elderlyMode && 'text-xl')}>
                Set Dosage Times
              </h2>
              <p className="text-muted-foreground mb-6">
                Choose when you want to take your medications each day
              </p>

              {/* Visual Time Picker Presets */}
              <div className="space-y-4">
                <Label className={cn('text-base font-medium', elderlyMode && 'text-lg')}>
                  Selected Dose Times: {scheduleTimes.join(', ')}
                </Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <ButtonEnhanced
                    variant={scheduleTimes.includes('08:00') ? 'primary' : 'outline'}
                    size={elderlyMode ? 'lg' : 'md'}
                    fullWidth
                    leftIcon={<Clock size={18} />}
                    onClick={() => {
                      setScheduleTimes((prev) =>
                        prev.includes('08:00') ? prev.filter((t) => t !== '08:00') : [...prev, '08:00'].sort()
                      );
                    }}
                  >
                    <div className="text-center">
                      <div>Morning</div>
                      <div className="text-xs opacity-80">8:00 AM</div>
                    </div>
                  </ButtonEnhanced>
                  <ButtonEnhanced
                    variant={scheduleTimes.includes('14:00') ? 'primary' : 'outline'}
                    size={elderlyMode ? 'lg' : 'md'}
                    fullWidth
                    leftIcon={<Clock size={18} />}
                    onClick={() => {
                      setScheduleTimes((prev) =>
                        prev.includes('14:00') ? prev.filter((t) => t !== '14:00') : [...prev, '14:00'].sort()
                      );
                    }}
                  >
                    <div className="text-center">
                      <div>Afternoon</div>
                      <div className="text-xs opacity-80">2:00 PM</div>
                    </div>
                  </ButtonEnhanced>
                  <ButtonEnhanced
                    variant={scheduleTimes.includes('18:00') ? 'primary' : 'outline'}
                    size={elderlyMode ? 'lg' : 'md'}
                    fullWidth
                    leftIcon={<Clock size={18} />}
                    onClick={() => {
                      setScheduleTimes((prev) =>
                        prev.includes('18:00') ? prev.filter((t) => t !== '18:00') : [...prev, '18:00'].sort()
                      );
                    }}
                  >
                    <div className="text-center">
                      <div>Evening</div>
                      <div className="text-xs opacity-80">6:00 PM</div>
                    </div>
                  </ButtonEnhanced>
                  <ButtonEnhanced
                    variant={scheduleTimes.includes('22:00') ? 'primary' : 'outline'}
                    size={elderlyMode ? 'lg' : 'md'}
                    fullWidth
                    leftIcon={<Clock size={18} />}
                    onClick={() => {
                      setScheduleTimes((prev) =>
                        prev.includes('22:00') ? prev.filter((t) => t !== '22:00') : [...prev, '22:00'].sort()
                      );
                    }}
                  >
                    <div className="text-center">
                      <div>Bedtime</div>
                      <div className="text-xs opacity-80">10:00 PM</div>
                    </div>
                  </ButtonEnhanced>
                </div>
              </div>

              <div className="my-6 border-t border-gray-700" />

              <div className="space-y-4">
                <Label className={cn('text-base font-medium', elderlyMode && 'text-lg')}>
                  Common Schedules
                </Label>
                <div className="grid gap-3">
                  <ButtonEnhanced
                    variant="outline"
                    size={elderlyMode ? 'lg' : 'md'}
                    fullWidth
                    onClick={() => {
                      setScheduleTimes(['08:00']);
                      toast.success('Once daily schedule applied');
                    }}
                    className="justify-start"
                  >
                    <div className="text-left">
                      <div className="font-semibold">Once Daily</div>
                      <div className="text-xs text-muted-foreground">8:00 AM</div>
                    </div>
                  </ButtonEnhanced>
                  <ButtonEnhanced
                    variant="outline"
                    size={elderlyMode ? 'lg' : 'md'}
                    fullWidth
                    onClick={() => {
                      setScheduleTimes(['08:00', '20:00']);
                      toast.success('Twice daily schedule applied');
                    }}
                    className="justify-start"
                  >
                    <div className="text-left">
                      <div className="font-semibold">Twice Daily</div>
                      <div className="text-xs text-muted-foreground">8:00 AM, 8:00 PM</div>
                    </div>
                  </ButtonEnhanced>
                  <ButtonEnhanced
                    variant="outline"
                    size={elderlyMode ? 'lg' : 'md'}
                    fullWidth
                    onClick={() => {
                      setScheduleTimes(['08:00', '14:00', '20:00']);
                      toast.success('Three times daily schedule applied');
                    }}
                    className="justify-start"
                  >
                    <div className="text-left">
                      <div className="font-semibold">Three Times Daily</div>
                      <div className="text-xs text-muted-foreground">8:00 AM, 2:00 PM, 8:00 PM</div>
                    </div>
                  </ButtonEnhanced>
                  <ButtonEnhanced
                    variant="outline"
                    size={elderlyMode ? 'lg' : 'md'}
                    fullWidth
                    onClick={() => {
                      setScheduleTimes(['08:00', '12:00', '16:00', '20:00']);
                      toast.success('Four times daily schedule applied');
                    }}
                    className="justify-start"
                  >
                    <div className="text-left">
                      <div className="font-semibold">Four Times Daily</div>
                      <div className="text-xs text-muted-foreground">8:00 AM, 12:00 PM, 4:00 PM, 8:00 PM</div>
                    </div>
                  </ButtonEnhanced>
                </div>
              </div>
            </CardEnhanced>

            <div className="flex gap-3 pt-4">
              <ButtonEnhanced
                variant="outline"
                size={elderlyMode ? 'xl' : 'lg'}
                fullWidth
                onClick={() => setStep('review')}
              >
                Back to Review
              </ButtonEnhanced>
              <ButtonEnhanced
                variant="primary"
                size={elderlyMode ? 'xl' : 'lg'}
                fullWidth
                isLoading={saving}
                leftIcon={<Check size={20} />}
                onClick={() => void handleSave()}
              >
                {saving ? 'Saving...' : 'Save All Medicines'}
              </ButtonEnhanced>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default PrescriptionUpload;
