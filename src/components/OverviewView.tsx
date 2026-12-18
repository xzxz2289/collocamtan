import { ArrowRight, Bookmark, Calendar, Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import type { CardProgress, CardType, Flashcard, StudyStats, Topic, TopicId } from '../types';
import { computeDaysUntil, getTodayKey } from '../utils/srs';
import { summarizeDeck } from '../utils/storage';

export interface StartSessionRequest {
  label: string;
  topicId?: TopicId | 'all';
  type?: CardType | 'all';
  bookmarkedOnly?: boolean;
  dueOnly?: boolean;
}

interface OverviewViewProps {
  topics: Topic[];
  cards: Flashcard[];
  progress: Record<string, CardProgress>;
  bookmarks: string[];
  stats: StudyStats;
  examDate: string | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onChangeExamDate: (iso: string | null) => void;
  onStartSession: (req: StartSessionRequest) => void;
}

export function OverviewView({
  topics,
  cards,
  progress,
  bookmarks,
  stats,
  examDate,
  theme,
  onToggleTheme,
  onChangeExamDate,
  onStartSession,
}: OverviewViewProps) {
  const [editingDate, setEditingDate] = useState(false);

  const globalSummary = summarizeDeck(cards, progress);
  const todayKey = getTodayKey();
  const reviewedToday = stats.reviewedByDay[todayKey] ?? 0;
  const daysLeft = computeDaysUntil(examDate);

  const formulaTopics = topics.filter((t) => t.group === 'formulas');
  const theoryTopics = topics.filter((t) => t.group === 'theory');

  const theoremCount = cards.filter((c) => c.type === 'theorem').length;
  const lemmaCount = cards.filter((c) => c.type === 'lemma').length;
  const defCount = cards.filter((c) => c.type === 'definition').length;
  const formulaCount = cards.filter((c) => c.type === 'formula').length;

  const progressPct =
    globalSummary.total > 0
      ? Math.round((globalSummary.masteredCount / globalSummary.total) * 100)
      : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-10">
      {/* Header & Workspace Controls */}
      <section className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-xs font-medium tracking-wide uppercase text-[#5A6475] dark:text-[#8B949E]">
            Леваков · Васьковский · Новичкова · БГУ, 2024
          </p>
          <h1
            className="font-serif text-2xl sm:text-4xl font-semibold tracking-tight text-[#141923] dark:text-[#E6EDF3]"
            style={{ textWrap: 'balance' }}
          >
            Карточки к коллоквиуму по математическому анализу
          </h1>
          <p className="text-sm sm:text-base text-[#5A6475] dark:text-[#8B949E] leading-relaxed">
            Все теоремы, леммы и понятия из 41 раздела учебника, а также отдельные колоды по формулам. Все нумерованные ссылки на формулы раскрыты полностью.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {editingDate ? (
            <div className="flex items-center gap-2 rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-white dark:bg-[#161B22] px-3 py-1.5">
              <label htmlFor="exam-date-input" className="sr-only">
                Дата коллоквиума
              </label>
              <input
                id="exam-date-input"
                type="date"
                value={examDate ?? ''}
                onChange={(e) => {
                  onChangeExamDate(e.target.value || null);
                  setEditingDate(false);
                }}
                className="bg-transparent text-sm text-[#141923] dark:text-[#E6EDF3] outline-none"
              />
              {examDate && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeExamDate(null);
                    setEditingDate(false);
                  }}
                  className="text-xs text-[#5A6475] hover:text-[#141923] dark:text-[#8B949E] dark:hover:text-[#E6EDF3] cursor-pointer"
                >
                  Сброс
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditingDate(false)}
                className="text-xs font-medium text-[#1E40AF] dark:text-[#60A5FA] cursor-pointer"
              >
                Готово
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setEditingDate(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-white dark:bg-[#161B22] px-3.5 py-2 text-sm text-[#141923] dark:text-[#E6EDF3] hover:bg-[#F1F3F7] dark:hover:bg-[#1E242D] transition-colors cursor-pointer"
            >
              <Calendar className="h-4 w-4 text-[#5A6475] dark:text-[#8B949E]" />
              <span className="tabular-nums">
                {daysLeft === null
                  ? 'Задать дату'
                  : daysLeft > 0
                  ? `До коллоквиума: ${daysLeft} дн.`
                  : daysLeft === 0
                  ? 'Коллоквиум сегодня'
                  : 'Дата прошла'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-white dark:bg-[#161B22] px-3.5 py-2 text-sm text-[#141923] dark:text-[#E6EDF3] hover:bg-[#F1F3F7] dark:hover:bg-[#1E242D] transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4" />
                <span>Светлая</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4" />
                <span>Тёмная</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Progress Strip */}
      <section className="rounded-xl border border-[#E2E6EC] dark:border-[#2A313C] bg-white dark:bg-[#161B22] p-5 sm:p-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-[#5A6475] dark:text-[#8B949E]">Повторено сегодня</p>
            <p className="mt-1 font-serif text-3xl font-semibold tabular-nums text-[#141923] dark:text-[#E6EDF3]">
              {reviewedToday}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A6475] dark:text-[#8B949E]">К повторению</p>
            <p className="mt-1 font-serif text-3xl font-semibold tabular-nums text-[#1E40AF] dark:text-[#60A5FA]">
              {globalSummary.dueCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A6475] dark:text-[#8B949E]">Освоено</p>
            <p className="mt-1 font-serif text-3xl font-semibold tabular-nums text-[#141923] dark:text-[#E6EDF3]">
              {globalSummary.masteredCount}
              <span className="text-base font-sans font-normal text-[#5A6475] dark:text-[#8B949E]">
                {' '}
                / {globalSummary.total}
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A6475] dark:text-[#8B949E]">Серия дней</p>
            <p className="mt-1 font-serif text-3xl font-semibold tabular-nums text-[#141923] dark:text-[#E6EDF3]">
              {stats.streakDays}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between text-xs text-[#5A6475] dark:text-[#8B949E] mb-1.5">
            <span>Общий прогресс усвоения</span>
            <span className="tabular-nums font-medium">{progressPct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EBEEF3] dark:bg-[#2A313C]">
            <div
              className="h-full rounded-full bg-[#1E40AF] dark:bg-[#60A5FA] transition-[width] duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Quick Mode Launchers */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-[#5A6475] dark:text-[#8B949E]">
          Быстрый старт
        </h2>
        <div className="flex flex-wrap gap-2.5">
          <QuickButton
            label="Повторить к сроку"
            count={globalSummary.dueCount}
            primary
            onClick={() =>
              onStartSession({ label: 'Повторение к сроку', dueOnly: true })
            }
          />
          <QuickButton
            label="Теоремы"
            count={theoremCount}
            onClick={() =>
              onStartSession({ label: 'Все теоремы', type: 'theorem' })
            }
          />
          <QuickButton
            label="Леммы"
            count={lemmaCount}
            onClick={() => onStartSession({ label: 'Все леммы', type: 'lemma' })}
          />
          <QuickButton
            label="Понятия"
            count={defCount}
            onClick={() =>
              onStartSession({ label: 'Все понятия', type: 'definition' })
            }
          />
          <QuickButton
            label="Формулы"
            count={formulaCount}
            onClick={() =>
              onStartSession({ label: 'Все формулы', type: 'formula' })
            }
          />
          <QuickButton
            label="Избранное"
            count={bookmarks.length}
            icon={<Bookmark className="h-3.5 w-3.5" />}
            disabled={bookmarks.length === 0}
            onClick={() =>
              onStartSession({ label: 'Избранные карточки', bookmarkedOnly: true })
            }
          />
        </div>
      </section>

      {/* Section 1: Dedicated Formula Decks */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4 border-b border-[#E2E6EC] dark:border-[#2A313C] pb-2.5">
          <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#141923] dark:text-[#E6EDF3]">
            Отдельные темы с формулами
          </h2>
          <span className="text-xs text-[#5A6475] dark:text-[#8B949E] tabular-nums">
            {formulaTopics.length} колоды
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {formulaTopics.map((topic) => (
            <DeckCard
              key={topic.id}
              topic={topic}
              cards={cards.filter((c) => c.topicId === topic.id)}
              progress={progress}
              onOpen={() =>
                onStartSession({ label: topic.title, topicId: topic.id })
              }
            />
          ))}
        </div>
      </section>

      {/* Section 2: Textbook Theory Decks (All 41 Sections) */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4 border-b border-[#E2E6EC] dark:border-[#2A313C] pb-2.5">
          <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#141923] dark:text-[#E6EDF3]">
            Теория по разделам учебника
          </h2>
          <span className="text-xs text-[#5A6475] dark:text-[#8B949E] tabular-nums">
            {theoryTopics.length} колод · пп. 1–41
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {theoryTopics.map((topic) => (
            <DeckCard
              key={topic.id}
              topic={topic}
              cards={cards.filter((c) => c.topicId === topic.id)}
              progress={progress}
              onOpen={() =>
                onStartSession({ label: topic.title, topicId: topic.id })
              }
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function QuickButton({
  label,
  count,
  primary = false,
  disabled = false,
  icon,
  onClick,
}: {
  label: string;
  count: number;
  primary?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
        primary
          ? 'bg-[#1E40AF] text-white hover:bg-[#1D358A] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]'
          : 'border border-[#E2E6EC] dark:border-[#2A313C] bg-white dark:bg-[#161B22] text-[#141923] dark:text-[#E6EDF3] hover:bg-[#F1F3F7] dark:hover:bg-[#1E242D]'
      }`}
    >
      {icon}
      <span>{label}</span>
      <span
        className={`tabular-nums text-xs ${
          primary
            ? 'text-white/80'
            : 'text-[#5A6475] dark:text-[#8B949E]'
        }`}
      >
        {count}
      </span>
    </button>
  );
}

function DeckCard({
  topic,
  cards,
  progress,
  onOpen,
}: {
  topic: Topic;
  cards: Flashcard[];
  progress: Record<string, CardProgress>;
  onOpen: () => void;
}) {
  const summary = summarizeDeck(cards, progress);
  const pct =
    summary.total > 0 ? Math.round((summary.masteredCount / summary.total) * 100) : 0;

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex h-full flex-col justify-between rounded-xl border border-[#E2E6EC] dark:border-[#2A313C] bg-white dark:bg-[#161B22] p-5 text-left transition-colors hover:border-[#1E40AF]/50 dark:hover:border-[#60A5FA]/50 cursor-pointer"
    >
      <div className="space-y-2">
        <p className="text-xs font-medium text-[#5A6475] dark:text-[#8B949E] tabular-nums">
          {topic.sections} · {summary.total} карт.
        </p>
        <h3 className="font-serif text-lg font-semibold leading-snug text-[#141923] dark:text-[#E6EDF3] group-hover:text-[#1E40AF] dark:group-hover:text-[#60A5FA] transition-colors">
          {topic.title}
        </h3>
        <p className="text-sm text-[#5A6475] dark:text-[#8B949E] leading-relaxed">
          {topic.description}
        </p>
      </div>

      <div className="mt-5 pt-3.5 border-t border-[#EBEEF3] dark:border-[#232933] space-y-2">
        <div className="flex items-center justify-between text-xs text-[#5A6475] dark:text-[#8B949E]">
          <span className="tabular-nums">
            Освоено {summary.masteredCount} из {summary.total}
            {summary.dueCount > 0 ? ` · к повт. ${summary.dueCount}` : ''}
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[#5A6475] dark:text-[#8B949E] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1E40AF] dark:group-hover:text-[#60A5FA]" />
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-[#EBEEF3] dark:bg-[#2A313C]">
          <div
            className="h-full rounded-full bg-[#1E40AF] dark:bg-[#60A5FA]"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </button>
  );
}
