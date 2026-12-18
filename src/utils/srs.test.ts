import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DAY_MS,
  INITIAL_EASE,
  MIN_EASE,
  MINUTE_MS,
  computeDaysUntil,
  formatIntervalLabel,
  getCardStatus,
  isCardDue,
  scheduleReview,
} from './srs';

describe('SM-2 scheduler', () => {
  const t0 = new Date('2026-01-10T12:00:00Z').getTime();

  it('rating 1 (Снова) resets reps, increments lapses, schedules in 10 minutes', () => {
    const p1 = scheduleReview(undefined, 'c1', 3, t0);
    const p2 = scheduleReview(p1, 'c1', 1, t0 + DAY_MS);
    assert.equal(p2.reps, 0);
    assert.equal(p2.lapses, 1);
    assert.equal(p2.intervalDays, 0);
    assert.equal(p2.dueAt, t0 + DAY_MS + 10 * MINUTE_MS);
    assert.equal(p2.easeFactor, INITIAL_EASE - 0.2);
  });

  it('rating 2 (Трудно) progresses 0.5 -> 1 -> rounded*1.2', () => {
    const p1 = scheduleReview(undefined, 'c1', 2, t0);
    assert.equal(p1.intervalDays, 0.5);
    const p2 = scheduleReview(p1, 'c1', 2, t0);
    assert.equal(p2.intervalDays, 1);
    const p3 = scheduleReview(p2, 'c1', 2, t0);
    assert.equal(p3.intervalDays, 1);
    assert.equal(p3.reps, 3);
  });

  it('rating 3 (Хорошо) progresses 1 -> 3 -> round(3 * ease)', () => {
    const p1 = scheduleReview(undefined, 'c1', 3, t0);
    assert.equal(p1.intervalDays, 1);
    const p2 = scheduleReview(p1, 'c1', 3, t0);
    assert.equal(p2.intervalDays, 3);
    const p3 = scheduleReview(p2, 'c1', 3, t0);
    assert.equal(p3.intervalDays, Math.round(3 * INITIAL_EASE));
    assert.equal(getCardStatus(p3), 'mastered');
  });

  it('rating 4 (Легко) increases ease factor and jumps ahead', () => {
    const p1 = scheduleReview(undefined, 'c1', 4, t0);
    assert.equal(p1.intervalDays, 3);
    assert.equal(p1.easeFactor, INITIAL_EASE + 0.15);
    const p2 = scheduleReview(p1, 'c1', 4, t0);
    assert.equal(p2.intervalDays, 6);
  });

  it('never drops easeFactor below MIN_EASE (1.3)', () => {
    let p = scheduleReview(undefined, 'c1', 1, t0);
    for (let i = 0; i < 20; i += 1) {
      p = scheduleReview(p, 'c1', 1, t0);
    }
    assert.equal(p.easeFactor, MIN_EASE);
  });

  it('classifies card statuses and due state accurately', () => {
    assert.equal(getCardStatus(undefined), 'new');
    assert.equal(isCardDue(undefined, t0), true);

    const p1 = scheduleReview(undefined, 'c1', 3, t0);
    assert.equal(getCardStatus(p1), 'learning');
    assert.equal(isCardDue(p1, t0 + DAY_MS - 1000), false);
    assert.equal(isCardDue(p1, t0 + DAY_MS), true);
  });

  it('formats interval labels in Russian', () => {
    assert.equal(formatIntervalLabel(undefined, 'c1', 1), '10 мин');
    assert.equal(formatIntervalLabel(undefined, 'c1', 2), '12 ч');
    assert.equal(formatIntervalLabel(undefined, 'c1', 3), '1 дн.');
    assert.equal(formatIntervalLabel(undefined, 'c1', 4), '3 дн.');
  });

  it('computes days until colloquium date', () => {
    const now = new Date(2026, 0, 10);
    assert.equal(computeDaysUntil('2026-01-15', now), 5);
    assert.equal(computeDaysUntil('2026-01-10', now), 0);
    assert.equal(computeDaysUntil('2026-01-08', now), -2);
    assert.equal(computeDaysUntil(null, now), null);
  });
});
