import * as React from 'react';
import { cn } from '@/lib/utils';

export type StatusKind =
  | 'present'
  | 'late'
  | 'absent'
  | 'excused'
  | 'open'
  | 'closed'
  | 'scheduled'
  | 'adhoc';

const STATUS_CLASSES: Record<StatusKind, string> = {
  present: 'bg-statusPresentBg text-statusPresent border-green-200',
  late: 'bg-statusLateBg text-statusLate border-amber-200',
  absent: 'bg-statusAbsentBg text-statusAbsent border-red-200',
  excused: 'bg-statusExcusedBg text-statusExcused border-blue-200',
  open: 'bg-statusPresentBg text-statusPresent border-green-200',
  closed: 'bg-slate-100 text-textMuted border-slate-200',
  scheduled: 'bg-slate-100 text-gisNavy border-slate-200',
  adhoc: 'bg-gisGoldLight text-gisNavy border-gisGold',
};

const STATUS_LABELS: Record<StatusKind, string> = {
  present: 'Present',
  late: 'Late',
  absent: 'Absent',
  excused: 'Excused',
  open: 'Open',
  closed: 'Closed',
  scheduled: 'Scheduled',
  adhoc: 'Ad-Hoc',
};

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const key = (status.toLowerCase() as StatusKind) in STATUS_CLASSES
    ? (status.toLowerCase() as StatusKind)
    : 'scheduled';

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize',
        STATUS_CLASSES[key],
        className
      )}
    >
      {STATUS_LABELS[key] || status}
    </span>
  );
}
