import { useMemo, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  FileText,
  History,
  Home,
  LogOut,
  Menu,
  MoreHorizontal,
  Package,
  Pill,
  Plug,
  Plus,
  Settings,
  ShoppingBag,
  Users,
  Video,
  Volume2,
  X,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { NavigationBadge } from '@/components/ui/navigation-badge';
import { MedicalDisclaimer } from '@/components/MedicalDisclaimer';
import { ThemeToggle } from '@/components/ThemeToggle';

interface NavEntry {
  path: string;
  label: string;
  icon: LucideIcon;
  badge?: {
    count: number;
    label: string;
    variant: 'default' | 'urgent';
  };
}

interface NavGroup {
  title: string;
  items: NavEntry[];
}

interface LayoutProps {
  children: ReactNode;
}

export const Layout = ({ children }: LayoutProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, elderlyMode, medicines, notifications } = useStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const lowStockCount = useMemo(
    () =>
      medicines.filter(
        (m) =>
          m.stockCount !== undefined &&
          m.stockCount <= (m.refillThreshold ?? 10)
      ).length,
    [medicines]
  );

  const missedDoseCount = useMemo(
    () => notifications.filter((n) => n.type === 'MISSED_DOSE' && !n.read).length,
    [notifications]
  );

  const navGroups: NavGroup[] = useMemo(() => {
    if (user?.role === 'CAREGIVER') {
      return [
        {
          title: 'Today',
          items: [{ path: '/dashboard', label: 'Dashboard', icon: Home }],
        },
        {
          title: 'Services',
          items: [{ path: '/caregiver', label: 'Caregivers', icon: Users }],
        },
        {
          title: 'Settings',
          items: [{ path: '/settings', label: 'Settings', icon: Settings }],
        },
      ];
    }

    return [
      {
        title: 'Today',
        items: [
          {
            path: '/dashboard',
            label: 'Dashboard',
            icon: Home,
            badge:
              missedDoseCount > 0
                ? { count: missedDoseCount, label: 'missed', variant: 'urgent' }
                : undefined,
          },
        ],
      },
      {
        title: 'My health',
        items: [
          {
            path: '/medicines',
            label: 'Medicines',
            icon: Pill,
            badge:
              lowStockCount > 0
                ? { count: lowStockCount, label: 'low', variant: 'default' }
                : undefined,
          },
          { path: '/prescriptions', label: 'Prescriptions', icon: FileText },
          { path: '/history', label: 'History', icon: History },
          { path: '/chronic-diseases', label: 'Chronic diseases', icon: Activity },
        ],
      },
      {
        title: 'Services',
        items: [
          { path: '/orders', label: 'Orders', icon: Package },
          { path: '/orders-store', label: 'Medicine store', icon: ShoppingBag },
          { path: '/video-consultation', label: 'Video consultation', icon: Video },
          { path: '/prescription-voice', label: 'Voice player', icon: Volume2 },
          { path: '/caregiver', label: 'Caregivers', icon: Users },
          { path: '/integrations', label: 'Integrations', icon: Plug },
        ],
      },
      {
        title: 'Settings',
        items: [{ path: '/settings', label: 'Settings', icon: Settings }],
      },
    ];
  }, [user?.role, missedDoseCount, lowStockCount]);

  const allNavItems = useMemo(
    () => navGroups.flatMap((group) => group.items),
    [navGroups]
  );

  const isPathActive = (path: string) =>
    location.pathname === path ||
    (path !== '/dashboard' && location.pathname.startsWith(`${path}/`));

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const renderNavGroups = (onNavigate?: () => void) => (
    <div className="space-y-6">
      {navGroups.map((group) => (
        <div key={group.title} className="space-y-1">
          <p className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            {group.title}
          </p>
          {group.items.map((item) => {
            const Icon = item.icon;
            const active = isPathActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 px-3 rounded-[10px] font-medium transition-colors duration-150',
                  elderlyMode ? 'min-h-[56px] text-lg py-3' : 'min-h-[42px] text-sm py-2',
                  active
                    ? 'bg-accent text-accent-foreground border border-primary/25'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground border border-transparent'
                )}
              >
                <Icon
                  size={elderlyMode ? 22 : 18}
                  className={cn('shrink-0', active && 'text-primary')}
                  aria-hidden="true"
                />
                <span className="truncate flex-1">{item.label}</span>
                {item.badge && (
                  <NavigationBadge
                    count={item.badge.count}
                    label={item.badge.label}
                    variant={item.badge.variant}
                  />
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </div>
  );

  return (
    <div className={cn('min-h-screen bg-background text-foreground flex', elderlyMode && 'elderly-mode')}>
      <a href="#main-content" className="skip-to-main">
        Skip to main content
      </a>

      {/* Unified Desktop Sidebar (>= 1024px) */}
      <aside
        className="hidden lg:flex lg:w-[260px] lg:shrink-0 lg:flex-col lg:sticky lg:top-0 lg:h-screen bg-card border-r border-border"
        role="navigation"
        aria-label="Main navigation"
      >
        <div className="h-16 px-4 flex items-center gap-2.5 border-b border-border shrink-0">
          <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-[10px] bg-primary text-primary-foreground flex items-center justify-center shrink-0">
              <Pill size={20} aria-hidden="true" />
            </div>
            <span className="font-bold text-base tracking-tight text-foreground truncate">
              SmartPrescription
            </span>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {renderNavGroups()}
        </nav>

        <div className="p-3 border-t border-border space-y-3 shrink-0">
          <ThemeToggle />
          <div className="flex items-center gap-3 px-2 py-1.5">
            <div className="w-9 h-9 rounded-full bg-accent text-accent-foreground flex items-center justify-center font-semibold text-sm shrink-0">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground truncate">{user?.name}</p>
              <p className="text-xs text-muted-foreground capitalize">
                {user?.role?.toLowerCase() ?? 'patient'}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            onClick={() => void handleLogout()}
          >
            <LogOut size={16} aria-hidden="true" />
            <span>Sign out</span>
          </Button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header
          className="sticky top-0 z-30 h-16 bg-card border-b border-border flex items-center justify-between px-4 lg:px-6 shrink-0"
          role="banner"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size={elderlyMode ? 'lg' : 'icon'}
              className="lg:hidden gap-2"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={drawerOpen}
            >
              {drawerOpen ? <X size={20} /> : <Menu size={20} />}
              {elderlyMode && <span>Menu</span>}
            </Button>

            <Link to="/dashboard" className="flex lg:hidden items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-[10px] bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                <Pill size={18} aria-hidden="true" />
              </div>
              <span className="font-bold text-base tracking-tight truncate">
                SmartPrescription
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle compact className="lg:hidden" />
            <NotificationBell />
            <Button
              variant="ghost"
              size={elderlyMode ? 'default' : 'icon'}
              onClick={() => void handleLogout()}
              aria-label="Sign out"
              title="Sign out"
              className="hidden sm:inline-flex gap-2"
            >
              <LogOut size={18} aria-hidden="true" />
              {elderlyMode && <span>Sign out</span>}
            </Button>
          </div>
        </header>

        {/* Tablet & Mobile Slide-over Drawer */}
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetContent side="left" className="w-[280px] p-0 flex flex-col bg-card">
            <SheetHeader className="h-16 px-4 flex flex-row items-center justify-between border-b border-border space-y-0">
              <SheetTitle className="flex items-center gap-2.5 text-base font-bold">
                <div className="w-8 h-8 rounded-[10px] bg-primary text-primary-foreground flex items-center justify-center">
                  <Pill size={18} aria-hidden="true" />
                </div>
                SmartPrescription
              </SheetTitle>
            </SheetHeader>
            <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Drawer navigation">
              {renderNavGroups(() => setDrawerOpen(false))}
            </nav>
            <div className="p-3 border-t border-border space-y-3">
              <ThemeToggle />
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                onClick={() => {
                  setDrawerOpen(false);
                  void handleLogout();
                }}
              >
                <LogOut size={16} aria-hidden="true" />
                <span>Sign out</span>
              </Button>
            </div>
          </SheetContent>
        </Sheet>

        {/* Main Content */}
        <main
          id="main-content"
          className="flex-1 w-full px-4 py-6 lg:px-8 lg:py-8 pb-24 md:pb-8"
          role="main"
          tabIndex={-1}
        >
          <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
            {children}
            <footer className="pt-6 border-t border-border">
              <MedicalDisclaimer compact />
            </footer>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Bar (< 768px): Today, Medicines, central Add, History, More */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-card border-t border-border px-2 pb-[env(safe-area-inset-bottom)]"
        role="navigation"
        aria-label="Mobile bottom navigation"
      >
        <div
          className={cn(
            'grid grid-cols-5 items-center',
            elderlyMode ? 'h-[72px]' : 'h-16'
          )}
        >
          <Link
            to="/dashboard"
            aria-current={isPathActive('/dashboard') ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-1 rounded-[10px] py-1.5 text-xs font-medium transition-colors duration-150',
              isPathActive('/dashboard')
                ? 'text-primary'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Home size={elderlyMode ? 22 : 20} aria-hidden="true" />
            <span>Today</span>
          </Link>

          <Link
            to="/medicines"
            aria-current={isPathActive('/medicines') ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-1 rounded-[10px] py-1.5 text-xs font-medium transition-colors duration-150',
              isPathActive('/medicines')
                ? 'text-primary'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Pill size={elderlyMode ? 22 : 20} aria-hidden="true" />
            <span>Medicines</span>
          </Link>

          <div className="flex items-center justify-center">
            <Link
              to="/medicines/new"
              aria-label="Add medicine"
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 rounded-[12px] bg-primary text-primary-foreground px-3 py-1.5 text-xs font-semibold hover:bg-primary/90 transition-colors duration-150',
                elderlyMode ? 'min-w-[56px] min-h-[56px]' : 'min-w-[52px] min-h-[46px]'
              )}
            >
              <Plus size={20} aria-hidden="true" />
              <span>Add</span>
            </Link>
          </div>

          <Link
            to="/history"
            aria-current={isPathActive('/history') ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-1 rounded-[10px] py-1.5 text-xs font-medium transition-colors duration-150',
              isPathActive('/history')
                ? 'text-primary'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <History size={elderlyMode ? 22 : 20} aria-hidden="true" />
            <span>History</span>
          </Link>

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-label="More navigation options"
            aria-expanded={moreOpen}
            className="flex flex-col items-center justify-center gap-1 rounded-[10px] py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors duration-150"
          >
            <MoreHorizontal size={elderlyMode ? 22 : 20} aria-hidden="true" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile "More" Sheet */}
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="max-h-[80vh] overflow-y-auto rounded-t-2xl bg-card">
          <SheetHeader className="pb-4 text-left">
            <SheetTitle>All sections</SheetTitle>
          </SheetHeader>
          <div className="grid grid-cols-2 gap-2 pb-4">
            {allNavItems.map((item) => {
              const Icon = item.icon;
              const active = isPathActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMoreOpen(false)}
                  className={cn(
                    'flex items-center gap-2.5 px-3 py-3 rounded-[10px] border text-sm font-medium transition-colors duration-150',
                    active
                      ? 'bg-accent text-accent-foreground border-primary/30'
                      : 'bg-background text-foreground border-border hover:bg-muted'
                  )}
                >
                  <Icon size={18} className={cn(active && 'text-primary')} aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
          <div className="space-y-3 pt-4 border-t border-border">
            <ThemeToggle />
            <Button
              variant="outline"
              className="w-full justify-center gap-2"
              onClick={() => {
                setMoreOpen(false);
                void handleLogout();
              }}
            >
              <LogOut size={16} aria-hidden="true" />
              <span>Sign out</span>
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
};
