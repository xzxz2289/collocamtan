import type {
  CardProgress,
  CardStatus,
  CardType,
  Flashcard,
  PersistedState,
  PracticeAttempt,
  PracticeQuestion,
  Rating,
  TopicId,
} from '../types';
import { getCardStatus, getTodayKey, isCardDue, scheduleReview } from './srs';

export const STORAGE_KEY = 'matan_colloquium_state_v1';

export function createDefaultState(): PersistedState {
  return {
    version: 1,
    progress: {},
    bookmarks: [],
    customCards: [],
    stats: {
      reviewedByDay: {},
      correctToday: 0,
      totalReviews: 0,
      streakDays: 0,
    },
    examDate: null,
    theme: 'light',
    practiceAttempts: {},
    customPractice: [],
  };
}

export function loadState(): PersistedState {
  if (typeof window === 'undefined') return createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!parsed || parsed.version !== 1) return createDefaultState();
    return {
      version: 1,
      progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      customCards: Array.isArray(parsed.customCards) ? parsed.customCards : [],
      stats: {
        reviewedByDay: parsed.stats?.reviewedByDay ?? {},
        correctToday: parsed.stats?.correctToday ?? 0,
        totalReviews: parsed.stats?.totalReviews ?? 0,
        streakDays: parsed.stats?.streakDays ?? 0,
        lastStudyDate: parsed.stats?.lastStudyDate,
      },
      examDate: typeof parsed.examDate === 'string' ? parsed.examDate : null,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      practiceAttempts:
        parsed.practiceAttempts && typeof parsed.practiceAttempts === 'object'
          ? parsed.practiceAttempts
          : {},
      customPractice: Array.isArray(parsed.customPractice) ? parsed.customPractice : [],
    };
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: PersistedState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function applyCardReview(
  state: PersistedState,
  cardId: string,
  rating: Rating,
  now = new Date()
): PersistedState {
  const nowMs = now.getTime();
  const nextProgress = scheduleReview(state.progress[cardId], cardId, rating, nowMs);
  const todayKey = getTodayKey(now);
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yesterdayKey = getTodayKey(yesterday);

  const prevCountToday = state.stats.reviewedByDay[todayKey] ?? 0;
  let streakDays = state.stats.streakDays;
  if (state.stats.lastStudyDate !== todayKey) {
    if (state.stats.lastStudyDate === yesterdayKey) {
      streakDays = Math.max(1, streakDays + 1);
    } else {
      streakDays = 1;
    }
  }

  return {
    ...state,
    progress: {
      ...state.progress,
      [cardId]: nextProgress,
    },
    stats: {
      reviewedByDay: {
        ...state.stats.reviewedByDay,
        [todayKey]: prevCountToday + 1,
      },
      correctToday:
        (state.stats.lastStudyDate === todayKey ? state.stats.correctToday : 0) +
        (rating >= 3 ? 1 : 0),
      totalReviews: state.stats.totalReviews + 1,
      streakDays,
      lastStudyDate: todayKey,
    },
  };
}

export interface CardFilterOptions {
  topicId?: TopicId | 'all';
  type?: CardType | 'all';
  status?: CardStatus | 'all' | 'bookmarked';
  query?: string;
}

export function filterCards(
  cards: Flashcard[],
  progress: Record<string, CardProgress>,
  bookmarks: string[],
  options: CardFilterOptions
): Flashcard[] {
  const bookmarkSet = new Set(bookmarks);
  const q = (options.query ?? '').trim().toLowerCase();

  return cards.filter((card) => {
    if (options.topicId && options.topicId !== 'all' && card.topicId !== options.topicId) {
      return false;
    }
    if (options.type && options.type !== 'all' && card.type !== options.type) {
      return false;
    }
    if (options.status && options.status !== 'all') {
      if (options.status === 'bookmarked') {
        if (!bookmarkSet.has(card.id)) return false;
      } else {
        if (getCardStatus(progress[card.id]) !== options.status) return false;
      }
    }
    if (q.length > 0) {
      const haystack = `${card.title} ${card.section} ${card.question} ${card.answer} ${card.proof ?? ''} ${card.note ?? ''}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export interface DeckSummary {
  total: number;
  newCount: number;
  learningCount: number;
  masteredCount: number;
  dueCount: number;
}

export function summarizeDeck(
  cards: Flashcard[],
  progress: Record<string, CardProgress>,
  now = Date.now()
): DeckSummary {
  let newCount = 0;
  let learningCount = 0;
  let masteredCount = 0;
  let dueCount = 0;

  for (const card of cards) {
    const p = progress[card.id];
    const status = getCardStatus(p);
    if (status === 'new') newCount += 1;
    else if (status === 'learning') learningCount += 1;
    else masteredCount += 1;
    if (isCardDue(p, now)) dueCount += 1;
  }

  return {
    total: cards.length,
    newCount,
    learningCount,
    masteredCount,
    dueCount,
  };
}

export function applyPracticeAnswer(
  state: PersistedState,
  questionId: string,
  selectedIndex: number,
  isCorrect: boolean,
  usedHint: boolean,
  nowMs = Date.now()
): PersistedState {
  const prevMap = state.practiceAttempts ?? {};
  const prev = prevMap[questionId];
  const next: PracticeAttempt = {
    questionId,
    selectedIndex,
    isCorrect,
    attempts: (prev?.attempts ?? 0) + 1,
    usedHint: Boolean(prev?.usedHint || usedHint),
    updatedAt: nowMs,
  };
  return {
    ...state,
    practiceAttempts: {
      ...prevMap,
      [questionId]: next,
    },
  };
}

export interface PracticeSummary {
  total: number;
  answered: number;
  correct: number;
  wrong: number;
  accuracy: number;
}

export function summarizePractice(
  questions: PracticeQuestion[],
  attempts: Record<string, PracticeAttempt> | undefined
): PracticeSummary {
  const map = attempts ?? {};
  let answered = 0;
  let correct = 0;
  let wrong = 0;

  for (const q of questions) {
    const a = map[q.id];
    if (!a) continue;
    answered += 1;
    if (a.isCorrect) correct += 1;
    else wrong += 1;
  }

  return {
    total: questions.length,
    answered,
    correct,
    wrong,
    accuracy: answered > 0 ? Math.round((correct / answered) * 100) : 0,
  };
}
