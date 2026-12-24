import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Pill,
  Shield,
  Users,
  Volume2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ThemeToggle } from '@/components/ThemeToggle';
import { MedicalDisclaimer } from '@/components/MedicalDisclaimer';

const features = [
  {
    icon: Clock,
    title: 'Clear scheduling',
    description: 'Daily, weekday, or custom schedules organized by Morning, Afternoon, Evening, and Night.',
  },
  {
    icon: Bell,
    title: 'Timely reminders',
    description: 'In-app and browser alerts before a dose is due and when refills run low.',
  },
  {
    icon: Volume2,
    title: 'Voice assistance',
    description: 'Spoken dose reminders and a prescription voice player for accessible care.',
  },
  {
    icon: Users,
    title: 'Caregiver view',
    description: 'Share an invite code so family members can check schedules read-only.',
  },
  {
    icon: Calendar,
    title: 'History & adherence',
    description: 'Filterable logs, daily adherence chart, and calendar view.',
  },
  {
    icon: Shield,
    title: 'Private by design',
    description: 'Your records and uploaded prescriptions stay scoped to your account.',
  },
];

export const Landing = () => {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-40 h-16 bg-card border-b border-border">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[10px] bg-primary text-primary-foreground flex items-center justify-center">
              <Pill size={20} aria-hidden="true" />
            </div>
            <span className="font-bold text-base sm:text-lg tracking-tight">SmartPrescription</span>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <Link to="/login">
              <Button variant="ghost" size="sm">
                Sign in
              </Button>
            </Link>
            <Link to="/signup">
              <Button size="sm">Sign up</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="py-16 sm:py-24 px-4 sm:px-6">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <p className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-accent text-accent-foreground text-xs font-medium">
              <CheckCircle2 size={14} aria-hidden="true" />
              Built for patients, seniors, and caregivers
            </p>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight text-foreground">
              Calm, clear medication reminders
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
              Manage medicines, scan prescriptions with editable review, track daily doses, and
              share read-only schedules with caregivers in one simple workspace.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <Link to="/signup">
                <Button size="lg" className="w-full sm:w-auto gap-2">
                  Get started
                  <ArrowRight size={18} aria-hidden="true" />
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  Sign in to existing account
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="py-12 px-4 sm:px-6 border-t border-border">
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold">Everything you need each day</h2>
              <p className="text-muted-foreground">
                Designed with generous spacing, clear icons, and an optional Elderly Mode.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <Card key={feature.title}>
                    <CardContent className="p-6 space-y-3">
                      <div className="w-10 h-10 rounded-[10px] bg-accent text-primary flex items-center justify-center">
                        <Icon size={20} aria-hidden="true" />
                      </div>
                      <h3 className="text-lg font-semibold text-foreground">{feature.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {feature.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 px-4 sm:px-6 bg-card">
        <div className="max-w-6xl mx-auto space-y-4">
          <MedicalDisclaimer compact />
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
            <p>© {new Date().getFullYear()} SmartPrescription</p>
            <div className="flex items-center gap-4">
              <Link to="/login" className="hover:text-foreground transition-colors">
                Sign in
              </Link>
              <Link to="/signup" className="hover:text-foreground transition-colors">
                Create account
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
