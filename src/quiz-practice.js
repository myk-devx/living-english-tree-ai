import { isDateKey } from './learning-days.js';

export function normalizeQuizPractice(value, bankSize = 40) {
  const result = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return result;
  for (const [key, day] of Object.entries(value)) {
    const index = Number(key);
    if (/^(0|[1-9]\d*)$/.test(key) && Number.isInteger(index) && index < bankSize && isDateKey(day)) {
      result[key] = day;
    }
  }
  return result;
}

export function recordQuizPractice(value, index, day, bankSize = 40) {
  const result = normalizeQuizPractice(value, bankSize);
  if (Number.isInteger(index) && index >= 0 && index < bankSize && isDateKey(day)) {
    const key = String(index);
    if (!result[key] || day > result[key]) result[key] = day;
  }
  return result;
}

export function quizLeafHealth(day, today) {
  if (!isDateKey(day) || !isDateKey(today)) return 0;
  const elapsed = Math.max(0, (Date.parse(today + 'T00:00:00Z') - Date.parse(day + 'T00:00:00Z')) / 86400000);
  return Math.max(0, 100 - Math.floor(elapsed / 7) * 12);
}
