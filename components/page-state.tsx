"use client";

import * as React from 'react';
import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export function PageLoadingBuffer({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 p-8 text-center">
      <Loader2 className="h-7 w-7 animate-spin text-gisNavy" />
      <p className="text-sm font-medium text-textMuted">{label}</p>
    </div>
  );
}

export function PageErrorFallback({
  message = 'Something went wrong while loading this page.',
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  React.useEffect(() => {
    fetch('/api/errors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        path: typeof window !== 'undefined' ? window.location.pathname : '/',
        message,
        source: 'page-fallback',
      }),
    }).catch(() => {});
  }, [message]);

  return (
    <div className="flex min-h-[320px] items-center justify-center p-6">
      <Card className="w-full max-w-md border-red-200 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <h2 className="text-lg font-bold text-textPrimary">Unable to Load Page</h2>
        <p className="mt-1.5 text-sm text-textMuted">{message}</p>
        <p className="mt-2 text-xs text-textMuted">
          This error has been automatically logged for review.
        </p>
        {onRetry && (
          <Button onClick={onRetry} className="mt-4">
            <RefreshCw className="h-4 w-4" />
            Try Again
          </Button>
        )}
      </Card>
    </div>
  );
}
