const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTodayLocalKey(): string {
  return toLocalDateKey(new Date());
}

export function parseLocalDateKey(key: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) {
    return new Date(NaN);
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(year, month, day, 0, 0, 0, 0);
}

export function addDaysToKey(key: string, deltaDays: number): string {
  const d = parseLocalDateKey(key);
  d.setDate(d.getDate() + deltaDays);
  return toLocalDateKey(d);
}

export function diffDaysLocal(fromKey: string, toKey: string): number {
  const a = parseLocalDateKey(fromKey);
  const b = parseLocalDateKey(toKey);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) {
    return NaN;
  }
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86400000);
}

export function formatShortDate(key: string): string {
  const d = parseLocalDateKey(key);
  if (Number.isNaN(d.getTime())) return key;
  return `${WEEKDAY_SHORT[d.getDay()]}, ${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;
}

export function formatLocalTimeLabel(date: Date = new Date()): string {
  const dateKey = toLocalDateKey(date);
  let hours = date.getHours();
  const mins = String(date.getMinutes()).padStart(2, "0");
  const period = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${formatShortDate(dateKey)}, ${hours}:${mins} ${period}`;
}

export function isValidExamDateRange(examDateKey: string): {
  valid: boolean;
  error?: string;
} {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(examDateKey)) {
    return { valid: false, error: "Please choose a valid exam date." };
  }
  const parsed = parseLocalDateKey(examDateKey);
  if (Number.isNaN(parsed.getTime()) || toLocalDateKey(parsed) !== examDateKey) {
    return { valid: false, error: "Please choose a valid exam date." };
  }
  const todayKey = getTodayLocalKey();
  const days = diffDaysLocal(todayKey, examDateKey);
  if (days < 1) {
    return {
      valid: false,
      error: "Exam date must be from tomorrow onwards.",
    };
  }
  if (days > 90) {
    return {
      valid: false,
      error: "Exam date must be within 90 days from today.",
    };
  }
  return { valid: true };
}
