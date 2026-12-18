import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CARD_TYPE_LABELS, type CardType, type Flashcard, type Topic, type TopicId } from '../types';
import { hasBalancedMathDelimiters } from '../utils/mathText';
import { MathText } from './MathText';

interface CardModalProps {
  topics: Topic[];
  editingCard: Flashcard | null;
  onClose: () => void;
  onSave: (card: Flashcard) => void;
}

export function CardModal({ topics, editingCard, onClose, onSave }: CardModalProps) {
  const [topicId, setTopicId] = useState<TopicId>(editingCard?.topicId ?? topics[0].id);
  const [type, setType] = useState<CardType>(editingCard?.type ?? 'theorem');
  const [section, setSection] = useState(editingCard?.section ?? 'Своя');
  const [title, setTitle] = useState(editingCard?.title ?? '');
  const [question, setQuestion] = useState(editingCard?.question ?? '');
  const [answer, setAnswer] = useState(editingCard?.answer ?? '');
  const [proof, setProof] = useState(editingCard?.proof ?? '');
  const [hint, setHint] = useState(editingCard?.hint ?? '');
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: string[] = [];
    if (!title.trim()) nextErrors.push('Укажите заголовок карточки.');
    if (!question.trim()) nextErrors.push('Заполните текст вопроса.');
    if (!answer.trim()) nextErrors.push('Заполните ответ или формулировку.');
    if (question.trim() && !hasBalancedMathDelimiters(question)) {
      nextErrors.push('В вопросе непарные символы $ или $$.');
    }
    if (answer.trim() && !hasBalancedMathDelimiters(answer)) {
      nextErrors.push('В ответе непарные символы $ или $$.');
    }
    if (proof.trim() && !hasBalancedMathDelimiters(proof)) {
      nextErrors.push('В доказательстве непарные символы $ или $$.');
    }

    if (nextErrors.length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSave({
      id: editingCard?.id ?? `custom-${Date.now()}`,
      topicId,
      type,
      section: section.trim() || 'Своя',
      title: title.trim(),
      question: question.trim(),
      answer: answer.trim(),
      proof: proof.trim() || undefined,
      hint: hint.trim() || undefined,
      isCustom: true,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-card-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E2E6EC] dark:border-[#2A313C] bg-white dark:bg-[#161B22] p-6 sm:p-8 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#EBEEF3] dark:border-[#232933] pb-4 mb-5">
          <h2
            id="custom-card-modal-title"
            className="font-serif text-xl sm:text-2xl font-semibold text-[#141923] dark:text-[#E6EDF3]"
          >
            {editingCard ? 'Редактировать карточку' : 'Новая карточка'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть форму"
            className="rounded-lg p-1.5 text-[#5A6475] hover:bg-[#F1F3F7] dark:text-[#8B949E] dark:hover:bg-[#1E242D] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errors.length > 0 && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-800 dark:text-rose-200 space-y-1"
            >
              {errors.map((err, i) => (
                <p key={i}>{err}</p>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1 text-xs font-medium text-[#5A6475] dark:text-[#8B949E]">
              <span>Тема</span>
              <select
                value={topicId}
                onChange={(e) => setTopicId(e.target.value as TopicId)}
                className="w-full rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] px-3 py-2 text-sm text-[#141923] dark:text-[#E6EDF3]"
              >
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-[#5A6475] dark:text-[#8B949E]">
              <span>Тип</span>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as CardType)}
                className="w-full rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] px-3 py-2 text-sm text-[#141923] dark:text-[#E6EDF3]"
              >
                {(Object.keys(CARD_TYPE_LABELS) as CardType[]).map((k) => (
                  <option key={k} value={k}>
                    {CARD_TYPE_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-[#5A6475] dark:text-[#8B949E]">
              <span>Пункт / метка</span>
              <input
                type="text"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                placeholder="п. 10"
                className="w-full rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] px-3 py-2 text-sm text-[#141923] dark:text-[#E6EDF3]"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs font-medium text-[#5A6475] dark:text-[#8B949E]">
            <span>Заголовок *</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: Неравенство Бернулли"
              className="w-full rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] px-3 py-2 text-sm text-[#141923] dark:text-[#E6EDF3]"
            />
          </label>

          <label className="block space-y-1 text-xs font-medium text-[#5A6475] dark:text-[#8B949E]">
            <span>Вопрос * (можно использовать LaTeX в $...$ или $$...$$)</span>
            <textarea
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Сформулируйте неравенство Бернулли для $x \geqslant -1$ и $n \in \mathbb{N}$."
              className="w-full rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] px-3 py-2 text-sm text-[#141923] dark:text-[#E6EDF3]"
            />
          </label>

          <label className="block space-y-1 text-xs font-medium text-[#5A6475] dark:text-[#8B949E]">
            <span>Ответ / формулировка *</span>
            <textarea
              rows={3}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="$$(1 + x)^n \geqslant 1 + nx$$"
              className="w-full rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] px-3 py-2 text-sm text-[#141923] dark:text-[#E6EDF3]"
            />
          </label>

          <label className="block space-y-1 text-xs font-medium text-[#5A6475] dark:text-[#8B949E]">
            <span>Доказательство / вывод (необязательно)</span>
            <textarea
              rows={3}
              value={proof}
              onChange={(e) => setProof(e.target.value)}
              className="w-full rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] px-3 py-2 text-sm text-[#141923] dark:text-[#E6EDF3]"
            />
          </label>

          <label className="block space-y-1 text-xs font-medium text-[#5A6475] dark:text-[#8B949E]">
            <span>Подсказка (необязательно)</span>
            <input
              type="text"
              value={hint}
              onChange={(e) => setHint(e.target.value)}
              className="w-full rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] px-3 py-2 text-sm text-[#141923] dark:text-[#E6EDF3]"
            />
          </label>

          {(question.trim() || answer.trim()) && (
            <div className="rounded-xl border border-[#E2E6EC] dark:border-[#2A313C] bg-[#F7F8FA] dark:bg-[#0D1117] p-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#5A6475] dark:text-[#8B949E]">
                Предпросмотр формул
              </p>
              {question.trim() && (
                <div className="text-sm text-[#141923] dark:text-[#E6EDF3]">
                  <MathText text={question} />
                </div>
              )}
              {answer.trim() && (
                <div className="text-sm text-[#141923] dark:text-[#E6EDF3] border-t border-[#E2E6EC] dark:border-[#2A313C] pt-2">
                  <MathText text={answer} />
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E2E6EC] dark:border-[#2A313C] px-4 py-2 text-sm font-medium text-[#5A6475] dark:text-[#8B949E] hover:text-[#141923] dark:hover:text-[#E6EDF3] cursor-pointer"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1E40AF] dark:bg-[#3B82F6] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D358A] dark:hover:bg-[#2563EB] cursor-pointer"
            >
              {editingCard ? 'Сохранить изменения' : 'Создать карточку'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
