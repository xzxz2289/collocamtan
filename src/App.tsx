/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { CatalogView } from './components/CatalogView';
import { OverviewView, type StartSessionRequest } from './components/OverviewView';
import { PracticeView } from './components/PracticeView';
import { StudyView } from './components/StudyView';
import { SEED_CARDS, TOPICS } from './data/cards';
import { PRACTICE_CATEGORIES, PRACTICE_TOPICS, SEED_PRACTICE } from './data/practice';
import type { Flashcard, PersistedState, PracticeQuestion, Rating, ViewId } from './types';
import { isCardDue } from './utils/srs';
import {
  applyCardReview,
  applyPracticeAnswer,
  createDefaultState,
  loadState,
  saveState,
} from './utils/storage';

function shuffleList<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [view, setView] = useState<ViewId>('overview');

  const allCards = useMemo<Flashcard[]>(
    () => [...SEED_CARDS, ...state.customCards],
    [state.customCards]
  );

  const allPractice = useMemo<PracticeQuestion[]>(
    () => [...SEED_PRACTICE, ...(state.customPractice ?? [])],
    [state.customPractice]
  );

  const [sessionLabel, setSessionLabel] = useState<string>('Повторение к сроку');
  const [baseQueue, setBaseQueue] = useState<Flashcard[]>(() => allCards);
  const [shuffled, setShuffled] = useState(false);

  const activeQueue = useMemo(
    () => (shuffled ? shuffleList(baseQueue) : baseQueue),
    [baseQueue, shuffled]
  );

  // Persist to localStorage on every state update
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Apply light / dark theme class on document root
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  const startSessionWithCards = (cards: Flashcard[], label: string) => {
    setBaseQueue(cards);
    setSessionLabel(label);
    setShuffled(false);
    setView('study');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartSessionRequest = (req: StartSessionRequest) => {
    let subset = allCards;
    if (req.topicId && req.topicId !== 'all') {
      subset = subset.filter((c) => c.topicId === req.topicId);
    }
    if (req.type && req.type !== 'all') {
      subset = subset.filter((c) => c.type === req.type);
    }
    if (req.bookmarkedOnly) {
      const bm = new Set(state.bookmarks);
      subset = subset.filter((c) => bm.has(c.id));
    }
    if (req.dueOnly) {
      const now = Date.now();
      const due = subset.filter((c) => isCardDue(state.progress[c.id], now));
      subset = due.length > 0 ? due : subset;
    }
    startSessionWithCards(subset, req.label);
  };

  const handleStartDueSession = () => {
    handleStartSessionRequest({ label: 'Повторение к сроку', dueOnly: true });
  };

  const handleRate = (cardId: string, rating: Rating) => {
    setState((prev) => applyCardReview(prev, cardId, rating));
  };

  const handleToggleBookmark = (cardId: string) => {
    setState((prev) => {
      const exists = prev.bookmarks.includes(cardId);
      return {
        ...prev,
        bookmarks: exists
          ? prev.bookmarks.filter((id) => id !== cardId)
          : [...prev.bookmarks, cardId],
      };
    });
  };

  const handleSaveCustomCard = (card: Flashcard) => {
    setState((prev) => {
      const idx = prev.customCards.findIndex((c) => c.id === card.id);
      const customCards =
        idx >= 0
          ? prev.customCards.map((c) => (c.id === card.id ? card : c))
          : [...prev.customCards, card];
      return { ...prev, customCards };
    });
  };

  const handleDeleteCustomCard = (cardId: string) => {
    setState((prev) => ({
      ...prev,
      customCards: prev.customCards.filter((c) => c.id !== cardId),
      bookmarks: prev.bookmarks.filter((id) => id !== cardId),
    }));
  };

  const handleResetProgress = () => {
    setState((prev) => ({
      ...createDefaultState(),
      customCards: prev.customCards,
      customPractice: prev.customPractice ?? [],
      practiceAttempts: prev.practiceAttempts ?? {},
      theme: prev.theme,
      examDate: prev.examDate,
    }));
  };

  const handlePracticeAnswer = (
    questionId: string,
    selectedIndex: number,
    isCorrect: boolean,
    usedHint: boolean
  ) => {
    setState((prev) => applyPracticeAnswer(prev, questionId, selectedIndex, isCorrect, usedHint));
  };

  const handleResetPracticeAttempts = () => {
    setState((prev) => ({ ...prev, practiceAttempts: {} }));
  };

  const handleSaveCustomPractice = (question: PracticeQuestion) => {
    setState((prev) => {
      const list = prev.customPractice ?? [];
      const idx = list.findIndex((q) => q.id === question.id);
      const next =
        idx >= 0 ? list.map((q) => (q.id === question.id ? question : q)) : [...list, question];
      return { ...prev, customPractice: next };
    });
  };

  const handleDeleteCustomPractice = (questionId: string) => {
    setState((prev) => {
      const nextAttempts = { ...(prev.practiceAttempts ?? {}) };
      delete nextAttempts[questionId];
      return {
        ...prev,
        customPractice: (prev.customPractice ?? []).filter((q) => q.id !== questionId),
        practiceAttempts: nextAttempts,
      };
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#141923] dark:bg-[#0D1117] dark:text-[#E6EDF3]">
      <AppHeader
        view={view}
        onNavigate={(next) => {
          setView(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onStartDueSession={handleStartDueSession}
      />

      <main className="flex-1">
        {view === 'overview' && (
          <OverviewView
            topics={TOPICS}
            cards={allCards}
            progress={state.progress}
            bookmarks={state.bookmarks}
            stats={state.stats}
            examDate={state.examDate}
            theme={state.theme}
            onToggleTheme={() =>
              setState((prev) => ({
                ...prev,
                theme: prev.theme === 'dark' ? 'light' : 'dark',
              }))
            }
            onChangeExamDate={(examDate) =>
              setState((prev) => ({ ...prev, examDate }))
            }
            onStartSession={handleStartSessionRequest}
          />
        )}

        {view === 'study' && (
          <StudyView
            sessionLabel={sessionLabel}
            queue={activeQueue}
            progress={state.progress}
            bookmarks={state.bookmarks}
            shuffled={shuffled}
            onToggleShuffle={() => setShuffled((s) => !s)}
            onRate={handleRate}
            onToggleBookmark={handleToggleBookmark}
            onBackToOverview={() => setView('overview')}
            onRestartSession={startSessionWithCards}
          />
        )}

        {view === 'practice' && (
          <PracticeView
            categories={PRACTICE_CATEGORIES}
            topics={PRACTICE_TOPICS}
            questions={allPractice}
            attempts={state.practiceAttempts ?? {}}
            onAnswer={handlePracticeAnswer}
            onResetAttempts={handleResetPracticeAttempts}
            onSaveCustomQuestion={handleSaveCustomPractice}
            onDeleteCustomQuestion={handleDeleteCustomPractice}
          />
        )}

        {view === 'catalog' && (
          <CatalogView
            topics={TOPICS}
            cards={allCards}
            progress={state.progress}
            bookmarks={state.bookmarks}
            state={state}
            onToggleBookmark={handleToggleBookmark}
            onStartWithCards={startSessionWithCards}
            onSaveCustomCard={handleSaveCustomCard}
            onDeleteCustomCard={handleDeleteCustomCard}
            onImportState={(next) => setState(next)}
            onResetProgress={handleResetProgress}
          />
        )}
      </main>

      <footer className="border-t border-[#E2E6EC] dark:border-[#2A313C] py-5">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5A6475] dark:text-[#8B949E]">
          <span>
            По учебному пособию: А. А. Леваков, М. М. Васьковский, Д. А. Новичкова — БГУ, 2024
          </span>
          <span className="tabular-nums">
            {allCards.length} карточек · {allPractice.length} задач · локальное сохранение
          </span>
        </div>
      </footer>
    </div>
  );
}
