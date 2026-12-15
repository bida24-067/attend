"use client";

import * as React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    fetch('/api/errors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        path: typeof window !== 'undefined' ? window.location.pathname : '/',
        message: error.message || 'Unhandled application error',
        stack: error.stack || null,
        source: 'error-boundary',
      }),
    }).catch(() => {});
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
      <Card className="w-full max-w-md border-red-200 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-textPrimary">Something Went Wrong</h1>
        <p className="mt-2 text-sm text-textMuted">
          {error.message || 'An unexpected error occurred while loading this page.'}
        </p>
        <p className="mt-2 text-xs text-textMuted">
          This error has been automatically logged for our team.
        </p>
        <Button onClick={reset} className="mt-5">
          <RefreshCw className="h-4 w-4" />
          Try Again
        </Button>
      </Card>
    </div>
  );
}
