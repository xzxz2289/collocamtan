import type { ViewId } from '../types';

interface AppHeaderProps {
  view: ViewId;
  onNavigate: (view: ViewId) => void;
  onStartDueSession: () => void;
}

const NAV_ITEMS: { id: ViewId; label: string }[] = [
  { id: 'overview', label: 'Обзор' },
  { id: 'study', label: 'Тренировка' },
  { id: 'practice', label: 'Практика' },
  { id: 'catalog', label: 'Каталог' },
];

export function AppHeader({ view, onNavigate, onStartDueSession }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E6EC] dark:border-[#2A313C] bg-[#FFFFFF]/90 dark:bg-[#0D1117]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#141923] dark:text-[#E6EDF3] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Матанализ
        </button>

        <nav aria-label="Основная навигация" className="flex items-center gap-0.5 sm:gap-2 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`rounded-lg px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1E40AF]/10 text-[#1E40AF] dark:bg-[#60A5FA]/15 dark:text-[#60A5FA]'
                    : 'text-[#5A6475] hover:text-[#141923] hover:bg-[#F1F3F7] dark:text-[#8B949E] dark:hover:text-[#E6EDF3] dark:hover:bg-[#161B22]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onStartDueSession}
          className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#1E40AF] hover:bg-[#1D358A] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          Начать сессию
        </button>
      </div>
    </header>
  );
}
