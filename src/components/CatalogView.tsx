import {
  Bookmark,
  Download,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CARD_TYPE_LABELS,
  type CardProgress,
  type CardStatus,
  type CardType,
  type Flashcard,
  type PersistedState,
  type Topic,
  type TopicId,
} from '../types';
import { getCardStatus } from '../utils/srs';
import { filterCards } from '../utils/storage';
import { CardModal } from './CardModal';
import { MathDiagram } from './MathDiagram';
import { MathText } from './MathText';

interface CatalogViewProps {
  topics: Topic[];
  cards: Flashcard[];
  progress: Record<string, CardProgress>;
  bookmarks: string[];
  state: PersistedState;
  onToggleBookmark: (cardId: string) => void;
  onStartWithCards: (cards: Flashcard[], label: string) => void;
  onSaveCustomCard: (card: Flashcard) => void;
  onDeleteCustomCard: (cardId: string) => void;
  onImportState: (next: PersistedState) => void;
  onResetProgress: () => void;
}

const STATUS_TABS: { id: CardStatus | 'all' | 'bookmarked'; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'new', label: 'Новые' },
  { id: 'learning', label: 'В процессе' },
  { id: 'mastered', label: 'Освоены' },
  { id: 'bookmarked', label: 'Избранное' },
];

const TYPE_OPTIONS: { id: CardType | 'all'; label: string }[] = [
  { id: 'all', label: 'Все типы' },
  { id: 'theorem', label: 'Теорема' },
  { id: 'lemma', label: 'Лемма' },
  { id: 'definition', label: 'Понятие' },
  { id: 'property', label: 'Свойство' },
  { id: 'formula', label: 'Формула' },
  { id: 'example', label: 'Пример' },
];

const STATUS_LABELS: Record<CardStatus, string> = {
  new: 'Новая',
  learning: 'В процессе',
  mastered: 'Освоена',
};

