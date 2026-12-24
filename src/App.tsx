import { useEffect, useState, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ThemeProvider } from '@/components/ThemeProvider';
import { useStore } from '@/store/useStore';
import { authService } from '@/services/api/auth-service';
import { PageTransition } from '@/components/ui/page-transition';
import { PageLoader } from '@/components/ui/loading-states';
import { initBrowserCompatibility } from '@/lib/browser-utils';

// Eager load critical pages (Landing, Login, Signup, ResetPassword)
import Landing from './pages/Landing';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ResetPassword from './pages/ResetPassword';

// Lazy load all other pages
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Medicines = lazy(() => import('./pages/Medicines'));
const MedicineEdit = lazy(() => import('./pages/MedicineEdit'));
const History = lazy(() => import('./pages/History'));
const Settings = lazy(() => import('./pages/Settings'));
const Prescriptions = lazy(() => import('./pages/Prescriptions'));
const PrescriptionUpload = lazy(() => import('./pages/PrescriptionUpload'));
const Caregiver = lazy(() => import('./pages/Caregiver'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Orders = lazy(() => import('./pages/Orders'));
const Integrations = lazy(() => import('./pages/Integrations'));
const OrdersStore = lazy(() => import('./pages/OrdersStore'));
const VideoConsultation = lazy(() => import('./pages/VideoConsultation'));
const PrescriptionVoice = lazy(() => import('./pages/PrescriptionVoice'));
const ChronicDiseases = lazy(() => import('./pages/ChronicDiseases'));

const queryClient = new QueryClient();

const AuthLoading = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="text-center">
      <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
      <p className="text-muted-foreground">Loading...</p>
    </div>
  </div>
);

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const isAuthenticated = useStore((state) => state.isAuthenticated);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <PageTransition>
      <Suspense fallback={<PageLoader />}>
        {children}
      </Suspense>
    </PageTransition>
  );
};

const PublicRoute = ({
  children,
  isLanding = false,
}: {
  children: React.ReactNode;
  isLanding?: boolean;
}) => {
  const isAuthenticated = useStore((state) => state.isAuthenticated);

  if (isLanding) {
    return (
      <PageTransition>
        <Suspense fallback={<PageLoader />}>
          {children}
        </Suspense>
      </PageTransition>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <PageTransition>
      <Suspense fallback={<PageLoader />}>
        {children}
      </Suspense>
    </PageTransition>
  );
};

const App = () => {
  const elderlyMode = useStore((state) => state.elderlyMode);
  const login = useStore((state) => state.login);
  const clearSessionState = useStore((state) => state.clearSessionState);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    initBrowserCompatibility();
  }, []);

  useEffect(() => {
    let mounted = true;

    const restoreSession = async () => {
      try {
        const session = await authService.getSession();
        if (session?.user && mounted) {
          const { user } = await authService.getCurrentUser();
          if (mounted) {
            await login(user);
          }
        }
      } catch (error) {
        console.error('Failed to restore Supabase session:', error);
        if (mounted) {
          clearSessionState();
        }
      } finally {
        if (mounted) {
          setAuthChecked(true);
        }
      }
    };

    void restoreSession();

    const {
      data: { subscription },
    } = authService.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === 'SIGNED_OUT' || !session) {
        clearSessionState();
        return;
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        void (async () => {
          try {
            const currentUserId = useStore.getState().user?.id;
            if (event === 'TOKEN_REFRESHED' && currentUserId === session.user.id) {
              return;
            }
            const { user } = await authService.getCurrentUser();
            if (mounted) {
              await login(user);
            }
          } catch (error) {
            console.error('Auth state sync error:', error);
          }
        })();
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [login, clearSessionState]);

  if (!authChecked) {
    return <AuthLoading />;
  }

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <div className={elderlyMode ? 'elderly-mode min-h-screen bg-background text-foreground' : 'min-h-screen bg-background text-foreground'}>
            <Toaster />
            <Sonner position="top-center" />
            <BrowserRouter>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<PublicRoute isLanding><Landing /></PublicRoute>} />
              <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
              <Route path="/signup" element={<PublicRoute><Signup /></PublicRoute>} />
              <Route path="/reset-password" element={<ResetPassword />} />

              {/* Protected routes */}
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/medicines" element={<ProtectedRoute><Medicines /></ProtectedRoute>} />
              <Route path="/medicines/new" element={<ProtectedRoute><MedicineEdit /></ProtectedRoute>} />
              <Route path="/medicines/:id/edit" element={<ProtectedRoute><MedicineEdit /></ProtectedRoute>} />
              <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
              <Route path="/prescriptions" element={<ProtectedRoute><Prescriptions /></ProtectedRoute>} />
              <Route path="/prescriptions/upload" element={<ProtectedRoute><PrescriptionUpload /></ProtectedRoute>} />
              <Route path="/caregiver" element={<ProtectedRoute><Caregiver /></ProtectedRoute>} />
              <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
              <Route path="/orders-store" element={<ProtectedRoute><OrdersStore /></ProtectedRoute>} />
              <Route path="/video-consultation" element={<ProtectedRoute><VideoConsultation /></ProtectedRoute>} />
              <Route path="/prescription-voice" element={<ProtectedRoute><PrescriptionVoice /></ProtectedRoute>} />
              <Route path="/integrations" element={<ProtectedRoute><Integrations /></ProtectedRoute>} />
              <Route path="/chronic-diseases" element={<ProtectedRoute><ChronicDiseases /></ProtectedRoute>} />

              {/* Catch-all */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </div>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
  );
};

export default App;
