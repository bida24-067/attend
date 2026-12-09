"use client";

import * as React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  label?: string;
}

export function Checkbox({
  checked = false,
  onCheckedChange,
  label,
  className,
  id,
  ...props
}: CheckboxProps) {
  const generatedId = React.useId();
  const inputId = id || generatedId;

  return (
    <label
      htmlFor={inputId}
      className={cn('inline-flex items-center gap-2 cursor-pointer select-none', className)}
    >
      <span className="relative inline-flex h-4 w-4 items-center justify-center">
        <input
          id={inputId}
          type="checkbox"
          checked={checked}
          onChange={(e) => onCheckedChange?.(e.target.checked)}
          className="peer sr-only"
          {...props}
        />
        <span
          className={cn(
            'flex h-4 w-4 items-center justify-center rounded border transition-colors',
            checked
              ? 'border-gisNavy bg-gisNavy text-white'
              : 'border-slate-300 bg-white peer-focus-visible:ring-2 peer-focus-visible:ring-gisNavy peer-focus-visible:ring-offset-1'
          )}
        >
          {checked && <Check className="h-3 w-3 stroke-[3]" />}
        </span>
      </span>
      {label && <span className="text-sm text-textPrimary">{label}</span>}
    </label>
  );
}
