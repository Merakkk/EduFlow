/**
 * Indonesian date helpers using local calendar arithmetic (no UTC midnight drift).
 */

const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const;
const DAY_SHORT_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;
const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
] as const;
const MONTH_SHORT_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des',
] as const;

export function parseLocalDate(dateStr: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    return new Date(year, month, day, 0, 0, 0, 0);
  }
  const fallback = new Date(dateStr);
  if (Number.isNaN(fallback.getTime())) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  }
  return new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate(), 0, 0, 0, 0);
}

export function toDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateString(): string {
  return toDateString(new Date());
}

export function addDays(dateStr: string, days: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return toDateString(d);
}

export function getDayDifference(targetDateStr: string, baseDateStr: string): number {
  const target = parseLocalDate(targetDateStr);
  const base = parseLocalDate(baseDateStr);
  const diffMs = target.getTime() - base.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function getIndonesianDayName(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  return DAY_NAMES[date.getDay()];
}

export function formatIndonesianDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = parseLocalDate(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return `${DAY_NAMES[date.getDay()]}, ${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatIndonesianShortDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = parseLocalDate(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return `${date.getDate()} ${MONTH_SHORT_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatIndonesianDayMonth(dateStr: string): string {
  if (!dateStr) return '';
  const date = parseLocalDate(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return `${date.getDate()} ${MONTH_SHORT_NAMES[date.getMonth()]}`;
}

export function formatIndonesianMonthYear(dateStr: string): string {
  if (!dateStr) return '';
  const date = parseLocalDate(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return `${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

export interface WeekDayInfo {
  dateStr: string;
  dayShort: string;
  dayFull: string;
  dayNum: number;
  isToday: boolean;
}

/**
 * Returns Monday–Sunday week containing anchorDateStr.
 */
export function getWeekDates(anchorDateStr: string, todayStr: string = anchorDateStr): WeekDayInfo[] {
  const anchor = parseLocalDate(anchorDateStr);
  const dayOfWeek = anchor.getDay(); // 0 = Sunday, 1 = Monday, ...
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + diffToMonday);

  return Array.from({ length: 7 }, (_, i) => {
    const current = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    const dateStr = toDateString(current);
    const dow = current.getDay();
    return {
      dateStr,
      dayShort: DAY_SHORT_NAMES[dow],
      dayFull: DAY_NAMES[dow],
      dayNum: current.getDate(),
      isToday: dateStr === todayStr,
    };
  });
}

export interface DeadlineAlert {
  type: 'danger' | 'warning' | 'info';
  text: string;
  shortText: string;
  days: number;
}

export function getDeadlineAlert(
  deadlineStr: string,
  todayStr: string,
  status: string,
): DeadlineAlert | null {
  if (status === 'Selesai') return null;

  const diff = getDayDifference(deadlineStr, todayStr);

  if (diff < 0) {
    const overdue = Math.abs(diff);
    return {
      type: 'danger',
      text: `Terlambat ${overdue} hari`,
      shortText: `Terlambat ${overdue} hari`,
      days: diff,
    };
  }
  if (diff === 0) {
    return {
      type: 'danger',
      text: 'Hari ini',
      shortText: 'Hari ini',
      days: 0,
    };
  }
  if (diff === 1) {
    return {
      type: 'danger',
      text: 'Besok (H-1)',
      shortText: 'Besok',
      days: 1,
    };
  }
  if (diff <= 3) {
    return {
      type: 'warning',
      text: `${diff} hari lagi (H-${diff})`,
      shortText: `${diff} hari lagi`,
      days: diff,
    };
  }
  if (diff <= 7) {
    return {
      type: 'info',
      text: `${diff} hari lagi`,
      shortText: `${diff} hari lagi`,
      days: diff,
    };
  }

  return null;
}
