import { AlertCircle, Eye, Info, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type {
  PracticeCategory,
  PracticeCategoryId,
  PracticeQuestion,
  PracticeTopic,
  PracticeTopicId,
} from '../types';
import { hasBalancedMathDelimiters } from '../utils/mathText';
import { MathText } from './MathText';

interface PracticeModalProps {
  categories: PracticeCategory[];
  topics: PracticeTopic[];
  initial?: PracticeQuestion | null;
  onSave: (question: PracticeQuestion) => void;
  onClose: () => void;
}

export function PracticeModal({
  categories,
  topics,
  initial,
  onSave,
  onClose,
}: PracticeModalProps) {
  const defaultTopicId: PracticeTopicId =
    initial?.topicId ??
    (initial?.categoryId === 'derivatives'
      ? 'derivatives'
      : initial?.categoryId === 'integrals'
        ? 'integrals'
        : 'limits');

  const [topicId, setTopicId] = useState<PracticeTopicId>(defaultTopicId);
  const [categoryId, setCategoryId] = useState<PracticeCategoryId>(
    initial?.categoryId ?? topics.find((t) => t.id === defaultTopicId)?.categoryId ?? 'limits'
  );
  const [label, setLabel] = useState(initial?.label ?? '');
  const [subsection, setSubsection] = useState(initial?.subsection ?? 'Свои задачи');
  const [prompt, setPrompt] = useState(initial?.prompt ?? '');
  const [options, setOptions] = useState<string[]>(
    initial?.options.length === 4 ? [...initial.options] : ['', '', '', '']
  );
  const [correctIndex, setCorrectIndex] = useState<number>(initial?.correctIndex ?? 0);
  const [hint, setHint] = useState(initial?.hint ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [showPreview, setShowPreview] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleTopicChange = (nextTopicId: PracticeTopicId) => {
    setTopicId(nextTopicId);
    const match = topics.find((t) => t.id === nextTopicId);
    if (match) {
      setCategoryId(match.categoryId);
    }
  };

  const handleOptionChange = (idx: number, value: string) => {
    setOptions((prev) => prev.map((opt, i) => (i === idx ? value : opt)));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: string[] = [];

    if (!label.trim()) {
      nextErrors.push('Укажите номер или название задачи (например, «№ 12»).');
    }
    if (!prompt.trim()) {
      nextErrors.push('Введите условие задачи.');
    }
    const trimmedOpts = options.map((o) => o.trim());
    if (trimmedOpts.some((o) => !o)) {
      nextErrors.push('Заполните все 4 варианта ответа.');
    } else if (new Set(trimmedOpts).size < 4) {
      nextErrors.push('Варианты ответа должны различаться.');
    }
    if (!hint.trim()) {
      nextErrors.push('Введите подсказку-решение для самопроверки.');
    }

    const mathFields: [string, string][] = [
      ['условие', prompt],
      ['решение-подсказка', hint],
      ['примечание', note],
      ...options.map((o, i): [string, string] => [`вариант ${i + 1}`, o]),
    ];
    for (const [name, value] of mathFields) {
      if (value && !hasBalancedMathDelimiters(value)) {
        nextErrors.push(`Непарные разделители $ или $$ в поле «${name}».`);
      }
    }

    if (nextErrors.length > 0) {
      setErrors(nextErrors);
      return;
    }

    const id =
      initial?.id ?? `custom-pr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

    const selectedTopic = topics.find((t) => t.id === topicId);

    onSave({
      id,
      categoryId: selectedTopic?.categoryId ?? categoryId,
      topicId,
      source: 'custom',
      subsection: subsection.trim() || selectedTopic?.shortTitle || 'Свои задачи',
      label: label.trim(),
      page: initial?.page,
      prompt: prompt.trim(),
      options: trimmedOpts,
      correctIndex,
      hint: hint.trim(),
      note: note.trim() || undefined,
      isCustom: true,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="practice-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="my-auto w-full max-w-2xl rounded-2xl border border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF] dark:bg-[#161B22] shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E2E6EC] dark:border-[#2A313C] px-6 py-4">
          <h2
            id="practice-modal-title"
            className="font-serif text-xl font-semibold text-[#141923] dark:text-[#E6EDF3]"
          >
            {initial ? 'Редактировать задачу' : 'Добавить задачу в практику'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="rounded-lg p-1.5 text-[#5A6475] hover:bg-[#F1F3F7] dark:text-[#8B949E] dark:hover:bg-[#21262D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <p className="flex items-start gap-2 rounded-xl border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] px-3.5 py-2.5 text-xs text-[#5A6475] dark:text-[#8B949E]">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#1E40AF] dark:text-[#60A5FA]" />
            <span>
              Задача сохраняется локально только в этом браузере и не появится у других пользователей на GitHub Pages. Передать её можно через экспорт и импорт JSON в каталоге.
            </span>
          </p>

          {errors.length > 0 && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-3.5 text-sm text-rose-800 dark:text-rose-200 space-y-1"
            >
              {errors.map((err, i) => (
                <p key={i} className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{err}</span>
                </p>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#5A6475] dark:text-[#8B949E]">
                Тема учебника
              </span>
              <select
                value={topicId}
                onChange={(e) => handleTopicChange(e.target.value as PracticeTopicId)}
                className="w-full rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF] dark:bg-[#0D1117] px-3 py-2 text-sm text-[#141923] dark:text-[#E6EDF3]"
              >
                {categories.map((cat) => (
                  <optgroup key={cat.id} label={cat.title}>
                    {topics
                      .filter((t) => t.categoryId === cat.id)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.shortTitle} ({t.sections})
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#5A6475] dark:text-[#8B949E]">
                Номер / название
              </span>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Например, Демидович № 480"
                className="w-full rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF] dark:bg-[#0D1117] px-3 py-2 text-sm text-[#141923] dark:text-[#E6EDF3]"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#5A6475] dark:text-[#8B949E]">
              Подтема (необязательно)
            </span>
            <input
              type="text"
              value={subsection}
              onChange={(e) => setSubsection(e.target.value)}
              placeholder="Например, Интегрирование по частям"
              className="w-full rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF] dark:bg-[#0D1117] px-3 py-2 text-sm text-[#141923] dark:text-[#E6EDF3]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#5A6475] dark:text-[#8B949E]">
              Условие задачи (поддерживается LaTeX: $...$ и $$...$$)
            </span>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Вычислите предел $$\lim_{x\to 0} \frac{\sin 3x}{x}.$$"
              className="w-full rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF] dark:bg-[#0D1117] px-3 py-2 text-sm text-[#141923] dark:text-[#E6EDF3] font-mono"
            />
          </label>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#5A6475] dark:text-[#8B949E]">
              Варианты ответа (отметьте правильный)
            </span>
            {options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2.5">
                <input
                  type="radio"
                  name="correct-option"
                  checked={correctIndex === idx}
                  onChange={() => setCorrectIndex(idx)}
                  aria-label={`Отметить вариант ${idx + 1} как правильный`}
                  className="h-4 w-4 accent-[#1E40AF] dark:accent-[#60A5FA] cursor-pointer"
                />
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => handleOptionChange(idx, e.target.value)}
                  placeholder={`Вариант ${idx + 1}, например $3$`}
                  className="flex-1 rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF] dark:bg-[#0D1117] px-3 py-1.5 text-sm text-[#141923] dark:text-[#E6EDF3] font-mono"
                />
              </div>
            ))}
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#5A6475] dark:text-[#8B949E]">
              Подсказка (пошаговое решение)
            </span>
            <textarea
              rows={4}
              value={hint}
              onChange={(e) => setHint(e.target.value)}
              placeholder="Пошаговое решение с формулами LaTeX..."
              className="w-full rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF] dark:bg-[#0D1117] px-3 py-2 text-sm text-[#141923] dark:text-[#E6EDF3] font-mono"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#5A6475] dark:text-[#8B949E]">
              Примечание (необязательно)
            </span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Например, источник задачи или поправка к опечатке"
              className="w-full rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF] dark:bg-[#0D1117] px-3 py-2 text-sm text-[#141923] dark:text-[#E6EDF3]"
            />
          </label>

          {showPreview && (prompt.trim() || hint.trim()) && (
            <div className="rounded-xl border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] p-4 space-y-3">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#5A6475] dark:text-[#8B949E]">
                Предпросмотр
              </p>
              {prompt.trim() && <MathText text={prompt} className="text-sm" />}
              {hint.trim() && (
                <div className="border-t border-[#E2E6EC] dark:border-[#2A313C] pt-3">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#1E40AF] dark:text-[#60A5FA] mb-1">
                    Решение
                  </p>
                  <MathText text={hint} className="text-sm" />
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E6EC] dark:border-[#2A313C]">
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] px-3 py-2 text-sm text-[#5A6475] hover:bg-[#F1F3F7] dark:text-[#8B949E] dark:hover:bg-[#21262D] cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              {showPreview ? 'Скрыть предпросмотр' : 'Предпросмотр'}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2 text-sm text-[#5A6475] hover:bg-[#F1F3F7] dark:text-[#8B949E] dark:hover:bg-[#21262D] cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#1E40AF] hover:bg-[#1D358A] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] px-4 py-2 text-sm font-medium text-white cursor-pointer"
              >
                {initial ? 'Сохранить' : 'Добавить'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
