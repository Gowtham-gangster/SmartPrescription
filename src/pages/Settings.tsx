import { useState, useEffect } from 'react';
import { Layout } from '@/components/layout/Layout';
import { useStore } from '@/store/useStore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import {
  Settings as SettingsIcon,
  Volume2,
  Bell,
  Eye,
  Copy,
  Check,
  User,
  Share2,
  Mail,
  Save,
  Trash2,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useVoiceReminder } from '@/hooks/useVoiceReminder';
import { ThemeToggle } from '@/components/ThemeToggle';
import { normalizeNotificationSettings } from '@/services/api/mappers';
import type { NotificationSettings } from '@/types';

export const Settings = () => {
  const {
    user,
    updateUser,
    elderlyMode,
    toggleElderlyMode,
    patientLinks,
    removeCaregiverLink,
  } = useStore();
  const { speak, isSupported: voiceSupported } = useVoiceReminder();
  const [copied, setCopied] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [age, setAge] = useState(user?.age !== undefined ? String(user.age) : '');
  const [address, setAddress] = useState(user?.address ?? '');
  const [emergencyName, setEmergencyName] = useState(user?.emergencyContact?.name ?? '');
  const [emergencyPhone, setEmergencyPhone] = useState(user?.emergencyContact?.phone ?? '');
  const [emergencyRelationship, setEmergencyRelationship] = useState(
    user?.emergencyContact?.relationship ?? ''
  );

  useEffect(() => {
    setName(user?.name ?? '');
    setPhone(user?.phone ?? '');
    setAge(user?.age !== undefined ? String(user.age) : '');
    setAddress(user?.address ?? '');
    setEmergencyName(user?.emergencyContact?.name ?? '');
    setEmergencyPhone(user?.emergencyContact?.phone ?? '');
    setEmergencyRelationship(user?.emergencyContact?.relationship ?? '');
  }, [user]);

  const currentNotificationSettings: NotificationSettings = normalizeNotificationSettings(
    user?.notificationSettings
  );

  const handleSaveProfile = async () => {
    if (!name.trim()) {
      toast.error('Name cannot be empty');
      return;
    }

    const parsedAge = age.trim() ? Number(age) : undefined;
    if (parsedAge !== undefined && (Number.isNaN(parsedAge) || parsedAge < 0 || parsedAge > 150)) {
      toast.error('Please enter a valid age between 0 and 150');
      return;
    }

    setSavingProfile(true);
    try {
      await updateUser({
        name: name.trim(),
        phone: phone.trim() || undefined,
        age: parsedAge,
        address: address.trim() || undefined,
        emergencyContact:
          emergencyName.trim() || emergencyPhone.trim() || emergencyRelationship.trim()
            ? {
                name: emergencyName.trim(),
                phone: emergencyPhone.trim(),
                relationship: emergencyRelationship.trim(),
              }
            : undefined,
      });
      toast.success('Profile updated');
    } catch {
      // Error toast is already surfaced by the store
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCopyInviteCode = async () => {
    if (user?.caregiverInviteCode) {
      await navigator.clipboard.writeText(user.caregiverInviteCode);
      setCopied(true);
      toast.success('Invite code copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleTestVoice = () => {
    speak(
      'Hello! This is a test of your medication reminder voice. Your medications are being tracked.'
    );
  };

  const handleToggleVoiceReminders = async () => {
    const nextValue = !user?.voiceRemindersEnabled;
    try {
      await updateUser({ voiceRemindersEnabled: nextValue });
      toast.success(nextValue ? 'Voice reminders enabled' : 'Voice reminders disabled');
    } catch {
      // Error toast shown by store
    }
  };

  const handleToggleNotifications = async () => {
    const nextValue = !user?.notificationsEnabled;
    if (nextValue && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // Ignore browser permission prompt errors
      }
    }
    try {
      await updateUser({ notificationsEnabled: nextValue });
      toast.success(nextValue ? 'Notifications enabled' : 'Notifications disabled');
    } catch {
      // Error toast shown by store
    }
  };

  const handleUpdateNotificationSetting = async (
    key: keyof NotificationSettings,
    checked: boolean
  ) => {
    try {
      await updateUser({
        notificationSettings: {
          ...currentNotificationSettings,
          [key]: checked,
        },
      });
    } catch {
      // Error toast shown by store
    }
  };

  const handleRemoveCaregiver = async (linkId: string) => {
    if (!confirm('Remove this caregiver\'s read-only access to your medications?')) return;
    try {
      await removeCaregiverLink(linkId);
      toast.success('Caregiver removed');
    } catch {
      // Error toast shown by store
    }
  };

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6 px-4 md:px-0">
        <div>
          <h1 className={cn('text-2xl font-bold flex items-center gap-2', elderlyMode && 'text-3xl')}>
            <SettingsIcon size={elderlyMode ? 32 : 26} className="text-primary" />
            Settings
          </h1>
          <p className={cn('text-muted-foreground', elderlyMode && 'text-lg')}>
            Customize your SmartPrescription experience
          </p>
        </div>

        {/* Profile */}
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className={cn('flex items-center gap-2', elderlyMode && 'text-xl')}>
              <User size={20} />
              Profile
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="w-16 h-16 rounded-full gradient-primary flex items-center justify-center text-2xl font-bold text-primary-foreground">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className={cn('font-semibold text-lg', elderlyMode && 'text-xl')}>
                  {user?.name}
                </p>
                <p className="text-muted-foreground break-all">{user?.email}</p>
                <p className="text-sm text-muted-foreground capitalize">
                  {user?.role?.toLowerCase()} account
                </p>
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="settings-name">Full Name</Label>
                <Input
                  id="settings-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="settings-age">Age</Label>
                <Input
                  id="settings-age"
                  type="number"
                  min={0}
                  max={150}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="settings-phone">Phone</Label>
                <Input
                  id="settings-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="settings-address">Address</Label>
                <Input
                  id="settings-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Optional"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <h4 className="text-sm font-medium text-muted-foreground">Emergency Contact</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  placeholder="Contact name"
                  value={emergencyName}
                  onChange={(e) => setEmergencyName(e.target.value)}
                />
                <Input
                  placeholder="Phone number"
                  value={emergencyPhone}
                  onChange={(e) => setEmergencyPhone(e.target.value)}
                />
                <Input
                  placeholder="Relationship"
                  value={emergencyRelationship}
                  onChange={(e) => setEmergencyRelationship(e.target.value)}
                />
              </div>
            </div>

            <Button
              onClick={handleSaveProfile}
              disabled={savingProfile}
              className="gradient-primary gap-2"
            >
              <Save size={16} />
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </Button>
          </CardContent>
        </Card>

        {/* Caregiver Invite Code (Patient only) */}
        {user?.role === 'PATIENT' && user?.caregiverInviteCode && (
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className={cn('flex items-center gap-2', elderlyMode && 'text-xl')}>
                <Share2 size={20} />
                Share with Caregiver
              </CardTitle>
              <CardDescription>
                Share this code with a family member or caregiver to give them read-only access to your medicines, schedules, and dose logs
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  value={user.caregiverInviteCode}
                  readOnly
                  className={cn('font-mono text-lg tracking-widest', elderlyMode && 'h-14 text-xl')}
                />
                <Button
                  onClick={handleCopyInviteCode}
                  variant="outline"
                  className={cn('w-full sm:w-auto', elderlyMode && 'h-14 px-6')}
                >
                  {copied ? <Check size={20} /> : <Copy size={20} />}
                </Button>
              </div>

              {patientLinks.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-border">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Users size={16} />
                    <span>Linked Caregivers ({patientLinks.length})</span>
                  </div>
                  {patientLinks.map((link) => (
                    <div
                      key={link.id}
                      className="flex items-center justify-between rounded-lg border border-border p-3 text-sm"
                    >
                      <div>
                        <p className="font-medium">{link.caregiverName || 'Linked Caregiver'}</p>
                        <p className="text-xs text-muted-foreground">
                          Since {new Date(link.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveCaregiver(link.id)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 size={16} className="mr-1" />
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Accessibility */}
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className={cn('flex items-center gap-2', elderlyMode && 'text-xl')}>
              <Eye size={20} />
              Appearance & Accessibility
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label className="text-base">Theme</Label>
              <p className="text-sm text-muted-foreground">
                Choose light, dark, or match your device setting
              </p>
              <ThemeToggle className="max-w-xs" />
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1">
                <Label className={cn('text-base', elderlyMode && 'text-lg')}>
                  Elderly Mode
                </Label>
                <p className={cn('text-sm text-muted-foreground', elderlyMode && 'text-base')}>
                  Larger text (18px+), 56px touch targets, visible icon labels
                </p>
              </div>
              <Switch
                checked={elderlyMode}
                onCheckedChange={() => {
                  void toggleElderlyMode();
                }}
                aria-label="Toggle Elderly Mode"
              />
            </div>
          </CardContent>
        </Card>

        {/* Voice Settings */}
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className={cn('flex items-center gap-2', elderlyMode && 'text-xl')}>
              <Volume2 size={20} />
              Voice Reminders
            </CardTitle>
            <CardDescription>
              {voiceSupported
                ? "Get spoken reminders when it's time to take your medication"
                : 'Voice reminders are not supported in your browser'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label className={cn('text-base', elderlyMode && 'text-lg')}>
                  Enable Voice Reminders
                </Label>
                <p className={cn('text-sm text-muted-foreground', elderlyMode && 'text-base')}>
                  Hear spoken reminders for your medications
                </p>
              </div>
              <Switch
                checked={user?.voiceRemindersEnabled ?? false}
                onCheckedChange={() => {
                  void handleToggleVoiceReminders();
                }}
                disabled={!voiceSupported}
                className="scale-125"
              />
            </div>

            {voiceSupported && (
              <>
                <Separator />
                <div>
                  <Button
                    variant="outline"
                    onClick={handleTestVoice}
                    className={cn('gap-2', elderlyMode && 'h-12 text-lg')}
                  >
                    <Volume2 size={18} />
                    Test Voice
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className={cn('flex items-center gap-2', elderlyMode && 'text-xl')}>
              <Bell size={20} />
              Notifications
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label className={cn('text-base', elderlyMode && 'text-lg')}>
                  Browser & In-App Notifications
                </Label>
                <p className={cn('text-sm text-muted-foreground', elderlyMode && 'text-base')}>
                  Receive notifications for dose reminders and alerts
                </p>
              </div>
              <Switch
                checked={user?.notificationsEnabled ?? false}
                onCheckedChange={() => {
                  void handleToggleNotifications();
                }}
                className="scale-125"
              />
            </div>

            <Separator />

            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Mail size={18} />
                <h4 className={cn('font-medium', elderlyMode && 'text-lg')}>Email Notifications</h4>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className={cn('text-base', elderlyMode && 'text-lg')}>Enable Emails</Label>
                    <p className={cn('text-sm text-muted-foreground', elderlyMode && 'text-base')}>
                      Send emails for selected alerts
                    </p>
                  </div>
                  <Switch
                    checked={currentNotificationSettings.emailEnabled}
                    onCheckedChange={(checked) =>
                      void handleUpdateNotificationSetting('emailEnabled', checked)
                    }
                    className="scale-125"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label className={cn('text-base', elderlyMode && 'text-lg')}>Dose Reminders</Label>
                  <Switch
                    checked={currentNotificationSettings.doseReminders}
                    onCheckedChange={(checked) =>
                      void handleUpdateNotificationSetting('doseReminders', checked)
                    }
                    className="scale-125"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label className={cn('text-base', elderlyMode && 'text-lg')}>
                    Missed Dose Alerts
                  </Label>
                  <Switch
                    checked={currentNotificationSettings.missedDoseAlerts}
                    onCheckedChange={(checked) =>
                      void handleUpdateNotificationSetting('missedDoseAlerts', checked)
                    }
                    className="scale-125"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label className={cn('text-base', elderlyMode && 'text-lg')}>
                    Refill Warnings
                  </Label>
                  <Switch
                    checked={currentNotificationSettings.refillWarnings}
                    onCheckedChange={(checked) =>
                      void handleUpdateNotificationSetting('refillWarnings', checked)
                    }
                    className="scale-125"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label className={cn('text-base', elderlyMode && 'text-lg')}>
                    Order Notifications
                  </Label>
                  <Switch
                    checked={currentNotificationSettings.orderNotifications}
                    onCheckedChange={(checked) =>
                      void handleUpdateNotificationSetting('orderNotifications', checked)
                    }
                    className="scale-125"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Settings;