export function CatalogView({
  topics,
  cards,
  progress,
  bookmarks,
  state,
  onToggleBookmark,
  onStartWithCards,
  onSaveCustomCard,
  onDeleteCustomCard,
  onImportState,
  onResetProgress,
}: CatalogViewProps) {
  const [query, setQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState<TopicId | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<CardType | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<CardStatus | 'all' | 'bookmarked'>('all');

  const [previewCard, setPreviewCard] = useState<Flashcard | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<Flashcard | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(
    () =>
      filterCards(cards, progress, bookmarks, {
        topicId: topicFilter,
        type: typeFilter,
        status: statusFilter,
        query,
      }),
    [cards, progress, bookmarks, topicFilter, typeFilter, statusFilter, query]
  );

  // Close preview on Escape
  useEffect(() => {
    if (!previewCard) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewCard(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewCard]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `matan-colloquium-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as PersistedState;
      if (!parsed || parsed.version !== 1 || typeof parsed.progress !== 'object') {
        setImportFeedback({ kind: 'err', text: 'Неверный формат файла резервной копии.' });
        return;
      }
      onImportState({
        version: 1,
        progress: parsed.progress ?? {},
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
        customCards: Array.isArray(parsed.customCards) ? parsed.customCards : [],
        stats: parsed.stats ?? state.stats,
        examDate: typeof parsed.examDate === 'string' ? parsed.examDate : null,
        theme: parsed.theme === 'dark' ? 'dark' : 'light',
        practiceAttempts:
          parsed.practiceAttempts && typeof parsed.practiceAttempts === 'object'
            ? parsed.practiceAttempts
            : {},
        customPractice: Array.isArray(parsed.customPractice) ? parsed.customPractice : [],
      });
      setImportFeedback({ kind: 'ok', text: 'Прогресс и карточки успешно импортированы.' });
    } catch {
      setImportFeedback({ kind: 'err', text: 'Не удалось прочитать JSON-файл.' });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#141923] dark:text-[#E6EDF3]">
            Каталог карточек
          </h1>
          <p className="text-sm text-[#5A6475] dark:text-[#8B949E] tabular-nums">
            Показано {filtered.length} из {cards.length} карточек
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => onStartWithCards(filtered, 'Выборка из каталога')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-white dark:bg-[#161B22] px-3.5 py-2 text-sm font-medium text-[#141923] dark:text-[#E6EDF3] hover:bg-[#F1F3F7] dark:hover:bg-[#1E242D] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            Учить выборку
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingCard(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E40AF] dark:bg-[#3B82F6] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D358A] dark:hover:bg-[#2563EB] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Добавить карточку
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <section className="rounded-xl border border-[#E2E6EC] dark:border-[#2A313C] bg-white dark:bg-[#161B22] p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A6475] dark:text-[#8B949E]" />
            <label htmlFor="catalog-search" className="sr-only">
              Поиск по карточкам
            </label>
            <input
              id="catalog-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск: Коши, Тейлор, Дарбу, sin x..."
              className="w-full rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] pl-9 pr-3 py-2 text-sm text-[#141923] dark:text-[#E6EDF3] placeholder:text-[#8B949E] focus:border-[#1E40AF] dark:focus:border-[#60A5FA]"
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="catalog-topic" className="sr-only">
              Тема
            </label>
            <select
              id="catalog-topic"
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value as TopicId | 'all')}
              className="w-full rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] px-3 py-2 text-sm text-[#141923] dark:text-[#E6EDF3]"
            >
              <option value="all">Все темы ({topics.length})</option>
              <optgroup label="Отдельные темы с формулами">
                {topics
                  .filter((t) => t.group === 'formulas')
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.sections})
                    </option>
                  ))}
              </optgroup>
              <optgroup label="Теория по разделам учебника">
                {topics
                  .filter((t) => t.group === 'theory')
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.sections})
                    </option>
                  ))}
              </optgroup>
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="catalog-type" className="sr-only">
              Тип карточки
            </label>
            <select
              id="catalog-type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as CardType | 'all')}
              className="w-full rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] px-3 py-2 text-sm text-[#141923] dark:text-[#E6EDF3]"
            >
              {TYPE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Фильтр по статусу">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1E40AF] text-white dark:bg-[#3B82F6]'
                      : 'bg-[#F1F3F7] dark:bg-[#0D1117] text-[#5A6475] dark:text-[#8B949E] hover:text-[#141923] dark:hover:text-[#E6EDF3]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] px-2.5 py-1.5 text-xs font-medium text-[#5A6475] dark:text-[#8B949E] hover:text-[#141923] dark:hover:text-[#E6EDF3] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Экспорт JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] px-2.5 py-1.5 text-xs font-medium text-[#5A6475] dark:text-[#8B949E] hover:text-[#141923] dark:hover:text-[#E6EDF3] cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Импорт JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            {confirmReset ? (
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1 text-xs">
                <span className="text-rose-800 dark:text-rose-200">Сбросить прогресс?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="font-semibold text-rose-700 dark:text-rose-300 cursor-pointer"
                >
                  Да
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-[#5A6475] dark:text-[#8B949E] cursor-pointer"
                >
                  Нет
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] px-2.5 py-1.5 text-xs font-medium text-[#5A6475] dark:text-[#8B949E] hover:text-rose-700 dark:hover:text-rose-400 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Сброс
              </button>
            )}
          </div>
        </div>

        {importFeedback && (
          <div
            role="status"
            className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs ${
              importFeedback.kind === 'ok'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
            }`}
          >
            <span>{importFeedback.text}</span>
            <button
              type="button"
              onClick={() => setImportFeedback(null)}
              aria-label="Закрыть уведомление"
              className="cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* Cards List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E2E6EC] dark:border-[#2A313C] bg-white dark:bg-[#161B22] p-12 text-center space-y-2">
          <p className="font-serif text-lg font-medium text-[#141923] dark:text-[#E6EDF3]">
            Ничего не найдено
          </p>
          <p className="text-sm text-[#5A6475] dark:text-[#8B949E]">
            Попробуйте изменить запрос или сбросить фильтры.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((card) => {
            const status = getCardStatus(progress[card.id]);
            const bookmarked = bookmarks.includes(card.id);

            return (
              <article
                key={card.id}
                className="flex flex-col justify-between rounded-xl border border-[#E2E6EC] dark:border-[#2A313C] bg-white dark:bg-[#161B22] p-5 hover:border-[#1E40AF]/40 dark:hover:border-[#60A5FA]/40 transition-colors"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-medium text-[#5A6475] dark:text-[#8B949E] tabular-nums">
                      {card.section}
                      {!card.section
                        .toLowerCase()
                        .includes(CARD_TYPE_LABELS[card.type].toLowerCase().slice(0, 4))
                        ? ` · ${CARD_TYPE_LABELS[card.type]}`
                        : ''}
                      {` · ${STATUS_LABELS[status]}`}
                    </p>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(card.id)}
                      aria-label={bookmarked ? 'Убрать из избранного' : 'В избранное'}
                      className={`shrink-0 cursor-pointer ${
                        bookmarked
                          ? 'text-amber-500'
                          : 'text-[#8B949E] hover:text-[#141923] dark:hover:text-[#E6EDF3]'
                      }`}
                    >
                      <Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPreviewCard(card)}
                    className="block w-full text-left cursor-pointer group"
                  >
                    <h2 className="font-serif text-base sm:text-lg font-semibold leading-snug text-[#141923] dark:text-[#E6EDF3] group-hover:text-[#1E40AF] dark:group-hover:text-[#60A5FA] transition-colors">
                      {card.title}
                    </h2>
                    <div className="mt-2 text-sm text-[#5A6475] dark:text-[#8B949E] line-clamp-2 overflow-hidden">
                      <MathText text={card.question} />
                    </div>
                  </button>
                </div>

                <div className="mt-4 pt-3 border-t border-[#EBEEF3] dark:border-[#232933] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewCard(card)}
                    className="text-xs font-medium text-[#1E40AF] dark:text-[#60A5FA] hover:underline cursor-pointer"
                  >
                    Открыть карточку
                  </button>

                  {card.isCustom && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCard(card);
                          setModalOpen(true);
                        }}
                        aria-label={`Редактировать ${card.title}`}
                        className="text-[#5A6475] hover:text-[#141923] dark:text-[#8B949E] dark:hover:text-[#E6EDF3] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomCard(card.id)}
                        aria-label={`Удалить ${card.title}`}
                        className="text-[#5A6475] hover:text-rose-600 dark:text-[#8B949E] dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {previewCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-card-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setPreviewCard(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E2E6EC] dark:border-[#2A313C] bg-white dark:bg-[#161B22] p-6 sm:p-8 shadow-xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#5A6475] dark:text-[#8B949E] tabular-nums">
                  {previewCard.section}
                  {!previewCard.section
                    .toLowerCase()
                    .includes(CARD_TYPE_LABELS[previewCard.type].toLowerCase().slice(0, 4))
                    ? ` · ${CARD_TYPE_LABELS[previewCard.type]}`
                    : ''}
                  {previewCard.page ? ` · ${previewCard.page}` : ''}
                </p>
                <h2
                  id="preview-card-title"
                  className="font-serif text-xl sm:text-2xl font-semibold text-[#141923] dark:text-[#E6EDF3]"
                >
                  {previewCard.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewCard(null)}
                aria-label="Закрыть просмотр"
                className="rounded-lg p-1.5 text-[#5A6475] hover:bg-[#F1F3F7] dark:text-[#8B949E] dark:hover:bg-[#1E242D] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#5A6475] dark:text-[#8B949E]">
                Вопрос
              </p>
              <div className="text-sm sm:text-base text-[#141923] dark:text-[#E6EDF3]">
                <MathText text={previewCard.question} />
              </div>
            </div>

            <div className="space-y-1.5 border-t border-[#EBEEF3] dark:border-[#232933] pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#1E40AF] dark:text-[#60A5FA]">
                Ответ / формулировка
              </p>
              <div className="text-sm sm:text-base text-[#141923] dark:text-[#E6EDF3]">
                <MathText text={previewCard.answer} />
              </div>
            </div>

            {previewCard.diagram && <MathDiagram id={previewCard.diagram} />}

            {previewCard.proof && (
              <div className="rounded-xl border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#5A6475] dark:text-[#8B949E]">
                  Доказательство / вывод
                </p>
                <div className="text-sm text-[#141923] dark:text-[#E6EDF3]">
                  <MathText text={previewCard.proof} />
                </div>
              </div>
            )}

            {previewCard.note && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/25 px-4 py-3 text-sm text-amber-950 dark:text-amber-200">
                <span className="font-semibold">Примечание: </span>
                <MathText text={previewCard.note} className="inline space-y-1" />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const chosen = previewCard;
                  setPreviewCard(null);
                  onStartWithCards([chosen], chosen.title);
                }}
                className="rounded-lg bg-[#1E40AF] dark:bg-[#3B82F6] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D358A] dark:hover:bg-[#2563EB] cursor-pointer"
              >
                Учить эту карточку
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Custom Card Modal */}
      {modalOpen && (
        <CardModal
          topics={topics}
          editingCard={editingCard}
          onClose={() => {
            setModalOpen(false);
            setEditingCard(null);
          }}
          onSave={(card) => {
            onSaveCustomCard(card);
            setModalOpen(false);
            setEditingCard(null);
          }}
        />
      )}
    </div>
  );
}
