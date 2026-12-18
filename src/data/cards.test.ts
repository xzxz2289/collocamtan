import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SEED_CARDS, TOPICS } from './cards';
import { CARD_TYPE_LABELS } from '../types';
import { findBareFormulaRefs, hasBalancedMathDelimiters } from '../utils/mathText';

describe('flashcards dataset integrity', () => {
  it('has unique IDs and non-empty required fields', () => {
    const seen = new Set<string>();
    const validTopics = new Set(TOPICS.map((t) => t.id));
    const validTypes = new Set(Object.keys(CARD_TYPE_LABELS));

    for (const card of SEED_CARDS) {
      assert.equal(seen.has(card.id), false, `Duplicate card id: ${card.id}`);
      seen.add(card.id);
      assert.ok(validTopics.has(card.topicId), `Invalid topicId on ${card.id}: ${card.topicId}`);
      assert.ok(validTypes.has(card.type), `Invalid type on ${card.id}: ${card.type}`);
      assert.ok(card.title.trim().length > 0, `Empty title on ${card.id}`);
      assert.ok(card.section.trim().length > 0, `Empty section on ${card.id}`);
      assert.ok(card.question.trim().length > 0, `Empty question on ${card.id}`);
      assert.ok(card.answer.trim().length > 0, `Empty answer on ${card.id}`);
    }
  });

  it('has at least one card in every topic', () => {
    for (const topic of TOPICS) {
      const count = SEED_CARDS.filter((c) => c.topicId === topic.id).length;
      assert.ok(count >= 1, `Topic ${topic.id} has no cards`);
    }
  });

  it('has balanced $ and $$ math delimiters across all card text fields', () => {
    for (const card of SEED_CARDS) {
      const fields: [string, string | undefined][] = [
        ['question', card.question],
        ['answer', card.answer],
        ['proof', card.proof],
        ['hint', card.hint],
        ['note', card.note],
      ];
      for (const [name, value] of fields) {
        if (!value) continue;
        assert.equal(
          hasBalancedMathDelimiters(value),
          true,
          `Unbalanced LaTeX delimiters in ${card.id}.${name}`
        );
      }
    }
  });

  it('contains zero bare numbered formula references like (1.1) or (30.3)', () => {
    const violations: string[] = [];
    for (const card of SEED_CARDS) {
      const fields: [string, string | undefined][] = [
        ['title', card.title],
        ['question', card.question],
        ['answer', card.answer],
        ['proof', card.proof],
        ['hint', card.hint],
        ['note', card.note],
      ];
      for (const [name, value] of fields) {
        if (!value) continue;
        const refs = findBareFormulaRefs(value);
        if (refs.length > 0) {
          violations.push(`${card.id}.${name}: ${refs.join(', ')}`);
        }
      }
    }
    assert.deepEqual(violations, [], `Found bare formula references:\n${violations.join('\n')}`);
  });
});
