import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { TodayScheduleList } from '@/components/dashboard/TodayScheduleList';
import { QuickStats } from '@/components/dashboard/QuickStats';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PillTag } from '@/components/ui/PillTag';
import { StatusBadge } from '@/components/ui/status-badge';
import { SkeletonLoader } from '@/components/ui/loading-states';
import { format } from 'date-fns';
import {
  Activity,
  AlertCircle,
  Calendar,
  Check,
  FileText,
  Package,
  Pill,
  Plus,
  RefreshCw,
  SkipForward,
  Users,
  Video,
  Volume2,
} from 'lucide-react';
import { getTodaysDoses } from '@/services/api';
import { useVoiceReminder } from '@/hooks/useVoiceReminder';

export const Dashboard = () => {
  const navigate = useNavigate();
  const {
    user,
    medicines,
    schedules,
    doseLogs,
    caregiverLinks,
    isLoadingData,
    refreshData,
  } = useStore();
  const { speakDoseReminder } = useVoiceReminder();

  const [heroAction, setHeroAction] = useState<{
    medicineId: string;
    medicineName: string;
    scheduledTime: string;
    action: 'TAKEN' | 'SKIPPED';
  } | null>(null);

  const greeting = () => {
    const hour = new Date().getHours();
    const name = user?.name?.split(' ')[0] || 'there';
    if (hour < 12) return `Good morning, ${name}`;
    if (hour < 17) return `Good afternoon, ${name}`;
    return `Good evening, ${name}`;
  };

  if (!user) {
    return (
      <Layout>
        <div className="space-y-4">
          <SkeletonLoader className="h-10 w-64 rounded-lg" />
          <SkeletonLoader className="h-36 w-full rounded-2xl" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <SkeletonLoader className="h-24 rounded-2xl" />
            <SkeletonLoader className="h-24 rounded-2xl" />
            <SkeletonLoader className="h-24 rounded-2xl" />
            <SkeletonLoader className="h-24 rounded-2xl" />
          </div>
        </div>
      </Layout>
    );
  }

  if (user.role === 'CAREGIVER') {
    return (
      <Layout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1>{greeting()}</h1>
              <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1">
                <Calendar size={15} aria-hidden="true" />
                {format(new Date(), 'EEEE, MMMM d, yyyy')}
              </p>
            </div>
            <Link to="/caregiver">
              <Button className="gap-2">
                <Users size={17} aria-hidden="true" />
                Manage patients
              </Button>
            </Link>
          </div>

          <Card>
            <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-accent text-primary flex items-center justify-center shrink-0">
                  <Users size={24} aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold">
                    {caregiverLinks.length === 0
                      ? 'Link your first patient'
                      : `${caregiverLinks.length} linked patient${caregiverLinks.length === 1 ? '' : 's'}`}
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    {caregiverLinks.length === 0
                      ? 'Ask your patient for their 8-character invite code from Settings to view their schedule (read-only).'
                      : 'Open Caregivers to review medicines, today’s doses, and 7-day adherence.'}
                  </p>
                </div>
              </div>
              <Link to="/caregiver">
                <Button variant="outline">
                  {caregiverLinks.length === 0 ? 'Link patient' : 'View patients'}
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  const todaysDoses = getTodaysDoses(medicines, schedules, doseLogs);
  const missedDoses = todaysDoses.filter((d) => d.status === 'MISSED');
  const nextPendingDose = todaysDoses.find((d) => d.status === 'PENDING') ?? missedDoses[0];

  const quickActions = [
    { to: '/chronic-diseases', label: 'Chronic diseases', icon: Activity },
    { to: '/orders', label: 'Orders', icon: Package },
    { to: '/video-consultation', label: 'Video consult', icon: Video },
    { to: '/prescription-voice', label: 'Voice player', icon: Volume2 },
  ];

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1>{greeting()}</h1>
            <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1">
              <Calendar size={15} aria-hidden="true" />
              {format(new Date(), 'EEEE, MMMM d, yyyy')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/medicines/new">
              <Button variant="outline" className="gap-2">
                <Plus size={16} aria-hidden="true" />
                Add medicine
              </Button>
            </Link>
            <Link to="/prescriptions/upload">
              <Button className="gap-2">
                <FileText size={16} aria-hidden="true" />
                Scan prescription
              </Button>
            </Link>
          </div>
        </div>

        {/* Loading State */}
        {isLoadingData && medicines.length === 0 ? (
          <div className="space-y-4">
            <SkeletonLoader className="h-32 w-full rounded-2xl" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <SkeletonLoader className="h-24 rounded-2xl" />
              <SkeletonLoader className="h-24 rounded-2xl" />
              <SkeletonLoader className="h-24 rounded-2xl" />
              <SkeletonLoader className="h-24 rounded-2xl" />
            </div>
          </div>
        ) : (
          <>
            {/* Compact Missed-Dose Notice */}
            {missedDoses.length > 0 && (
              <div
                role="alert"
                className="rounded-2xl border border-destructive/35 bg-destructive/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 text-sm">
                  <AlertCircle size={18} className="text-destructive shrink-0" aria-hidden="true" />
                  <span className="font-medium text-foreground tabular-nums">
                    {missedDoses.length} missed dose{missedDoses.length === 1 ? '' : 's'} today
                  </span>
                </div>
                <a href="#today-schedule">
                  <Button variant="outline" size="sm" className="border-destructive/40 text-foreground">
                    Review
                  </Button>
                </a>
              </div>
            )}

            {/* Next Dose Hero (above the fold) */}
            {nextPendingDose ? (
              <Card className="border-primary/35 bg-card">
                <CardContent className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <PillTag
                      color={nextPendingDose.medicine.colorTag}
                      form={nextPendingDose.medicine.form}
                      name={nextPendingDose.medicine.name}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                          Next dose
                        </span>
                        <StatusBadge
                          status={nextPendingDose.status === 'MISSED' ? 'missed' : 'due-soon'}
                          label={nextPendingDose.status === 'MISSED' ? 'Overdue' : 'Scheduled'}
                        />
                      </div>
                      <h2 className="text-xl font-bold text-foreground truncate">
                        {nextPendingDose.medicine.nickname || nextPendingDose.medicine.name}
                      </h2>
                      <p className="text-sm text-muted-foreground tabular-nums mt-0.5">
                        {format(new Date(`2000-01-01T${nextPendingDose.time}`), 'h:mm a')} ·{' '}
                        {nextPendingDose.medicine.strength} ·{' '}
                        {nextPendingDose.schedule.dosageAmount} {nextPendingDose.medicine.form}
                        {nextPendingDose.schedule.dosageAmount > 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      onClick={() =>
                        setHeroAction({
                          medicineId: nextPendingDose.medicine.id,
                          medicineName: nextPendingDose.medicine.name,
                          scheduledTime: nextPendingDose.time,
                          action: 'TAKEN',
                        })
                      }
                      className="gap-1.5"
                    >
                      <Check size={17} aria-hidden="true" />
                      Take
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() =>
                        setHeroAction({
                          medicineId: nextPendingDose.medicine.id,
                          medicineName: nextPendingDose.medicine.name,
                          scheduledTime: nextPendingDose.time,
                          action: 'SKIPPED',
                        })
                      }
                      className="gap-1.5"
                    >
                      <SkipForward size={17} aria-hidden="true" />
                      Skip
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() =>
                        speakDoseReminder(
                          nextPendingDose.medicine.name,
                          nextPendingDose.medicine.strength,
                          format(new Date(`2000-01-01T${nextPendingDose.time}`), 'h:mm a')
                        )
                      }
                      className="gap-1.5"
                    >
                      <Volume2 size={17} aria-hidden="true" />
                      <span>Speak</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : medicines.length > 0 ? (
              <Card>
                <CardContent className="p-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-success mb-1">
                      All caught up
                    </p>
                    <h2 className="text-lg font-semibold">No pending doses right now</h2>
                    <p className="text-sm text-muted-foreground">
                      Check your timeline below or view past logs in History.
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => void refreshData()} className="gap-1.5">
                    <RefreshCw size={15} aria-hidden="true" />
                    Refresh
                  </Button>
                </CardContent>
              </Card>
            ) : null}

            {/* Today's Timeline */}
            <section id="today-schedule" aria-labelledby="timeline-heading" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 id="timeline-heading">Today’s schedule</h2>
                {todaysDoses.length > 0 && (
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {todaysDoses.filter((d) => d.status === 'TAKEN').length} of {todaysDoses.length} taken
                  </span>
                )}
              </div>

              {medicines.length === 0 ? (
                <EmptyState
                  icon={<Pill size={28} />}
                  title="Add your first medicine"
                  description="Track schedules, receive dose reminders, and monitor refills from one calm place."
                  action={{
                    label: 'Add medicine',
                    onClick: () => navigate('/medicines/new'),
                    icon: <Plus size={16} />,
                  }}
                />
              ) : (
                <TodayScheduleList
                  externalSelectedDose={heroAction}
                  onClearExternalDose={() => setHeroAction(null)}
                />
              )}
            </section>

            {/* Small Stats Row */}
            <section aria-label="Medication statistics">
              <QuickStats />
            </section>

            {/* Compact Quick-Action Row */}
            <section aria-label="Quick links" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {quickActions.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="rounded-2xl border border-border bg-card px-4 py-3 flex items-center gap-2.5 text-sm font-medium text-foreground hover:border-primary/50 hover:bg-muted/40 transition-colors duration-150"
                  >
                    <Icon size={17} className="text-primary shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </section>
          </>
        )}
      </div>
    </Layout>
  );
};

export default Dashboard;
