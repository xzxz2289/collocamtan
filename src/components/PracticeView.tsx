import {
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Lightbulb,
  List,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  PracticeAttempt,
  PracticeCategory,
  PracticeCategoryId,
  PracticeQuestion,
  PracticeSource,
  PracticeTopic,
  PracticeTopicId,
} from '../types';
import {
  rankPracticeTopics,
  resolveQuestionSource,
  resolveQuestionTopic,
  summarizeSources,
  type TopicRankSort,
} from '../utils/practiceRanking';
import { summarizePractice } from '../utils/storage';
import { MathText } from './MathText';
import { PracticeModal } from './PracticeModal';

interface PracticeViewProps {
  categories: PracticeCategory[];
  topics: PracticeTopic[];
  questions: PracticeQuestion[];
  attempts: Record<string, PracticeAttempt>;
  onAnswer: (
    questionId: string,
    selectedIndex: number,
    isCorrect: boolean,
    usedHint: boolean
  ) => void;
  onResetAttempts: () => void;
  onSaveCustomQuestion: (question: PracticeQuestion) => void;
  onDeleteCustomQuestion: (questionId: string) => void;
}

const OPTION_LETTERS = ['А', 'Б', 'В', 'Г'];

const TAB_LABELS: Record<PracticeCategoryId, string> = {
  limits: 'Пределы и непрерывность',
  derivatives: 'Производные и Тейлор',
  integrals: 'Интегралы и асимптотика',
};

const SOURCE_LABELS: Record<PracticeSource, string> = {
  levakov: 'Леваков',
  demidovich: 'Демидович',
  custom: 'Своя',
};

const RANK_SORT_OPTIONS: { id: TopicRankSort; label: string }[] = [
  { id: 'weakest', label: 'Сначала слабые' },
  { id: 'order', label: 'По учебнику' },
  { id: 'strongest', label: 'Сначала сильные' },
];

function seededShuffleIndices(length: number, seedStr: string): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const indices = Array.from({ length }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i -= 1) {
    hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
    hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
    const j = Math.abs(hash ^ (hash >>> 16)) % (i + 1);
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices;
}

