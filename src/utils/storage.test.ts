import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Flashcard } from '../types';
import { applyCardReview, createDefaultState, filterCards, summarizeDeck } from './storage';

const SAMPLE_CARDS: Flashcard[] = [
  {
    id: 't1',
    topicId: 'cauchy',
    section: 'п. 5',
    type: 'theorem',
    title: 'Критерий Коши сходимости последовательности',
    question: 'Сформулируйте критерий Коши.',
    answer: 'Последовательность сходится тогда и только тогда, когда она фундаментальна.',
  },
  {
    id: 't2',
    topicId: 'table-integrals',
    section: 'п. 23',
    type: 'formula',
    title: 'Интеграл от 1/sh²x',
    question: 'Чему равен $\\int dx / \\operatorname{sh}^2 x$?',
    answer: '$-\\operatorname{cth} x + C$.',
  },
  {
    id: 't3',
    topicId: 'reals',
    section: 'п. 1',
    type: 'lemma',
    title: 'Несоизмеримость диагонали квадрата',
    question: 'Докажите несоизмеримость диагонали и стороны квадрата.',
    answer: 'Допущение о рациональности приводит к противоречию с несократимостью дроби.',
  },
];

describe('storage utilities', () => {
  it('applies reviews and updates daily stats and streak', () => {
    const day1 = new Date(2026, 0, 10, 12, 0);
    const day2 = new Date(2026, 0, 11, 12, 0);

    let state = createDefaultState();
    state = applyCardReview(state, 't1', 3, day1);
    assert.equal(state.stats.totalReviews, 1);
    assert.equal(state.stats.correctToday, 1);
    assert.equal(state.stats.streakDays, 1);
    assert.equal(state.stats.reviewedByDay['2026-01-10'], 1);

    state = applyCardReview(state, 't2', 2, day1);
    assert.equal(state.stats.totalReviews, 2);
    assert.equal(state.stats.correctToday, 1);
    assert.equal(state.stats.streakDays, 1);

    state = applyCardReview(state, 't3', 4, day2);
    assert.equal(state.stats.streakDays, 2);
    assert.equal(state.stats.correctToday, 1);
    assert.equal(state.stats.reviewedByDay['2026-01-11'], 1);
  });

  it('filters cards by topic, type, bookmark, and search query', () => {
    const state = applyCardReview(createDefaultState(), 't1', 3, new Date(2026, 0, 10));
    const bm = ['t2'];

    assert.deepEqual(
      filterCards(SAMPLE_CARDS, state.progress, bm, { topicId: 'cauchy' }).map((c) => c.id),
      ['t1']
    );
    assert.deepEqual(
      filterCards(SAMPLE_CARDS, state.progress, bm, { type: 'lemma' }).map((c) => c.id),
      ['t3']
    );
    assert.deepEqual(
      filterCards(SAMPLE_CARDS, state.progress, bm, { status: 'bookmarked' }).map((c) => c.id),
      ['t2']
    );
    assert.deepEqual(
      filterCards(SAMPLE_CARDS, state.progress, bm, { status: 'learning' }).map((c) => c.id),
      ['t1']
    );
    assert.deepEqual(
      filterCards(SAMPLE_CARDS, state.progress, bm, { query: 'Коши' }).map((c) => c.id),
      ['t1']
    );
  });

  it('summarizes deck counts properly', () => {
    const now = new Date(2026, 0, 10, 12, 0);
    let state = createDefaultState();
    state = applyCardReview(state, 't1', 4, now);
    state = applyCardReview(state, 't1', 4, now);
    state = applyCardReview(state, 't1', 4, now);

    const summary = summarizeDeck(SAMPLE_CARDS, state.progress, now.getTime());
    assert.equal(summary.total, 3);
    assert.equal(summary.masteredCount, 1);
    assert.equal(summary.newCount, 2);
    assert.equal(summary.learningCount, 0);
    assert.equal(summary.dueCount, 2);
  });
});
