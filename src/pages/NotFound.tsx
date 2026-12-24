import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Home } from 'lucide-react';

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error('404 Error: User attempted to access non-existent route:', location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="text-center space-y-4 max-w-md rounded-2xl border border-border bg-card p-8">
        <p className="text-sm font-semibold text-primary tabular-nums">404</p>
        <h1 className="text-2xl font-bold text-foreground">Page not found</h1>
        <p className="text-sm text-muted-foreground">
          The page you tried to open doesn’t exist or may have moved.
        </p>
        <Link to="/">
          <Button className="gap-2">
            <Home size={16} aria-hidden="true" />
            Return home
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
