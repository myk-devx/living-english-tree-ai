const MAX_STREAK_DAYS = 90;

function dateParts(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return [year, month, day];
}

export function isDateKey(value) {
  return Boolean(dateParts(value));
}

export function shiftDay(day, amount) {
  const parts = dateParts(day);
  if (!parts || !Number.isInteger(amount)) return '';
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + amount));
  return String(date.getUTCFullYear()).padStart(4, '0') + '-' +
    String(date.getUTCMonth() + 1).padStart(2, '0') + '-' +
    String(date.getUTCDate()).padStart(2, '0');
}

export function normalizeDays(days) {
  return [...new Set((Array.isArray(days) ? days : []).filter(isDateKey))].sort().slice(-MAX_STREAK_DAYS);
}

export function recordDay(days, today) {
  return normalizeDays(isDateKey(today) ? [...normalizeDays(days), today] : days);
}

export function streakFromDays(days, today) {
  if (!isDateKey(today)) return 0;
  const recorded = new Set(normalizeDays(days));
  let cursor = recorded.has(today) ? today : shiftDay(today, -1);
  let count = 0;
  while (recorded.has(cursor) && count < MAX_STREAK_DAYS) {
    count++;
    cursor = shiftDay(cursor, -1);
  }
  return count;
}
