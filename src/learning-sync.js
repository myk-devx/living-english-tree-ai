import { normalizeDays } from './learning-days.js';

export function learningSnapshot(value) {
  const state = value && typeof value === 'object' ? value : {};
  const q = state.quiz && typeof state.quiz === 'object' ? state.quiz : {};
  const quiz = {
    week: typeof q.week === 'string' ? q.week : '',
    questions: Array.isArray(q.questions) ? q.questions.slice(0, 5) : [],
    index: Number.isInteger(q.index) ? q.index : 0,
    correct: Number.isFinite(q.correct) ? q.correct : 0,
    answered: q.answered === true,
    finished: q.finished === true,
    selected: Number.isInteger(q.selected) ? q.selected : null
  };
  if (q.unrecorded === true) quiz.unrecorded = true;
  return {
    accepted: Array.isArray(state.accepted) ? [...state.accepted] : [],
    streakDays: normalizeDays(state.streakDays),
    health: Number.isFinite(state.health) ? state.health : 100,
    lastWateredWeek: typeof state.lastWateredWeek === 'string' ? state.lastWateredWeek : '',
    lastDecayWeek: typeof state.lastDecayWeek === 'string' ? state.lastDecayWeek : '',
    resetMarker: typeof state.resetMarker === 'string' ? state.resetMarker : '',
    quiz
  };
}

export function sameLearningProgress(a, b) {
  return JSON.stringify(learningSnapshot(a)) === JSON.stringify(learningSnapshot(b));
}

export function mergeLearningProgress(base, local, remote) {
  const l = learningSnapshot(local), r = learningSnapshot(remote);
  if (sameLearningProgress(l, r)) return { state: r };
  if (!base) return { conflict: true };
  const b = learningSnapshot(base);
  if (sameLearningProgress(l, b)) return { state: r };
  if (sameLearningProgress(r, b)) return { state: l };
  if (l.resetMarker !== r.resetMarker) return { conflict: true };

  const accepted = [], seen = new Set();
  for (const entry of [...r.accepted, ...l.accepted]) {
    const key = entry.toLocaleLowerCase('en-US');
    if (!seen.has(key)) { seen.add(key); accepted.push(entry); }
  }
  if (accepted.length > 1000) return { conflict: true };

  const laterDecay = l.lastDecayWeek > r.lastDecayWeek ? l : r;
  const health = l.lastDecayWeek === r.lastDecayWeek ? Math.max(l.health, r.health) : laterDecay.health;
  const rank = q => (q.finished ? 100 : 0) + q.index * 3 + (q.answered ? 1 : 0);
  const quiz = l.quiz.week !== r.quiz.week
    ? (l.quiz.week > r.quiz.week ? l.quiz : r.quiz)
    : (rank(l.quiz) > rank(r.quiz) ? l.quiz : r.quiz);
  return { state: {
    accepted,
    streakDays: normalizeDays([...l.streakDays, ...r.streakDays]),
    health,
    lastWateredWeek: l.lastWateredWeek > r.lastWateredWeek ? l.lastWateredWeek : r.lastWateredWeek,
    lastDecayWeek: laterDecay.lastDecayWeek,
    resetMarker: l.resetMarker,
    quiz: { ...quiz, questions: [...quiz.questions] }
  } };
}

export function mergeProfileNickname(base, local, remote) {
  if (local === remote) return { value: remote };
  if (base == null) return { conflict: true };
  if (local === base) return { value: remote };
  if (remote === base) return { value: local };
  return { conflict: true };
}
