import * as React from 'react';
import { cn } from '@/lib/utils';

export interface GisCrestProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  tone?: 'dark' | 'light';
  subtitle?: string;
  className?: string;
}

const SIZE_MAP = {
  sm: 36,
  md: 48,
  lg: 64,
};

export function GisCrest({
  size = 'md',
  showText = true,
  tone = 'dark',
  subtitle = 'High School Attendance & Notice Portal',
  className,
}: GisCrestProps) {
  const px = SIZE_MAP[size];
  const isLight = tone === 'light';

  return (
    <div className={cn('inline-flex items-center gap-3', className)}>
      <svg
        width={px}
        height={px}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Gaborone International School Crest"
        className="shrink-0"
      >
        {/* Outer Shield Outline (#0F2557 fill with #FABC03 double border) */}
        <path
          d="M10 8H54V31C54 45.5 43.5 54.5 32 59C20.5 54.5 10 45.5 10 31V8Z"
          fill="#0F2557"
          stroke="#FABC03"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M14 11.5H50V30.5C50 42.6 41.4 50.3 32 54.4C22.6 50.3 14 42.6 14 30.5V11.5Z"
          stroke="#FABC03"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />

        {/* Torch & Flame at top center (#FABC03) */}
        <path
          d="M32 13.5C33.8 15.6 34.4 17.3 33.4 18.8C32.9 19.5 32.3 19.9 32 20.1C31.7 19.9 31.1 19.5 30.6 18.8C29.6 17.3 30.2 15.6 32 13.5Z"
          fill="#FABC03"
        />
        <rect x="30.2" y="20.8" width="3.6" height="2" rx="0.5" fill="#FABC03" />
        <path d="M31.1 22.8H32.9L32.5 29H31.5L31.1 22.8Z" fill="#FABC03" />

        {/* Quadrant divider */}
        <line x1="16" y1="32" x2="48" y2="32" stroke="#FABC03" strokeWidth="1" strokeOpacity="0.6" />

        {/* Open Book in upper-left quadrant (#FFFFFF) */}
        <path
          d="M18 22.5C20 21.8 22.2 22 23.8 23V30C22.2 29.2 20 29 18 29.6V22.5Z"
          fill="#FFFFFF"
        />
        <path
          d="M29.6 22.5C27.6 21.8 25.4 22 23.8 23V30C25.4 29.2 27.6 29 29.6 29.6V22.5Z"
          fill="#FFFFFF"
          fillOpacity="0.9"
        />

        {/* Classical Pillar in upper-right quadrant (#FFFFFF) */}
        <rect x="37" y="21.5" width="9" height="1.6" rx="0.4" fill="#FFFFFF" />
        <rect x="38.2" y="23.5" width="1.6" height="4.8" fill="#FFFFFF" />
        <rect x="40.7" y="23.5" width="1.6" height="4.8" fill="#FFFFFF" />
        <rect x="43.2" y="23.5" width="1.6" height="4.8" fill="#FFFFFF" />
        <rect x="36.8" y="28.6" width="9.4" height="1.7" rx="0.4" fill="#FFFFFF" />

        {/* Wave Lines across lower base (#FABC03) */}
        <path
          d="M21 37.5C23.5 35.8 26 35.8 28.5 37.5C31 39.2 33 39.2 35.5 37.5C38 35.8 40.5 35.8 43 37.5"
          stroke="#FABC03"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M23 41.5C25.2 40 27.3 40 29.5 41.5C31.7 43 32.3 43 34.5 41.5C36.7 40 38.8 40 41 41.5"
          stroke="#FABC03"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Laurel Wreath along lower base (#FABC03) */}
        <path
          d="M19 36C19.5 42.5 24 47.5 30 49.2"
          stroke="#FABC03"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M45 36C44.5 42.5 40 47.5 34 49.2"
          stroke="#FABC03"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="32" cy="49.5" r="1.4" fill="#FABC03" />
      </svg>

      {showText && (
        <div className="leading-tight">
          <div
            className={cn(
              'font-bold uppercase tracking-wide',
              size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-base' : 'text-sm',
              isLight ? 'text-white' : 'text-gisNavy'
            )}
          >
            Gaborone International School
          </div>
          <div
            className={cn(
              'font-medium',
              size === 'sm' ? 'text-[11px]' : 'text-xs',
              isLight ? 'text-gisGold' : 'text-textMuted'
            )}
          >
            {subtitle}
          </div>
        </div>
      )}
    </div>
  );
}
