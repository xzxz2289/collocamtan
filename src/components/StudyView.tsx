import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Eye,
  Lightbulb,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { CARD_TYPE_LABELS, type CardProgress, type Flashcard, type Rating } from '../types';
import { formatIntervalLabel } from '../utils/srs';
import { MathDiagram } from './MathDiagram';
import { MathText } from './MathText';

interface StudyViewProps {
  sessionLabel: string;
  queue: Flashcard[];
  progress: Record<string, CardProgress>;
  bookmarks: string[];
  shuffled: boolean;
  onToggleShuffle: () => void;
  onRate: (cardId: string, rating: Rating) => void;
  onToggleBookmark: (cardId: string) => void;
  onBackToOverview: () => void;
  onRestartSession: (cards: Flashcard[], label: string) => void;
}

const RATINGS: { rating: Rating; label: string; keyHint: string; tone: string }[] = [
  {
    rating: 1,
    label: 'Снова',
    keyHint: '1',
    tone: 'border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40',
  },
  {
    rating: 2,
    label: 'Трудно',
    keyHint: '2',
    tone: 'border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40',
  },
  {
    rating: 3,
    label: 'Хорошо',
    keyHint: '3',
    tone: 'border-[#1E40AF]/30 dark:border-[#60A5FA]/40 text-[#1E40AF] dark:text-[#60A5FA] hover:bg-[#1E40AF]/8 dark:hover:bg-[#60A5FA]/15',
  },
  {
    rating: 4,
    label: 'Легко',
    keyHint: '4',
    tone: 'border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40',
  },
];

