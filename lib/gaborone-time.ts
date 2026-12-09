export const GABORONE_TZ = 'Africa/Gaborone';

export interface GaboroneClockInfo {
  dayOfWeek: number; // 1 = Mon .. 7 = Sun
  dayName: string;
  timeHHMM: string;
  dateISO: string;
}

const DAY_NAMES: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

export function getGaboroneNow(date = new Date()): GaboroneClockInfo {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: GABORONE_TZ,
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || '';
  const weekday = get('weekday');
  const dayOfWeek = DAY_NAMES[weekday] || 1;
  const hour = get('hour') === '24' ? '00' : get('hour');
  const minute = get('minute');

  return {
    dayOfWeek,
    dayName: weekday,
    timeHHMM: `${hour}:${minute}`,
    dateISO: `${get('year')}-${get('month')}-${get('day')}`,
  };
}

export function isTimeWithinSlot(currentHHMM: string, start: string, end: string): boolean {
  return currentHHMM >= start && currentHHMM <= end;
}
