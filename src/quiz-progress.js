const QUIZ_BANK_SIZE = 40;

export function normalizeQuizProgress(value) {
  const input = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const questions = [];
  if (Array.isArray(input.questions)) {
    for (const question of input.questions) {
      if (Number.isInteger(question) && question >= 0 && question < QUIZ_BANK_SIZE && !questions.includes(question)) {
        questions.push(question);
      }
      if (questions.length === 5) break;
    }
  }
  const index = Number.isInteger(input.index) ? Math.max(0, Math.min(4, input.index)) : 0;
  const correct = Number.isFinite(input.correct) ? Math.max(0, Math.min(5, Math.round(input.correct))) : 0;
  const selected = Number.isInteger(input.selected) && input.selected >= 0 && input.selected < 4 ? input.selected : null;
  const finished = input.finished === true;
  const unrecorded = !finished && (input.unrecorded === true || (input.answered === true && selected === null));
  const answered = input.answered === true && selected !== null && !unrecorded;
  return {
    week: typeof input.week === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.week) ? input.week : '',
    questions,
    index,
    correct: unrecorded ? Math.min(correct, index) : correct,
    answered,
    finished,
    selected: answered ? selected : null,
    ...(unrecorded ? { unrecorded: true } : {})
  };
}