export function StudyView({
  sessionLabel,
  queue,
  progress,
  bookmarks,
  shuffled,
  onToggleShuffle,
  onRate,
  onToggleBookmark,
  onBackToOverview,
  onRestartSession,
}: StudyViewProps) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showProof, setShowProof] = useState(true);
  const [done, setDone] = useState(false);
  const [sessionRatings, setSessionRatings] = useState<Record<string, Rating>>({});

  // Reset local stage state when queue identity changes
  const queueKey = queue.map((c) => c.id).join(',');
  useEffect(() => {
    setIndex(0);
    setRevealed(false);
    setShowHint(false);
    setDone(false);
    setSessionRatings({});
  }, [queueKey]);

  const currentCard = queue[index];
  const isBookmarked = currentCard ? bookmarks.includes(currentCard.id) : false;

  const handleGrade = (rating: Rating) => {
    if (!currentCard) return;
    onRate(currentCard.id, rating);
    setSessionRatings((prev) => ({ ...prev, [currentCard.id]: rating }));
    if (index + 1 >= queue.length) {
      setDone(true);
    } else {
      setIndex((i) => i + 1);
      setRevealed(false);
      setShowHint(false);
    }
  };

  const handlePrev = () => {
    if (index > 0) {
      setIndex((i) => i - 1);
      setRevealed(false);
      setShowHint(false);
    }
  };

  const handleNext = () => {
    if (index + 1 < queue.length) {
      setIndex((i) => i + 1);
      setRevealed(false);
      setShowHint(false);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    if (done || !currentCard) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space' || e.key === 'Enter') {
        if (!revealed) {
          e.preventDefault();
          setRevealed(true);
        }
      } else if (e.key === 'h' || e.key === 'H' || e.key === 'р' || e.key === 'Р') {
        if (currentCard.hint) setShowHint((s) => !s);
      } else if (e.key === 's' || e.key === 'S' || e.key === 'ы' || e.key === 'Ы') {
        onToggleBookmark(currentCard.id);
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (revealed && ['1', '2', '3', '4'].includes(e.key)) {
        handleGrade(Number(e.key) as Rating);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (queue.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-16 text-center space-y-5">
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#141923] dark:text-[#E6EDF3]">
          В этой подборке пока нет карточек
        </h1>
        <p className="text-sm text-[#5A6475] dark:text-[#8B949E]">
          Выберите другую тему или режим на экране обзора.
        </p>
        <button
          type="button"
          onClick={onBackToOverview}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1E40AF] dark:bg-[#3B82F6] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D358A] dark:hover:bg-[#2563EB] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Ко всем темам
        </button>
      </div>
    );
  }

  if (done) {
    const hardCards = queue.filter((c) => {
      const r = sessionRatings[c.id];
      return r === 1 || r === 2;
    });
    const goodOrEasyCount = Object.values(sessionRatings).filter((r) => r >= 3).length;
    const totalRated = Object.keys(sessionRatings).length;

    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-14 space-y-8">
        <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#2A313C] bg-white dark:bg-[#161B22] p-8 text-center space-y-6 card-enter">
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wide text-[#5A6475] dark:text-[#8B949E]">
              Сессия завершена
            </p>
            <h1 className="font-serif text-3xl font-semibold text-[#141923] dark:text-[#E6EDF3]">
              {sessionLabel}
            </h1>
          </div>

          <div className="grid grid-cols-3 gap-4 border-y border-[#EBEEF3] dark:border-[#232933] py-5">
            <div>
              <p className="text-xs text-[#5A6475] dark:text-[#8B949E]">Оценено</p>
              <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-[#141923] dark:text-[#E6EDF3]">
                {totalRated}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5A6475] dark:text-[#8B949E]">Хорошо / легко</p>
              <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {goodOrEasyCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5A6475] dark:text-[#8B949E]">Сложные</p>
              <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                {hardCards.length}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {hardCards.length > 0 && (
              <button
                type="button"
                onClick={() => onRestartSession(hardCards, `${sessionLabel} · сложные`)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1E40AF] dark:bg-[#3B82F6] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D358A] dark:hover:bg-[#2563EB] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Повторить сложные ({hardCards.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setIndex(0);
                setRevealed(false);
                setShowHint(false);
                setDone(false);
                setSessionRatings({});
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-white dark:bg-[#161B22] px-4 py-2 text-sm font-medium text-[#141923] dark:text-[#E6EDF3] hover:bg-[#F1F3F7] dark:hover:bg-[#1E242D] transition-colors cursor-pointer"
            >
              Пройти заново
            </button>
            <button
              type="button"
              onClick={onBackToOverview}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] px-4 py-2 text-sm font-medium text-[#5A6475] dark:text-[#8B949E] hover:text-[#141923] dark:hover:text-[#E6EDF3] transition-colors cursor-pointer"
            >
              Ко всем темам
            </button>
          </div>
        </div>
      </div>
    );
  }

  const cardProgress = progress[currentCard.id];
  const progressPct = Math.round(((index + 1) / queue.length) * 100);

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      {/* Top Session Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToOverview}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5A6475] dark:text-[#8B949E] hover:text-[#141923] dark:hover:text-[#E6EDF3] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Темы</span>
        </button>

        <div className="text-center min-w-0">
          <p className="text-sm font-medium text-[#141923] dark:text-[#E6EDF3] truncate">
            {sessionLabel}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs tabular-nums text-[#5A6475] dark:text-[#8B949E]">
            {index + 1} / {queue.length}
          </span>
          <button
            type="button"
            onClick={onToggleShuffle}
            aria-label={shuffled ? 'Вернуть порядок по учебнику' : 'Перемешать карточки'}
            title={shuffled ? 'Вернуть порядок' : 'Перемешать'}
            className={`rounded-lg border p-2 transition-colors cursor-pointer ${
              shuffled
                ? 'border-[#1E40AF]/40 bg-[#1E40AF]/10 text-[#1E40AF] dark:border-[#60A5FA]/40 dark:bg-[#60A5FA]/15 dark:text-[#60A5FA]'
                : 'border-[#E2E6EC] dark:border-[#2A313C] text-[#5A6475] dark:text-[#8B949E] hover:text-[#141923] dark:hover:text-[#E6EDF3]'
            }`}
          >
            <Shuffle className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onToggleBookmark(currentCard.id)}
            aria-label={isBookmarked ? 'Убрать из избранного' : 'Добавить в избранное'}
            title="Избранное (S)"
            className={`rounded-lg border p-2 transition-colors cursor-pointer ${
              isBookmarked
                ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400'
                : 'border-[#E2E6EC] dark:border-[#2A313C] text-[#5A6475] dark:text-[#8B949E] hover:text-[#141923] dark:hover:text-[#E6EDF3]'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Linear Progress */}
      <div className="h-1 w-full overflow-hidden rounded-full bg-[#EBEEF3] dark:bg-[#2A313C]">
        <div
          className="h-full rounded-full bg-[#1E40AF] dark:bg-[#60A5FA] transition-[width] duration-200"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Flashcard Stage */}
      <article
        key={currentCard.id}
        className="card-enter rounded-2xl border border-[#E2E6EC] dark:border-[#2A313C] bg-white dark:bg-[#161B22] p-6 sm:p-8 shadow-sm space-y-6"
      >
        {/* Unboxed metadata kicker */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EBEEF3] dark:border-[#232933] pb-4">
          <p className="text-xs font-medium text-[#5A6475] dark:text-[#8B949E] tabular-nums">
            {currentCard.section}
            {!currentCard.section
              .toLowerCase()
              .includes(CARD_TYPE_LABELS[currentCard.type].toLowerCase().slice(0, 4))
              ? ` · ${CARD_TYPE_LABELS[currentCard.type]}`
              : ''}
            {currentCard.page ? ` · ${currentCard.page}` : ''}
            {currentCard.isCustom ? ' · своя карточка' : ''}
          </p>
        </div>

        {/* Question side */}
        <div className="space-y-4">
          <h1
            className="font-serif text-xl sm:text-2xl font-semibold text-[#141923] dark:text-[#E6EDF3] leading-snug"
            style={{ textWrap: 'balance' }}
          >
            {currentCard.title}
          </h1>
          <div className="text-[15px] sm:text-base text-[#141923] dark:text-[#E6EDF3]">
            <MathText text={currentCard.question} />
          </div>

          {currentCard.hint && !revealed && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowHint((s) => !s)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A6475] dark:text-[#8B949E] hover:text-[#1E40AF] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                <span>{showHint ? 'Скрыть подсказку' : 'Показать подсказку (H)'}</span>
              </button>
              {showHint && (
                <div className="mt-2.5 rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] px-4 py-3 text-sm text-[#5A6475] dark:text-[#C9D1D9]">
                  <MathText text={currentCard.hint} />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Reveal action OR Answer */}
        {!revealed ? (
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E40AF] hover:bg-[#1D358A] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] px-5 py-3.5 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              <Eye className="h-4 w-4" />
              <span>Показать ответ</span>
              <span className="ml-1 text-xs font-normal text-white/75 hidden sm:inline">
                (Пробел)
              </span>
            </button>
          </div>
        ) : (
          <div className="space-y-5 border-t border-[#E2E6EC] dark:border-[#2A313C] pt-6 card-enter">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#1E40AF] dark:text-[#60A5FA]">
                Ответ / формулировка
              </p>
              <div className="text-[15px] sm:text-base text-[#141923] dark:text-[#E6EDF3]">
                <MathText text={currentCard.answer} />
              </div>
            </div>

            {currentCard.diagram && <MathDiagram id={currentCard.diagram} />}

            {currentCard.proof && (
              <div className="rounded-xl border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117]">
                <button
                  type="button"
                  onClick={() => setShowProof((p) => !p)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#5A6475] dark:text-[#8B949E] hover:text-[#141923] dark:hover:text-[#E6EDF3] cursor-pointer"
                >
                  <span>Доказательство / вывод</span>
                  <span>{showProof ? 'Скрыть' : 'Показать'}</span>
                </button>
                {showProof && (
                  <div className="border-t border-[#E2E6EC] dark:border-[#2A313C] px-4 py-4 text-sm text-[#141923] dark:text-[#E6EDF3]">
                    <MathText text={currentCard.proof} />
                  </div>
                )}
              </div>
            )}

            {currentCard.note && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/25 px-4 py-3 text-sm text-amber-950 dark:text-amber-200">
                <span className="font-semibold">Примечание: </span>
                <MathText text={currentCard.note} className="inline space-y-1" />
              </div>
            )}
          </div>
        )}
      </article>

      {/* SM-2 Rating Bar (visible after reveal) */}
      {revealed && (
        <div className="space-y-2.5 card-enter">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {RATINGS.map(({ rating, label, keyHint, tone }) => {
              const interval = formatIntervalLabel(cardProgress, currentCard.id, rating);
              return (
                <button
                  key={rating}
                  type="button"
                  onClick={() => handleGrade(rating)}
                  className={`flex flex-col items-center justify-center rounded-xl border bg-white dark:bg-[#161B22] px-3 py-2.5 transition-colors cursor-pointer ${tone}`}
                >
                  <span className="text-sm font-semibold">
                    {label}
                    <span className="ml-1.5 text-xs font-normal opacity-60 hidden sm:inline">
                      {keyHint}
                    </span>
                  </span>
                  <span className="mt-0.5 text-xs tabular-nums opacity-75">{interval}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Prev / Next Navigation */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={handlePrev}
          disabled={index === 0}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-white dark:bg-[#161B22] px-3.5 py-2 text-sm text-[#141923] dark:text-[#E6EDF3] hover:bg-[#F1F3F7] dark:hover:bg-[#1E242D] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Назад</span>
        </button>

        <p className="hidden sm:block text-xs text-[#5A6475] dark:text-[#8B949E]">
          Пробел — ответ · 1–4 — оценка · S — избранное
        </p>

        <button
          type="button"
          onClick={handleNext}
          disabled={index + 1 >= queue.length}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-white dark:bg-[#161B22] px-3.5 py-2 text-sm text-[#141923] dark:text-[#E6EDF3] hover:bg-[#F1F3F7] dark:hover:bg-[#1E242D] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <span>Дальше</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