export function PracticeView({
  categories,
  topics,
  questions,
  attempts,
  onAnswer,
  onResetAttempts,
  onSaveCustomQuestion,
  onDeleteCustomQuestion,
}: PracticeViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<PracticeCategoryId | 'all'>('all');
  const [topicFilter, setTopicFilter] = useState<PracticeTopicId | 'all'>('all');
  const [sourceFilter, setSourceFilter] = useState<PracticeSource | 'all'>('all');
  const [rankSort, setRankSort] = useState<TopicRankSort>('weakest');
  const [rankingOpen, setRankingOpen] = useState(true);
  const [mode, setMode] = useState<'quiz' | 'list'>('quiz');
  const [onlyWrong, setOnlyWrong] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [hintOpen, setHintOpen] = useState(false);
  const [revealedAnswer, setRevealedAnswer] = useState(false);
  const [localPicked, setLocalPicked] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PracticeQuestion | null>(null);
  const [finished, setFinished] = useState(false);

  const summary = useMemo(() => summarizePractice(questions, attempts), [questions, attempts]);
  const sourceCounts = useMemo(() => summarizeSources(questions), [questions]);

  const rankedTopics = useMemo(
    () => rankPracticeTopics(topics, questions, attempts, rankSort),
    [topics, questions, attempts, rankSort]
  );

  const topicMap = useMemo(() => {
    const map = new Map<PracticeTopicId, PracticeTopic>();
    for (const t of topics) map.set(t.id, t);
    return map;
  }, [topics]);

  const sourceFilteredQuestions = useMemo(
    () =>
      sourceFilter === 'all'
        ? questions
        : questions.filter((q) => resolveQuestionSource(q) === sourceFilter),
    [questions, sourceFilter]
  );

  const queue = useMemo(() => {
    let list = sourceFilteredQuestions;
    if (topicFilter !== 'all') {
      list = list.filter((q) => resolveQuestionTopic(q) === topicFilter);
    } else if (categoryFilter !== 'all') {
      list = list.filter((q) => q.categoryId === categoryFilter);
    }
    if (onlyWrong) {
      list = list.filter((q) => attempts[q.id] && !attempts[q.id].isCorrect);
    }
    if (shuffleSeed > 0) {
      const order = seededShuffleIndices(
        list.length,
        `queue-${categoryFilter}-${topicFilter}-${sourceFilter}-${shuffleSeed}`
      );
      return order.map((idx) => list[idx]);
    }
    return list;
  }, [sourceFilteredQuestions, categoryFilter, topicFilter, sourceFilter, onlyWrong, shuffleSeed, attempts]);

  const activeTopic = topicFilter !== 'all' ? topicMap.get(topicFilter) ?? null : null;

  const safeIndex = Math.min(currentIndex, Math.max(0, queue.length - 1));
  const current = queue[safeIndex] ?? null;

  const optionOrder = useMemo(() => {
    if (!current) return [];
    return seededShuffleIndices(current.options.length, `${current.id}-${shuffleSeed}`);
  }, [current, shuffleSeed]);

  const currentAttempt = current ? attempts[current.id] : undefined;
  const activeSelected = localPicked !== null ? localPicked : currentAttempt?.selectedIndex ?? null;
  const activeIsCorrect =
    current !== null && activeSelected !== null && activeSelected === current.correctIndex;

  useEffect(() => {
    setHintOpen(false);
    setRevealedAnswer(false);
    setLocalPicked(null);
  }, [current?.id]);

  const handleSelectOption = (originalIndex: number) => {
    if (!current) return;
    setLocalPicked(originalIndex);
    const isCorrect = originalIndex === current.correctIndex;
    onAnswer(current.id, originalIndex, isCorrect, hintOpen);
  };

  const handleNext = () => {
    if (safeIndex + 1 >= queue.length) {
      setFinished(true);
      return;
    }
    setCurrentIndex(safeIndex + 1);
  };

  const handlePrev = () => {
    if (finished) {
      setFinished(false);
      return;
    }
    setCurrentIndex(Math.max(0, safeIndex - 1));
  };

  const handlePickCategory = (next: PracticeCategoryId | 'all') => {
    setCategoryFilter(next);
    setTopicFilter('all');
    setOnlyWrong(false);
    setCurrentIndex(0);
    setFinished(false);
  };

  const handlePickSource = (next: PracticeSource | 'all') => {
    setSourceFilter(next);
    setOnlyWrong(false);
    setCurrentIndex(0);
    setFinished(false);
  };

  const handlePickTopic = (next: PracticeTopicId) => {
    if (topicFilter === next) {
      setTopicFilter('all');
    } else {
      setTopicFilter(next);
      setCategoryFilter('all');
      setSourceFilter('all');
    }
    setOnlyWrong(false);
    setCurrentIndex(0);
    setFinished(false);
  };

  const handleJumpToQuestion = (questionId: string) => {
    const idx = queue.findIndex((q) => q.id === questionId);
    if (idx >= 0) {
      setCurrentIndex(idx);
      setFinished(false);
      setMode('quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Keyboard shortcuts in quiz mode: 1-4 answer, H hint, Left/Right nav
  useEffect(() => {
    if (mode !== 'quiz' || modalOpen || finished || !current) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key === 'h' || e.key === 'H' || e.key === 'р' || e.key === 'Р') {
        e.preventDefault();
        setHintOpen((prev) => !prev);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        const pos = Number(e.key) - 1;
        const origIdx = optionOrder[pos];
        if (origIdx !== undefined) {
          e.preventDefault();
          handleSelectOption(origIdx);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const progressPct = queue.length > 0 ? Math.round(((safeIndex + 1) / queue.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#5A6475] dark:text-[#8B949E]">
            Леваков (с. 177–195) · Демидович (33 задачи по всем темам)
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#141923] dark:text-[#E6EDF3]">
            Практика и ранжирование по темам
          </h1>
          <p className="text-sm text-[#5A6475] dark:text-[#8B949E] max-w-2xl">
            Выбирайте ответ, открывайте пошаговые решения по кнопке подсказки и отслеживайте слабые темы учебника.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1E40AF] hover:bg-[#1D358A] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Добавить задачу
        </button>
      </div>

      {/* Summary strip */}
      <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF] dark:bg-[#161B22] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="grid grid-cols-3 gap-6 sm:gap-10">
            <div>
              <p className="text-xs text-[#5A6475] dark:text-[#8B949E]">Верно</p>
              <p className="font-serif text-2xl font-semibold tabular-nums text-[#141923] dark:text-[#E6EDF3]">
                {summary.correct}
                <span className="text-sm font-sans font-normal text-[#5A6475] dark:text-[#8B949E]">
                  {' '}
                  / {summary.total}
                </span>
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5A6475] dark:text-[#8B949E]">Ошибок</p>
              <p className="font-serif text-2xl font-semibold tabular-nums text-[#141923] dark:text-[#E6EDF3]">
                {summary.wrong}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5A6475] dark:text-[#8B949E]">Точность</p>
              <p className="font-serif text-2xl font-semibold tabular-nums text-[#1E40AF] dark:text-[#60A5FA]">
                {summary.accuracy}%
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {summary.wrong > 0 && (
              <button
                type="button"
                onClick={() => {
                  setOnlyWrong((prev) => !prev);
                  setCurrentIndex(0);
                  setFinished(false);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  onlyWrong
                    ? 'border-[#1E40AF] bg-[#1E40AF]/10 text-[#1E40AF] dark:border-[#60A5FA] dark:bg-[#60A5FA]/15 dark:text-[#60A5FA]'
                    : 'border-[#E2E6EC] dark:border-[#2A313C] text-[#5A6475] dark:text-[#8B949E] hover:bg-[#F1F3F7] dark:hover:bg-[#21262D]'
                }`}
              >
                Только ошибки ({summary.wrong})
              </button>
            )}

            {summary.answered > 0 &&
              (confirmReset ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetAttempts();
                      setOnlyWrong(false);
                      setConfirmReset(false);
                      setCurrentIndex(0);
                      setFinished(false);
                    }}
                    className="rounded-lg bg-rose-600 hover:bg-rose-700 px-2.5 py-1.5 text-xs font-medium text-white cursor-pointer"
                  >
                    Сбросить
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] px-2.5 py-1.5 text-xs text-[#5A6475] dark:text-[#8B949E] cursor-pointer"
                  >
                    Отмена
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] px-3 py-1.5 text-xs text-[#5A6475] dark:text-[#8B949E] hover:bg-[#F1F3F7] dark:hover:bg-[#21262D] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Сбросить
                </button>
              ))}
          </div>
        </div>
      </div>

      {/* Topic ranking panel */}
      <section className="rounded-2xl border border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF] dark:bg-[#161B22] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-[#E2E6EC] dark:border-[#2A313C]">
          <button
            type="button"
            onClick={() => setRankingOpen((o) => !o)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#141923] dark:text-[#E6EDF3] cursor-pointer"
          >
            <BarChart3 className="w-4 h-4 text-[#1E40AF] dark:text-[#60A5FA]" />
            Ранжирование по темам
            <span className="text-xs font-normal text-[#5A6475] dark:text-[#8B949E] tabular-nums">
              ({topics.length})
            </span>
            {rankingOpen ? (
              <ChevronUp className="w-4 h-4 text-[#5A6475] dark:text-[#8B949E]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#5A6475] dark:text-[#8B949E]" />
            )}
          </button>

          {rankingOpen && (
            <div className="inline-flex w-full sm:w-auto flex-nowrap justify-between sm:justify-start rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] p-0.5 overflow-x-auto">
              {RANK_SORT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRankSort(opt.id)}
                  className={`flex-1 sm:flex-none rounded-md px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium whitespace-nowrap text-center transition-colors cursor-pointer ${
                    rankSort === opt.id
                      ? 'bg-[#FFFFFF] dark:bg-[#21262D] text-[#1E40AF] dark:text-[#60A5FA] shadow-xs'
                      : 'text-[#5A6475] dark:text-[#8B949E] hover:text-[#141923] dark:hover:text-[#E6EDF3]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {rankingOpen && (
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-px bg-[#E2E6EC] dark:bg-[#2A313C]">
            {rankedTopics.map((row, idx) => {
              const isSelected = topicFilter === row.topic.id;
              const solvedPct = row.total > 0 ? Math.round((row.correct / row.total) * 100) : 0;
              const barColor =
                row.wrong > 0
                  ? 'bg-rose-500 dark:bg-rose-400'
                  : row.correct === row.total && row.total > 0
                    ? 'bg-emerald-600 dark:bg-emerald-400'
                    : 'bg-[#1E40AF] dark:bg-[#60A5FA]';

              return (
                <button
                  key={row.topic.id}
                  type="button"
                  onClick={() => handlePickTopic(row.topic.id)}
                  className={`flex items-center gap-3 px-4 sm:px-5 py-3 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#1E40AF]/[0.07] dark:bg-[#60A5FA]/[0.12]'
                      : 'bg-[#FFFFFF] dark:bg-[#161B22] hover:bg-[#F7F8FA] dark:hover:bg-[#0D1117]/70'
                  }`}
                >
                  <span className="w-5 shrink-0 text-xs font-semibold tabular-nums text-[#5A6475] dark:text-[#8B949E]">
                    {idx + 1}.
                  </span>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`text-sm font-medium truncate ${
                          isSelected
                            ? 'text-[#1E40AF] dark:text-[#60A5FA]'
                            : 'text-[#141923] dark:text-[#E6EDF3]'
                        }`}
                      >
                        {row.topic.shortTitle}
                        <span className="ml-1.5 text-xs font-normal text-[#5A6475] dark:text-[#8B949E]">
                          {row.topic.sections}
                        </span>
                      </span>
                      <span className="text-xs font-medium tabular-nums shrink-0 text-[#5A6475] dark:text-[#8B949E]">
                        {row.correct}/{row.total}
                        {row.answered > 0 && (
                          <span
                            className={`ml-1.5 ${
                              row.wrong > 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {row.accuracy}%
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-[#E2E6EC] dark:bg-[#2A313C] overflow-hidden">
                        <div
                          className={`h-full transition-all duration-200 ${barColor}`}
                          style={{ width: `${solvedPct}%` }}
                        />
                      </div>
                      <span className="text-[11px] tabular-nums text-[#5A6475] dark:text-[#8B949E] shrink-0">
                        Л: {row.levakovCount} · Д: {row.demidovichCount}
                        {row.customCount > 0 ? ` · С: ${row.customCount}` : ''}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
            {rankedTopics.length % 2 === 1 && (
              <div
                className="hidden md:block bg-[#FFFFFF] dark:bg-[#161B22]"
                aria-hidden="true"
              />
            )}
          </div>
        )}
      </section>

      {/* Source & Category filters + mode switch */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Source segmented filter */}
          <div className="inline-flex flex-wrap rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF] dark:bg-[#161B22] p-0.5 self-start">
            {(
              [
                ['all', 'Все источники', sourceCounts.all],
                ['levakov', 'Леваков', sourceCounts.levakov],
                ['demidovich', 'Демидович', sourceCounts.demidovich],
                ...(sourceCounts.custom > 0
                  ? ([['custom', 'Свои', sourceCounts.custom]] as const)
                  : []),
              ] as const
            ).map(([src, label, count]) => (
              <button
                key={src}
                type="button"
                onClick={() => handlePickSource(src)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  sourceFilter === src
                    ? 'bg-[#1E40AF] text-white dark:bg-[#3B82F6]'
                    : 'text-[#5A6475] dark:text-[#8B949E] hover:text-[#141923] dark:hover:text-[#E6EDF3]'
                }`}
              >
                {label} <span className="tabular-nums opacity-80">{count}</span>
              </button>
            ))}
          </div>

          {/* Mode switch */}
          <div className="inline-flex rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF] dark:bg-[#161B22] p-0.5 self-start md:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setMode('quiz')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                mode === 'quiz'
                  ? 'bg-[#1E40AF] text-white dark:bg-[#3B82F6]'
                  : 'text-[#5A6475] dark:text-[#8B949E]'
              }`}
            >
              <Play className="w-3.5 h-3.5" />
              Викторина
            </button>
            <button
              type="button"
              onClick={() => setMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                mode === 'list'
                  ? 'bg-[#1E40AF] text-white dark:bg-[#3B82F6]'
                  : 'text-[#5A6475] dark:text-[#8B949E]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Список
            </button>
          </div>
        </div>

        {/* Category tabs OR active topic chip */}
        <div className="flex flex-wrap items-center gap-1.5">
          {activeTopic ? (
            <div className="inline-flex items-center gap-2 rounded-lg bg-[#1E40AF]/10 dark:bg-[#60A5FA]/15 px-3 py-1.5 text-sm font-medium text-[#1E40AF] dark:text-[#60A5FA]">
              <span>
                Тема: {activeTopic.title} ({activeTopic.sections}) · {queue.length}
              </span>
              <button
                type="button"
                onClick={() => {
                  setTopicFilter('all');
                  setCurrentIndex(0);
                  setFinished(false);
                }}
                aria-label="Сбросить фильтр по теме"
                className="rounded p-0.5 hover:bg-[#1E40AF]/15 dark:hover:bg-[#60A5FA]/20 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handlePickCategory('all')}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'bg-[#1E40AF]/10 text-[#1E40AF] dark:bg-[#60A5FA]/15 dark:text-[#60A5FA]'
                    : 'text-[#5A6475] hover:bg-[#E2E6EC]/60 dark:text-[#8B949E] dark:hover:bg-[#161B22]'
                }`}
              >
                Все разделы <span className="tabular-nums opacity-75">{sourceFilteredQuestions.length}</span>
              </button>
              {categories.map((cat) => {
                const count = sourceFilteredQuestions.filter((q) => q.categoryId === cat.id).length;
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handlePickCategory(cat.id)}
                    className={`rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1E40AF]/10 text-[#1E40AF] dark:bg-[#60A5FA]/15 dark:text-[#60A5FA]'
                        : 'text-[#5A6475] hover:bg-[#E2E6EC]/60 dark:text-[#8B949E] dark:hover:bg-[#161B22]'
                    }`}
                  >
                    {TAB_LABELS[cat.id]} <span className="tabular-nums opacity-75">{count}</span>
                  </button>
                );
              })}
            </>
          )}
        </div>
      </div>

      {/* Empty state */}
      {queue.length === 0 && (
        <div className="rounded-2xl border border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF] dark:bg-[#161B22] p-10 text-center space-y-3">
          <p className="text-base font-medium text-[#141923] dark:text-[#E6EDF3]">
            В выбранном фильтре задач пока нет
          </p>
          {onlyWrong && (
            <button
              type="button"
              onClick={() => setOnlyWrong(false)}
              className="rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] px-4 py-2 text-sm text-[#1E40AF] dark:text-[#60A5FA] cursor-pointer"
            >
              Показать все задачи раздела
            </button>
          )}
        </div>
      )}

      {/* QUIZ MODE */}
      {mode === 'quiz' && queue.length > 0 && (
        <>
          {finished ? (
            <div className="card-enter rounded-2xl border border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF] dark:bg-[#161B22] p-8 text-center space-y-5">
              <h2 className="font-serif text-2xl font-semibold text-[#141923] dark:text-[#E6EDF3]">
                Подборка пройдена
              </h2>
              <p className="text-sm text-[#5A6475] dark:text-[#8B949E]">
                Решено верно: <strong className="text-[#141923] dark:text-[#E6EDF3]">{summary.correct}</strong> из{' '}
                {summary.total} · точность <strong className="text-[#1E40AF] dark:text-[#60A5FA]">{summary.accuracy}%</strong>
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCurrentIndex(0);
                    setFinished(false);
                  }}
                  className="rounded-lg bg-[#1E40AF] hover:bg-[#1D358A] dark:bg-[#3B82F6] px-4 py-2 text-sm font-medium text-white cursor-pointer"
                >
                  Пройти заново
                </button>
                {summary.wrong > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setOnlyWrong(true);
                      setCurrentIndex(0);
                      setFinished(false);
                    }}
                    className="rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] px-4 py-2 text-sm font-medium text-[#141923] dark:text-[#E6EDF3] cursor-pointer"
                  >
                    Перерешать ошибки ({summary.wrong})
                  </button>
                )}
              </div>
            </div>
          ) : (
            current && (
              <div className="space-y-4">
                {/* Progress bar */}
                <div className="flex items-center justify-between gap-3 text-xs text-[#5A6475] dark:text-[#8B949E]">
                  <span className="tabular-nums font-medium">
                    Задача {safeIndex + 1} из {queue.length}
                  </span>
                  <div className="flex-1 h-1.5 rounded-full bg-[#E2E6EC] dark:bg-[#2A313C] overflow-hidden">
                    <div
                      className="h-full bg-[#1E40AF] dark:bg-[#60A5FA] transition-all duration-200"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShuffleSeed((s) => s + 1);
                      setCurrentIndex(0);
                    }}
                    title="Перемешать задачи и варианты ответов"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] px-2.5 py-1 text-xs hover:bg-[#F1F3F7] dark:hover:bg-[#161B22] cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Перемешать</span>
                  </button>
                </div>

                {/* Main question card */}
                <article
                  key={current.id}
                  className="card-enter rounded-2xl border border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF] dark:bg-[#161B22] p-6 sm:p-8 space-y-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs text-[#5A6475] dark:text-[#8B949E]">
                        {[
                          SOURCE_LABELS[resolveQuestionSource(current)],
                          topicMap.get(resolveQuestionTopic(current))?.shortTitle ?? current.subsection,
                          current.page && current.source !== 'demidovich' ? current.page : current.page?.replace(/^Демидович,\s*/, ''),
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                      <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#141923] dark:text-[#E6EDF3]">
                        {current.label}
                      </h2>
                    </div>

                    {current.isCustom && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(current);
                            setModalOpen(true);
                          }}
                          aria-label="Редактировать задачу"
                          className="rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] p-1.5 text-[#5A6475] hover:bg-[#F1F3F7] dark:text-[#8B949E] dark:hover:bg-[#21262D] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomQuestion(current.id)}
                          aria-label="Удалить задачу"
                          className="rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Prompt */}
                  <div className="text-[16px] text-[#141923] dark:text-[#E6EDF3]">
                    <MathText text={current.prompt} />
                  </div>

                  {/* Options */}
                  <div className="space-y-2.5" role="radiogroup" aria-label="Варианты ответа">
                    {optionOrder.map((origIdx, displayIdx) => {
                      const isPicked = activeSelected === origIdx;
                      const isCorrectOpt = origIdx === current.correctIndex;
                      const showAsCorrect =
                        (isPicked && isCorrectOpt) || (revealedAnswer && isCorrectOpt);
                      const showAsWrong = isPicked && !isCorrectOpt;

                      let cls =
                        'border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] hover:border-[#1E40AF]/50 dark:hover:border-[#60A5FA]/50 text-[#141923] dark:text-[#E6EDF3]';
                      if (showAsCorrect) {
                        cls =
                          'border-emerald-500/70 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-100';
                      } else if (showAsWrong) {
                        cls =
                          'border-rose-500/70 bg-rose-50 dark:bg-rose-950/35 text-rose-950 dark:text-rose-100';
                      }

                      return (
                        <button
                          key={origIdx}
                          type="button"
                          onClick={() => handleSelectOption(origIdx)}
                          className={`w-full flex items-center gap-3.5 rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer ${cls}`}
                        >
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-semibold border ${
                              showAsCorrect
                                ? 'border-emerald-600/40 bg-emerald-600 text-white'
                                : showAsWrong
                                  ? 'border-rose-600/40 bg-rose-600 text-white'
                                  : 'border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF] dark:bg-[#161B22] text-[#5A6475] dark:text-[#8B949E]'
                            }`}
                          >
                            {OPTION_LETTERS[displayIdx] ?? displayIdx + 1}
                          </span>
                          <div className="flex-1 min-w-0 text-[15px] overflow-x-auto">
                            <MathText text={current.options[origIdx]} />
                          </div>
                          {showAsCorrect && (
                            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          )}
                          {showAsWrong && (
                            <XCircle className="w-5 h-5 shrink-0 text-rose-600 dark:text-rose-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Feedback message */}
                  {activeSelected !== null && (
                    <div
                      className={`flex flex-wrap items-center justify-between gap-2 text-sm ${
                        activeIsCorrect
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      <span className="font-medium">
                        {activeIsCorrect
                          ? 'Верно! Можно переходить к следующей задаче или сверить решение.'
                          : 'Неверно — попробуйте другой вариант или откройте подсказку с решением.'}
                      </span>
                      {!activeIsCorrect && !revealedAnswer && (
                        <button
                          type="button"
                          onClick={() => {
                            setRevealedAnswer(true);
                            setHintOpen(true);
                          }}
                          className="text-xs font-medium underline underline-offset-2 text-[#1E40AF] dark:text-[#60A5FA] cursor-pointer"
                        >
                          Показать ответ и решение
                        </button>
                      )}
                    </div>
                  )}

                  {/* Hint = step-by-step solution */}
                  <div className="pt-2 border-t border-[#E2E6EC] dark:border-[#2A313C] space-y-3">
                    <button
                      type="button"
                      onClick={() => setHintOpen((o) => !o)}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] hover:border-[#1E40AF]/40 dark:hover:border-[#60A5FA]/40 px-3.5 py-2 text-sm font-medium text-[#1E40AF] dark:text-[#60A5FA] transition-colors cursor-pointer"
                    >
                      <Lightbulb className="w-4 h-4" />
                      {hintOpen ? 'Скрыть подсказку (решение)' : 'Подсказка — показать решение'}
                    </button>

                    {hintOpen && (
                      <div className="rounded-xl border border-[#1E40AF]/20 dark:border-[#60A5FA]/25 bg-[#1E40AF]/[0.03] dark:bg-[#60A5FA]/[0.05] p-4 sm:p-5 space-y-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1E40AF] dark:text-[#60A5FA]">
                          Решение
                        </p>
                        <MathText
                          text={current.hint}
                          className="text-[15px] text-[#141923] dark:text-[#E6EDF3]"
                        />
                        {current.note && (
                          <div className="rounded-lg border border-amber-300/60 dark:border-amber-700/50 bg-amber-50/70 dark:bg-amber-950/25 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-200">
                            <MathText text={current.note} />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </article>

                {/* Prev / Next footer */}
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handlePrev}
                    disabled={safeIndex === 0}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF] dark:bg-[#161B22] px-4 py-2 text-sm font-medium text-[#141923] dark:text-[#E6EDF3] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F1F3F7] dark:hover:bg-[#21262D] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Назад
                  </button>

                  <span className="hidden sm:inline text-xs text-[#5A6475] dark:text-[#8B949E]">
                    Клавиши: 1–4 ответ · H решение · ← →
                  </span>

                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E40AF] hover:bg-[#1D358A] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] px-4 py-2 text-sm font-medium text-white cursor-pointer"
                  >
                    {safeIndex + 1 >= queue.length ? 'Завершить' : 'Далее'}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )
          )}
        </>
      )}

      {/* LIST MODE */}
      {mode === 'list' && queue.length > 0 && (
        <div className="divide-y divide-[#E2E6EC] dark:divide-[#2A313C] rounded-2xl border border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF] dark:bg-[#161B22] overflow-hidden">
          {queue.map((q) => {
            const a = attempts[q.id];
            return (
              <div
                key={q.id}
                className="flex items-start sm:items-center justify-between gap-4 px-5 py-4 hover:bg-[#F7F8FA] dark:hover:bg-[#0D1117]/60 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => handleJumpToQuestion(q.id)}
                  className="flex-1 min-w-0 text-left space-y-1 cursor-pointer"
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5A6475] dark:text-[#8B949E]">
                    <span className="font-semibold text-[#141923] dark:text-[#E6EDF3]">
                      {q.label}
                    </span>
                    <span
                      className={
                        resolveQuestionSource(q) === 'demidovich'
                          ? 'text-indigo-700 dark:text-indigo-300 font-medium'
                          : resolveQuestionSource(q) === 'custom'
                            ? 'text-[#1E40AF] dark:text-[#60A5FA] font-medium'
                            : ''
                      }
                    >
                      · {SOURCE_LABELS[resolveQuestionSource(q)]}
                    </span>
                    <span>
                      · {topicMap.get(resolveQuestionTopic(q))?.shortTitle ?? q.subsection}
                    </span>
                  </div>
                  <div className="text-sm text-[#141923] dark:text-[#E6EDF3] line-clamp-2 overflow-hidden">
                    <MathText text={q.prompt.replace(/\$\$/g, '$')} />
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  {a ? (
                    a.isCorrect ? (
                      <CheckCircle2
                        className="w-5 h-5 text-emerald-600 dark:text-emerald-400"
                        aria-label="Решено верно"
                      />
                    ) : (
                      <XCircle
                        className="w-5 h-5 text-rose-600 dark:text-rose-400"
                        aria-label="Есть ошибка"
                      />
                    )
                  ) : (
                    <span className="h-2.5 w-2.5 rounded-full bg-[#CBD5E1] dark:bg-[#334155]" />
                  )}

                  {q.isCustom && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(q);
                          setModalOpen(true);
                        }}
                        aria-label="Редактировать задачу"
                        className="rounded-lg p-1.5 text-[#5A6475] hover:bg-[#E2E6EC]/70 dark:text-[#8B949E] dark:hover:bg-[#21262D] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomQuestion(q.id)}
                        aria-label="Удалить задачу"
                        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <PracticeModal
          categories={categories}
          topics={topics}
          initial={editing}
          onSave={onSaveCustomQuestion}
          onClose={() => {
            setModalOpen(false);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
