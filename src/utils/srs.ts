import type { CardProgress, CardStatus, Rating } from '../types';

export const DAY_MS = 24 * 60 * 60 * 1000;
export const MINUTE_MS = 60 * 1000;

export const INITIAL_EASE = 2.5;
export const MIN_EASE = 1.3;
export const MASTERY_INTERVAL_DAYS = 7;

export function createInitialProgress(cardId: string, now = Date.now()): CardProgress {
  return {
    cardId,
    reps: 0,
    intervalDays: 0,
    easeFactor: INITIAL_EASE,
    lapses: 0,
    dueAt: now,
  };
}

/**
 * SM-2 inspired spaced repetition scheduler tuned for colloquium preparation.
 * Ratings: 1 = Снова, 2 = Трудно, 3 = Хорошо, 4 = Легко.
 */
export function scheduleReview(
  existing: CardProgress | undefined,
  cardId: string,
  rating: Rating,
  now = Date.now()
): CardProgress {
  const prev = existing ?? createInitialProgress(cardId, now);
  let { reps, intervalDays, easeFactor, lapses } = prev;

  if (rating === 1) {
    // Again: reset streak, review in 10 minutes
    reps = 0;
    lapses += 1;
    intervalDays = 0;
    easeFactor = Math.max(MIN_EASE, round2(easeFactor - 0.2));
    return {
      cardId,
      reps,
      intervalDays,
      easeFactor,
      lapses,
      dueAt: now + 10 * MINUTE_MS,
      lastReviewedAt: now,
      lastRating: rating,
    };
  }

  if (rating === 2) {
    // Hard
    easeFactor = Math.max(MIN_EASE, round2(easeFactor - 0.15));
    if (reps === 0) {
      intervalDays = 0.5; // 12 hours
      reps = 1;
    } else if (reps === 1) {
      intervalDays = 1;
      reps = 2;
    } else {
      intervalDays = Math.max(1, Math.round(intervalDays * 1.2));
      reps += 1;
    }
  } else if (rating === 3) {
    // Good
    if (reps === 0) {
      intervalDays = 1;
    } else if (reps === 1) {
      intervalDays = 3;
    } else {
      intervalDays = Math.max(1, Math.round(intervalDays * easeFactor));
    }
    reps += 1;
  } else {
    // Easy (rating === 4)
    easeFactor = round2(easeFactor + 0.15);
    if (reps === 0) {
      intervalDays = 3;
    } else if (reps === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.max(2, Math.round(intervalDays * easeFactor * 1.3));
    }
    reps += 1;
  }

  return {
    cardId,
    reps,
    intervalDays,
    easeFactor,
    lapses,
    dueAt: now + intervalDays * DAY_MS,
    lastReviewedAt: now,
    lastRating: rating,
  };
}

export function formatIntervalLabel(
  existing: CardProgress | undefined,
  cardId: string,
  rating: Rating
): string {
  const next = scheduleReview(existing, cardId, rating, 0);
  if (next.intervalDays === 0) {
    return '10 мин';
  }
  if (next.intervalDays < 1) {
    return `${Math.round(next.intervalDays * 24)} ч`;
  }
  return `${next.intervalDays} дн.`;
}

export function getCardStatus(progress: CardProgress | undefined): CardStatus {
  if (!progress || !progress.lastReviewedAt) {
    return 'new';
  }
  if (progress.intervalDays >= MASTERY_INTERVAL_DAYS && progress.reps >= 2) {
    return 'mastered';
  }
  return 'learning';
}

export function isCardDue(progress: CardProgress | undefined, now = Date.now()): boolean {
  if (!progress) return true;
  return progress.dueAt <= now;
}

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeDaysUntil(isoDate: string | null, now = new Date()): number | null {
  if (!isoDate) return null;
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / DAY_MS);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
