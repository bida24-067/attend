"use client";

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

export function Button({
  className,
  variant = 'default',
  size = 'default',
  type = 'button',
  ...props
}: ButtonProps) {
  const variants = {
    default: 'bg-gisNavy text-white hover:bg-gisNavyDark',
    destructive: 'bg-statusAbsent text-white hover:bg-red-700',
    outline: 'border border-borderSubtle bg-white text-textPrimary hover:bg-slate-50',
    secondary: 'bg-gisGold text-gisNavy font-semibold hover:bg-gisGoldDark',
    ghost: 'text-textMuted hover:bg-slate-100 hover:text-textPrimary',
  };

  const sizes = {
    default: 'h-10 px-4 py-2 text-sm',
    sm: 'h-8 px-3 text-xs',
    lg: 'h-11 px-6 text-base',
    icon: 'h-9 w-9 p-0',
  };

  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gisNavy focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}
