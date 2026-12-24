import { useState } from 'react';
import { Layout } from '@/components/layout/Layout';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  Users,
  Plus,
  Link as LinkIcon,
  TrendingUp,
  Calendar,
  Trash2,
  Pill,
  RefreshCw,
  Eye,
} from 'lucide-react';
import { toast } from 'sonner';
import { calculateAdherence, getTodaysDoses } from '@/services/api';

export const Caregiver = () => {
  const {
    caregiverLinks,
    patientSnapshots,
    linkCaregiverByInviteCode,
    loadPatientSnapshot,
    removeCaregiverLink,
    elderlyMode,
  } = useStore();
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [expandedPatientId, setExpandedPatientId] = useState<string | null>(null);

  const handleAddPatient = async () => {
    const trimmed = inviteCode.trim().toUpperCase();
    if (!trimmed) {
      toast.error('Please enter an invite code');
      return;
    }

    setLoading(true);
    try {
      await linkCaregiverByInviteCode(trimmed);
      setInviteCode('');
      toast.success('Patient linked successfully!');
    } catch {
      // Error toast is already surfaced by the store
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshPatient = async (patientId: string) => {
    setRefreshingId(patientId);
    try {
      await loadPatientSnapshot(patientId);
      toast.success('Patient records refreshed');
    } catch {
      // Error toast is already surfaced by the store
    } finally {
      setRefreshingId(null);
    }
  };

  const handleRemovePatient = async (linkId: string) => {
    if (!confirm('Are you sure you want to unlink this patient?')) return;
    try {
      await removeCaregiverLink(linkId);
      toast.success('Patient unlinked');
    } catch {
      // Error toast is already surfaced by the store
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className={cn('text-2xl font-bold flex items-center gap-2', elderlyMode && 'text-3xl')}>
            <Users size={elderlyMode ? 32 : 26} className="text-primary" />
            Manage Patients
          </h1>
          <p className={cn('text-muted-foreground', elderlyMode && 'text-lg')}>
            View read-only medication schedules and adherence for linked patients
          </p>
        </div>

        {/* Add Patient */}
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className={cn('flex items-center gap-2', elderlyMode && 'text-xl')}>
              <LinkIcon size={20} />
              Link New Patient
            </CardTitle>
            <CardDescription>
              Enter the 8-character invite code shared by a patient from their Settings page (rate-limited for security)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <Label htmlFor="inviteCode" className="sr-only">Invite Code</Label>
                <Input
                  id="inviteCode"
                  value={inviteCode}
                  maxLength={8}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="Enter invite code (e.g., AB23CD45)"
                  className={cn('font-mono tracking-widest', elderlyMode && 'h-14 text-lg')}
                />
              </div>
              <Button
                onClick={handleAddPatient}
                disabled={loading || !inviteCode.trim()}
                className={cn('gradient-primary gap-2', elderlyMode && 'h-14 text-lg px-6')}
              >
                <Plus size={20} />
                {loading ? 'Linking...' : 'Link Patient'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Patient List */}
        {caregiverLinks.length === 0 ? (
          <Card className="shadow-soft">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <Users size={40} className="text-muted-foreground" />
              </div>
              <h3 className={cn('text-lg font-semibold mb-2', elderlyMode && 'text-xl')}>
                No patients linked yet
              </h3>
              <p className={cn('text-muted-foreground max-w-md mx-auto', elderlyMode && 'text-lg')}>
                Ask your patient to share their invite code from their Settings page,
                then enter it above to monitor their medications (read-only).
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            <h2 className={cn('font-semibold text-lg', elderlyMode && 'text-xl')}>
              Linked Patients ({caregiverLinks.length})
            </h2>
            {caregiverLinks.map((link) => {
              const snapshot = patientSnapshots[link.patientId];
              const medicines = snapshot?.medicines ?? [];
              const schedules = snapshot?.schedules ?? [];
              const doseLogs = snapshot?.doseLogs ?? [];
              const adherence = snapshot ? calculateAdherence(doseLogs, 7) : null;
              const todaysDoses = snapshot
                ? getTodaysDoses(medicines, schedules, doseLogs)
                : [];
              const isExpanded = expandedPatientId === link.patientId;

              return (
                <Card key={link.id} className="shadow-soft">
                  <CardContent className={cn('p-4 space-y-4', elderlyMode && 'p-6')}>
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="w-14 h-14 rounded-full gradient-primary flex items-center justify-center text-xl font-bold text-primary-foreground">
                        {link.patientName.charAt(0).toUpperCase()}
                      </div>

                      <div className="flex-1 min-w-[160px]">
                        <div className="flex items-center gap-2">
                          <h3 className={cn('font-semibold text-lg', elderlyMode && 'text-xl')}>
                            {link.patientName}
                          </h3>
                          <Badge variant="outline" className="text-xs gap-1">
                            <Eye size={12} />
                            Read-only
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Linked since {new Date(link.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="hidden md:flex items-center gap-5 text-sm">
                          <div className="flex items-center gap-1.5">
                            <TrendingUp size={16} className="text-success" />
                            <span>
                              <span className="font-semibold text-success">
                                {adherence !== null ? `${adherence}%` : '—'}
                              </span>
                              <span className="text-muted-foreground ml-1">7-day adherence</span>
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Calendar size={16} className="text-primary" />
                            <span>
                              <span className="font-semibold">{todaysDoses.length}</span>
                              <span className="text-muted-foreground ml-1">doses today</span>
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Pill size={16} className="text-violet-400" />
                            <span>
                              <span className="font-semibold">{medicines.length}</span>
                              <span className="text-muted-foreground ml-1">medicines</span>
                            </span>
                          </div>
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setExpandedPatientId(isExpanded ? null : link.patientId)
                          }
                        >
                          {isExpanded ? 'Hide' : 'View'}
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={refreshingId === link.patientId}
                          onClick={() => handleRefreshPatient(link.patientId)}
                          title="Refresh patient data"
                        >
                          <RefreshCw
                            size={18}
                            className={cn(refreshingId === link.patientId && 'animate-spin')}
                          />
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemovePatient(link.id)}
                          className="text-muted-foreground hover:text-destructive"
                          title="Unlink patient"
                        >
                          <Trash2 size={18} />
                        </Button>
                      </div>
                    </div>

                    {/* Mobile statistics */}
                    <div className="md:hidden flex flex-wrap items-center gap-2 text-sm">
                      <Badge variant="outline" className="gap-1">
                        <TrendingUp size={12} className="text-success" />
                        {adherence !== null ? `${adherence}%` : '—'} adherence
                      </Badge>
                      <Badge variant="outline" className="gap-1">
                        <Calendar size={12} />
                        {todaysDoses.length} doses today
                      </Badge>
                      <Badge variant="outline" className="gap-1">
                        <Pill size={12} />
                        {medicines.length} medicines
                      </Badge>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-border pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                            Medicines ({medicines.length})
                          </h4>
                          {medicines.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No medicines added yet.</p>
                          ) : (
                            <ul className="space-y-2">
                              {medicines.map((med) => (
                                <li
                                  key={med.id}
                                  className="rounded-lg border border-border p-3 text-sm"
                                >
                                  <div className="font-medium">
                                    {med.name} — {med.strength}
                                  </div>
                                  <div className="text-muted-foreground capitalize">
                                    {med.form} · Stock: {med.stockCount ?? 0}
                                  </div>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div className="space-y-2">
                          <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                            Today's Doses ({todaysDoses.length})
                          </h4>
                          {todaysDoses.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No doses scheduled today.</p>
                          ) : (
                            <ul className="space-y-2">
                              {todaysDoses.map((dose, idx) => (
                                <li
                                  key={`${dose.medicine.id}-${dose.time}-${idx}`}
                                  className="rounded-lg border border-border p-3 text-sm flex items-center justify-between"
                                >
                                  <div>
                                    <div className="font-medium">{dose.medicine.name}</div>
                                    <div className="text-muted-foreground">{dose.time}</div>
                                  </div>
                                  <Badge variant="outline">{dose.status}</Badge>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Caregiver;
