import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PRACTICE_CATEGORIES, PRACTICE_TOPICS, SEED_PRACTICE } from './practice';
import { findBareFormulaRefs, hasBalancedMathDelimiters } from '../utils/mathText';
import {
  rankPracticeTopics,
  resolveQuestionSource,
  resolveQuestionTopic,
  summarizeSources,
} from '../utils/practiceRanking';
import { applyPracticeAnswer, createDefaultState, summarizePractice } from '../utils/storage';

describe('practice quiz dataset integrity', () => {
  it('has 68 problems (35 Levakov + 33 Demidovich) with unique IDs and valid options', () => {
    assert.equal(SEED_PRACTICE.length, 68);
    const sources = summarizeSources(SEED_PRACTICE);
    assert.deepEqual(sources, { all: 68, levakov: 35, demidovich: 33, custom: 0 });

    const seen = new Set<string>();
    const validCategories = new Set(PRACTICE_CATEGORIES.map((c) => c.id));
    const validTopics = new Set(PRACTICE_TOPICS.map((t) => t.id));

    for (const q of SEED_PRACTICE) {
      assert.equal(seen.has(q.id), false, `Duplicate practice id: ${q.id}`);
      seen.add(q.id);
      assert.ok(validCategories.has(q.categoryId), `Invalid categoryId on ${q.id}`);
      assert.ok(
        validTopics.has(resolveQuestionTopic(q)),
        `Invalid topicId on ${q.id}`
      );
      assert.ok(q.label.trim().length > 0, `Empty label on ${q.id}`);
      assert.ok(q.subsection.trim().length > 0, `Empty subsection on ${q.id}`);
      assert.ok(q.prompt.trim().length > 0, `Empty prompt on ${q.id}`);
      assert.ok(q.hint.trim().length > 0, `Empty hint/solution on ${q.id}`);
      assert.equal(q.options.length, 4, `Expected 4 options on ${q.id}`);
      assert.equal(new Set(q.options.map((o) => o.trim())).size, 4, `Duplicate option on ${q.id}`);
      assert.ok(
        q.correctIndex >= 0 && q.correctIndex < q.options.length,
        `Invalid correctIndex on ${q.id}`
      );
    }
  });

  it('has at least one problem in every category and exactly 3 Demidovich problems per textbook topic', () => {
    for (const cat of PRACTICE_CATEGORIES) {
      const count = SEED_PRACTICE.filter((q) => q.categoryId === cat.id).length;
      assert.ok(count >= 1, `Category ${cat.id} has no problems`);
    }

    assert.equal(PRACTICE_TOPICS.length, 11);
    for (const topic of PRACTICE_TOPICS) {
      const demCount = SEED_PRACTICE.filter(
        (q) => resolveQuestionSource(q) === 'demidovich' && resolveQuestionTopic(q) === topic.id
      ).length;
      assert.equal(demCount, 3, `Expected 3 Demidovich problems for topic ${topic.id}, got ${demCount}`);
    }
  });

  it('has balanced $ and $$ math delimiters across all practice fields', () => {
    for (const q of SEED_PRACTICE) {
      const fields: [string, string | undefined][] = [
        ['prompt', q.prompt],
        ['hint', q.hint],
        ['note', q.note],
        ...q.options.map((o, i): [string, string] => [`option[${i}]`, o]),
      ];
      for (const [name, value] of fields) {
        if (!value) continue;
        assert.equal(
          hasBalancedMathDelimiters(value),
          true,
          `Unbalanced LaTeX delimiters in ${q.id}.${name}`
        );
      }
    }
  });

  it('contains zero bare numbered formula references like (44.1)', () => {
    const violations: string[] = [];
    for (const q of SEED_PRACTICE) {
      const fields: [string, string | undefined][] = [
        ['label', q.label],
        ['prompt', q.prompt],
        ['hint', q.hint],
        ['note', q.note],
        ...q.options.map((o, i): [string, string] => [`option[${i}]`, o]),
      ];
      for (const [name, value] of fields) {
        if (!value) continue;
        const refs = findBareFormulaRefs(value);
        if (refs.length > 0) {
          violations.push(`${q.id}.${name}: ${refs.join(', ')}`);
        }
      }
    }
    assert.deepEqual(violations, [], `Found bare formula references:\n${violations.join('\n')}`);
  });
});

describe('practice attempt tracking and topic ranking', () => {
  it('records attempts, retries, hints, and computes summary accuracy', () => {
    let state = createDefaultState();
    state = applyPracticeAnswer(state, 'pr-01', 2, false, false, 100);
    state = applyPracticeAnswer(state, 'pr-02', 0, true, true, 200);
    assert.deepEqual(summarizePractice(SEED_PRACTICE.slice(0, 4), state.practiceAttempts), {
      total: 4,
      answered: 2,
      correct: 1,
      wrong: 1,
      accuracy: 50,
    });

    // Retry pr-01 and get it right; attempts increments and usedHint stays preserved
    state = applyPracticeAnswer(state, 'pr-01', 0, true, true, 300);
    assert.equal(state.practiceAttempts?.['pr-01'].attempts, 2);
    assert.equal(state.practiceAttempts?.['pr-01'].isCorrect, true);
    assert.equal(state.practiceAttempts?.['pr-01'].usedHint, true);
    assert.equal(summarizePractice(SEED_PRACTICE.slice(0, 4), state.practiceAttempts).accuracy, 100);
  });

  it('ranks topics in weakest, textbook order, and strongest modes', () => {
    let state = createDefaultState();
    // reals: 1 wrong (0%)
    state = applyPracticeAnswer(state, 'dem-17', 1, false, false, 10);
    // wallis-stirling: 1 right (100%)
    state = applyPracticeAnswer(state, 'dem-2281', 0, true, false, 20);
    // sequences: 1 right, 1 wrong (50%)
    state = applyPracticeAnswer(state, 'dem-49', 0, true, false, 30);
    state = applyPracticeAnswer(state, 'dem-55', 1, false, false, 40);

    const weakest = rankPracticeTopics(PRACTICE_TOPICS, SEED_PRACTICE, state.practiceAttempts, 'weakest');
    assert.equal(weakest[0].topic.id, 'reals');
    assert.equal(weakest[1].topic.id, 'sequences');
    assert.equal(weakest[weakest.length - 1].topic.id, 'wallis-stirling');

    const byOrder = rankPracticeTopics(PRACTICE_TOPICS, SEED_PRACTICE, state.practiceAttempts, 'order');
    assert.deepEqual(
      byOrder.map((r) => r.topic.order),
      PRACTICE_TOPICS.map((t) => t.order)
    );

    const strongest = rankPracticeTopics(PRACTICE_TOPICS, SEED_PRACTICE, state.practiceAttempts, 'strongest');
    assert.equal(strongest[0].topic.id, 'wallis-stirling');
    assert.equal(strongest[1].topic.id, 'sequences');
    assert.equal(strongest[2].topic.id, 'reals');
  });
});
