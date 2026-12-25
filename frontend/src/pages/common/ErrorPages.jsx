import { Link } from 'react-router-dom';
import { ShieldAlert, FileQuestion, AlertTriangle } from 'lucide-react';
import { Button } from '../../components/ui/Button';

export function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-ivory flex flex-col items-center justify-center p-6 text-center">
      <div className="h-14 w-14 rounded-2xl bg-peach flex items-center justify-center mb-4">
        <ShieldAlert className="h-7 w-7 text-charcoal" />
      </div>
      <h1 className="font-serif text-3xl font-semibold">Access Restricted</h1>
      <p className="text-sm text-muted max-w-md mt-2">
        You do not have permission to view this page. Please sign in with an authorized role.
      </p>
      <Link to="/" className="mt-6">
        <Button>Return Home</Button>
      </Link>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-ivory flex flex-col items-center justify-center p-6 text-center">
      <div className="h-14 w-14 rounded-2xl bg-lavender flex items-center justify-center mb-4">
        <FileQuestion className="h-7 w-7 text-charcoal" />
      </div>
      <h1 className="font-serif text-3xl font-semibold">Page Not Found</h1>
      <p className="text-sm text-muted max-w-md mt-2">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link to="/" className="mt-6">
        <Button>Return Home</Button>
      </Link>
    </div>
  );
}

export function ErrorPage() {
  return (
    <div className="min-h-screen bg-ivory flex flex-col items-center justify-center p-6 text-center">
      <div className="h-14 w-14 rounded-2xl bg-butter flex items-center justify-center mb-4">
        <AlertTriangle className="h-7 w-7 text-charcoal" />
      </div>
      <h1 className="font-serif text-3xl font-semibold">Something went wrong</h1>
      <p className="text-sm text-muted max-w-md mt-2">
        An unexpected error occurred. Please refresh the page or return to your dashboard.
      </p>
      <Link to="/" className="mt-6">
        <Button>Return Home</Button>
      </Link>
    </div>
  );
}
