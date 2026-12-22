import { historyLimit, initialState, formatAnswer } from './calculator';

const key = 'calcxg.settings.v1';
const maxSavedCharacters = 8192;
const initialHistoryWindow = historyLimit * 2;
const resultPattern = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i;
const validAngle = value => value === 'RAD' || value === 'DEG';

export function restoreCalculator() {
  try {
    const raw = window.localStorage.getItem(key);
    // The application's own payload is much smaller; ignore oversized legacy/tampered values.
    if (!raw || raw.length > maxSavedCharacters) return initialState;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1) return initialState;
    const history = Array.isArray(parsed.history) ? parsed.history.slice(0, initialHistoryWindow).filter(entry =>
      entry && typeof entry.expression === 'string' && entry.expression.length > 0 &&
      entry.expression.length <= 160 && typeof entry.result === 'string' &&
      entry.result.length <= 32 && resultPattern.test(entry.result) && Number.isFinite(Number(entry.result)) && validAngle(entry.angle)
    ).slice(0, historyLimit).map(entry => {
      const { expression, result, angle, precise } = entry;
      return Number.isFinite(precise) && formatAnswer(precise) === result
        ? { expression, result, angle, precise } : { expression, result, angle };
    }) : [];
    return { ...initialState, history, angle: validAngle(parsed.angle) ? parsed.angle : initialState.angle };
  } catch {
    return initialState;
  }
}

export function saveCalculator(history, angle) {
  try {
    window.localStorage.setItem(key, JSON.stringify({ version: 1, history, angle }));
  } catch {
    // Storage may be disabled or full; the current page still works.
  }
}
