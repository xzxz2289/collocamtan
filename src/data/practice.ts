import type { PracticeQuestion, PracticeTopicId } from '../types';
import { PRACTICE_CATEGORIES, PRACTICE_TOPICS } from './practiceCategories';
import { PRACTICE_DEMIDOVICH } from './practiceDemidovich';
import { PRACTICE_DERIVATIVES } from './practiceDerivatives';
import { PRACTICE_INTEGRALS } from './practiceIntegrals';
import { PRACTICE_LIMITS } from './practiceLimits';

export { PRACTICE_CATEGORIES, PRACTICE_TOPICS };

const LEVAKOV_TOPIC_MAP: Record<string, PracticeTopicId> = {
  // Limits & continuity (pr-01 .. pr-14)
  'pr-01': 'cauchy',
  'pr-02': 'sequences',
  'pr-03': 'sequences',
  'pr-04': 'limits',
  'pr-05': 'limits',
  'pr-06': 'mean-value',
  'pr-07': 'limits',
  'pr-08': 'mean-value',
  'pr-09': 'mean-value',
  'pr-10': 'continuity',
  'pr-11': 'continuity',
  'pr-12': 'continuity',
  'pr-13': 'continuity',
  'pr-14': 'continuity',
  // Derivatives & Taylor (pr-15 .. pr-24)
  'pr-15': 'derivatives',
  'pr-16': 'derivatives',
  'pr-17': 'derivatives',
  'pr-18': 'derivatives',
  'pr-19': 'derivatives',
  'pr-20': 'mean-value',
  'pr-21': 'mean-value',
  'pr-22': 'analysis',
  'pr-23': 'analysis',
  'pr-24': 'analysis',
  // Indefinite integrals (pr-25 .. pr-34 + pr-25b)
  'pr-25': 'integrals',
  'pr-25b': 'integrals',
  'pr-26': 'integrals',
  'pr-27': 'integrals',
  'pr-28': 'integrals',
  'pr-29': 'integrals',
  'pr-30': 'integrals',
  'pr-31': 'integrals',
  'pr-32': 'integrals',
  'pr-33': 'integrals',
  'pr-34': 'integrals',
};

const LEVAKOV_PRACTICE: PracticeQuestion[] = [
  ...PRACTICE_LIMITS,
  ...PRACTICE_DERIVATIVES,
  ...PRACTICE_INTEGRALS,
].map((q) => ({
  ...q,
  source: 'levakov',
  topicId: LEVAKOV_TOPIC_MAP[q.id] ?? (q.categoryId === 'derivatives' ? 'derivatives' : q.categoryId === 'integrals' ? 'integrals' : 'limits'),
}));

export const SEED_PRACTICE: PracticeQuestion[] = [
  ...LEVAKOV_PRACTICE,
  ...PRACTICE_DEMIDOVICH,
];
