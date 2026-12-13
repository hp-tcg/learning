import type { QuizProgress } from '../types/quiz';

const STORAGE_KEY = 'hp-tcg-quiz-progress-v1';

const DEFAULT_PROGRESS: QuizProgress = {
  records: {},
  totalAnswered: 0,
  totalCorrect: 0,
  bestStreak: 0,
};

export function loadProgress(): QuizProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, records: {} };
    const parsed = JSON.parse(raw) as Partial<QuizProgress>;
    return {
      records: parsed.records ?? {},
      totalAnswered: parsed.totalAnswered ?? 0,
      totalCorrect: parsed.totalCorrect ?? 0,
      bestStreak: parsed.bestStreak ?? 0,
    };
  } catch {
    return { ...DEFAULT_PROGRESS, records: {} };
  }
}

export function saveProgress(progress: QuizProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors in private browsing mode
  }
}

export function recordQuizResult(
  progress: QuizProgress,
  cardNumber: string,
  isCorrect: boolean,
  currentStreak: number,
): QuizProgress {
  const prev = progress.records[cardNumber] ?? {
    wrongCount: 0,
    correctCount: 0,
    lastAnsweredAt: 0,
  };

  const updated: QuizProgress = {
    records: {
      ...progress.records,
      [cardNumber]: {
        wrongCount: prev.wrongCount + (isCorrect ? 0 : 1),
        correctCount: prev.correctCount + (isCorrect ? 1 : 0),
        lastAnsweredAt: Date.now(),
      },
    },
    totalAnswered: progress.totalAnswered + 1,
    totalCorrect: progress.totalCorrect + (isCorrect ? 1 : 0),
    bestStreak: Math.max(progress.bestStreak, currentStreak),
  };

  saveProgress(updated);
  return updated;
}

export function clearProgress(): QuizProgress {
  const fresh: QuizProgress = { records: {}, totalAnswered: 0, totalCorrect: 0, bestStreak: 0 };
  saveProgress(fresh);
  return fresh;
}

export function getWeakCardNumbers(progress: QuizProgress): Set<string> {
  const weak = new Set<string>();
  for (const [cardNumber, rec] of Object.entries(progress.records)) {
    if (rec.wrongCount > 0 && rec.wrongCount >= rec.correctCount) {
      weak.add(cardNumber);
    }
  }
  return weak;
}
