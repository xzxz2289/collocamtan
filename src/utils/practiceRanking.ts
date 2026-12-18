import type {
  PracticeAttempt,
  PracticeQuestion,
  PracticeSource,
  PracticeTopic,
  PracticeTopicId,
} from '../types';

export type TopicRankSort = 'weakest' | 'order' | 'strongest';

export interface TopicRankingRow {
  topic: PracticeTopic;
  total: number;
  answered: number;
  correct: number;
  wrong: number;
  unsolved: number;
  accuracy: number;
  masteryRatio: number;
  levakovCount: number;
  demidovichCount: number;
  customCount: number;
}

export function resolveQuestionSource(q: PracticeQuestion): PracticeSource {
  if (q.source) return q.source;
  if (q.isCustom) return 'custom';
  if (q.id.startsWith('dem-')) return 'demidovich';
  return 'levakov';
}

export function resolveQuestionTopic(q: PracticeQuestion): PracticeTopicId {
  if (q.topicId) return q.topicId;
  if (q.categoryId === 'derivatives') return 'derivatives';
  if (q.categoryId === 'integrals') return 'integrals';
  return 'limits';
}

export function summarizeSources(questions: PracticeQuestion[]): {
  all: number;
  levakov: number;
  demidovich: number;
  custom: number;
} {
  let levakov = 0;
  let demidovich = 0;
  let custom = 0;
  for (const q of questions) {
    const src = resolveQuestionSource(q);
    if (src === 'levakov') levakov += 1;
    else if (src === 'demidovich') demidovich += 1;
    else custom += 1;
  }
  return { all: questions.length, levakov, demidovich, custom };
}

export function rankPracticeTopics(
  topics: PracticeTopic[],
  questions: PracticeQuestion[],
  attempts: Record<string, PracticeAttempt> | undefined,
  sortMode: TopicRankSort
): TopicRankingRow[] {
  const rows: TopicRankingRow[] = topics.map((topic) => {
    const items = questions.filter((q) => resolveQuestionTopic(q) === topic.id);
    let answered = 0;
    let correct = 0;
    let wrong = 0;
    let levakovCount = 0;
    let demidovichCount = 0;
    let customCount = 0;

    for (const q of items) {
      const src = resolveQuestionSource(q);
      if (src === 'levakov') levakovCount += 1;
      else if (src === 'demidovich') demidovichCount += 1;
      else customCount += 1;

      const att = attempts?.[q.id];
      if (!att) continue;
      answered += 1;
      if (att.isCorrect) correct += 1;
      else wrong += 1;
    }

    const total = items.length;
    const unsolved = Math.max(0, total - answered);
    const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0;
    const masteryRatio = total > 0 ? correct / total : 0;

    return {
      topic,
      total,
      answered,
      correct,
      wrong,
      unsolved,
      accuracy,
      masteryRatio,
      levakovCount,
      demidovichCount,
      customCount,
    };
  });

  if (sortMode === 'order') {
    return rows.sort((a, b) => a.topic.order - b.topic.order);
  }

  if (sortMode === 'strongest') {
    return rows.sort((a, b) => {
      // Answered topics with higher accuracy first; unsolved topics at the bottom
      const aHas = a.answered > 0 ? 1 : 0;
      const bHas = b.answered > 0 ? 1 : 0;
      if (aHas !== bHas) return bHas - aHas;
      if (a.accuracy !== b.accuracy) return b.accuracy - a.accuracy;
      if (a.correct !== b.correct) return b.correct - a.correct;
      return a.topic.order - b.topic.order;
    });
  }

  // 'weakest': topics with wrong answers / lowest accuracy first, then untouched, then mastered
  return rows.sort((a, b) => {
    const aTier = a.wrong > 0 ? 0 : a.answered === 0 ? 1 : 2;
    const bTier = b.wrong > 0 ? 0 : b.answered === 0 ? 1 : 2;
    if (aTier !== bTier) return aTier - bTier;
    if (aTier === 0) {
      if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
      if (a.wrong !== b.wrong) return b.wrong - a.wrong;
    }
    if (aTier === 2) {
      if (a.masteryRatio !== b.masteryRatio) return a.masteryRatio - b.masteryRatio;
    }
    return a.topic.order - b.topic.order;
  });
}
