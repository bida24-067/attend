"use client";

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ToggleProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  pressed?: boolean;
  variant?: 'default' | 'outline' | 'secondary';
}

export function Toggle({
  className,
  pressed = false,
  variant = 'outline',
  type = 'button',
  ...props
}: ToggleProps) {
  const styles = pressed
    ? 'bg-gisNavy text-white border-gisNavy'
    : variant === 'secondary'
      ? 'bg-gisGoldLight text-gisNavy border-gisGold'
      : 'bg-white text-textPrimary border-borderSubtle hover:bg-slate-50';

  return (
    <button
      type={type}
      aria-pressed={pressed}
      className={cn(
        'inline-flex items-center justify-center rounded-md border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gisNavy',
        styles,
        className
      )}
      {...props}
    />
  );
}
