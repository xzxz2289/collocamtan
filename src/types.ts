export type TopicId =
  | 'reals'
  | 'sequences'
  | 'cauchy'
  | 'limits'
  | 'continuity'
  | 'derivatives'
  | 'mean-value'
  | 'analysis'
  | 'integrals'
  | 'table-limits'
  | 'table-derivatives'
  | 'table-taylor'
  | 'table-integrals';

export type TopicGroup = 'theory' | 'formulas';

export type CardType =
  | 'definition'
  | 'theorem'
  | 'lemma'
  | 'property'
  | 'formula'
  | 'example';

export type Rating = 1 | 2 | 3 | 4;

export type DiagramId =
  | 'seq-limit'
  | 'inf-seq'
  | 'func-limit'
  | 'unit-circle'
  | 'tangent-diff'
  | 'rolle-lagrange'
  | 'convex-chord'
  | 'darboux-sum'
  | 'wallis-hyperbola'
  | 'removable-jump';

export interface Topic {
  id: TopicId;
  order: number;
  group: TopicGroup;
  title: string;
  sections: string;
  description: string;
}

export interface Flashcard {
  id: string;
  topicId: TopicId;
  section: string;
  page?: string;
  type: CardType;
  title: string;
  question: string;
  answer: string;
  proof?: string;
  hint?: string;
  note?: string;
  diagram?: DiagramId;
  isCustom?: boolean;
}

export interface CardProgress {
  cardId: string;
  reps: number;
  intervalDays: number;
  easeFactor: number;
  lapses: number;
  dueAt: number;
  lastReviewedAt?: number;
  lastRating?: Rating;
}

export interface StudyStats {
  reviewedByDay: Record<string, number>;
  correctToday: number;
  totalReviews: number;
  streakDays: number;
  lastStudyDate?: string;
}

export type PracticeCategoryId = 'limits' | 'derivatives' | 'integrals';

export type PracticeTopicId =
  | 'reals'
  | 'sequences'
  | 'cauchy'
  | 'limits'
  | 'continuity'
  | 'derivatives'
  | 'mean-value'
  | 'analysis'
  | 'integrals'
  | 'definite-integrals'
  | 'wallis-stirling';

export type PracticeSource = 'levakov' | 'demidovich' | 'custom';

export interface PracticeCategory {
  id: PracticeCategoryId;
  order: number;
  title: string;
  pages: string;
  description: string;
}

export interface PracticeTopic {
  id: PracticeTopicId;
  order: number;
  title: string;
  shortTitle: string;
  sections: string;
  categoryId: PracticeCategoryId;
}

export interface PracticeQuestion {
  id: string;
  categoryId: PracticeCategoryId;
  topicId?: PracticeTopicId;
  source?: PracticeSource;
  subsection: string;
  label: string;
  page?: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  hint: string;
  note?: string;
  isCustom?: boolean;
}

export interface PracticeAttempt {
  questionId: string;
  selectedIndex: number;
  isCorrect: boolean;
  attempts: number;
  usedHint: boolean;
  updatedAt: number;
}

export interface PersistedState {
  version: 1;
  progress: Record<string, CardProgress>;
  bookmarks: string[];
  customCards: Flashcard[];
  stats: StudyStats;
  examDate: string | null;
  theme: 'light' | 'dark';
  practiceAttempts?: Record<string, PracticeAttempt>;
  customPractice?: PracticeQuestion[];
}

export type CardStatus = 'new' | 'learning' | 'mastered';

export type ViewId = 'overview' | 'study' | 'practice' | 'catalog';

export const CARD_TYPE_LABELS: Record<CardType, string> = {
  definition: 'Понятие',
  theorem: 'Теорема',
  lemma: 'Лемма',
  property: 'Свойство',
  formula: 'Формула',
  example: 'Пример',
};
