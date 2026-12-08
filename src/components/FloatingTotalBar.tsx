import React, {useState} from 'react';
import {ChevronLeft, ChevronRight} from 'lucide-react';
import {
  DEFAULT_BRL_PER_EUR,
  eurToBrl,
  formatEurosStrict,
  formatReaisStrict,
} from '../utils/calendarUtils';

interface FloatingTotalBarProps {
  totalSpent: number;
  budget: number;
  brlPerEur?: number;
  showBrl?: boolean;
  hidden?: boolean;
  onOpenSummary: () => void;
}

export const FloatingTotalBar: React.FC<FloatingTotalBarProps> = ({
  totalSpent,
  budget,
  brlPerEur = DEFAULT_BRL_PER_EUR,
  showBrl = true,
  hidden = false,
  onOpenSummary,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  if (hidden) return null;

  const isOverBudget = budget > 0 && totalSpent > budget;
  const ratio = budget > 0 ? Math.min(100, Math.round((totalSpent / budget) * 100)) : 0;
  const brlTotal = eurToBrl(totalSpent, brlPerEur);

  return (
    <aside
      aria-label="Total completo flotante"
      className="pointer-events-none fixed right-2.5 bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.5rem)] z-30 sm:right-5 sm:bottom-[calc(4rem+env(safe-area-inset-bottom)+0.75rem)]"
    >
      {collapsed ? (
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="Mostrar total completo"
          title={`Total completo: ${formatEurosStrict(totalSpent)}${showBrl ? ` · ${formatReaisStrict(brlTotal)}` : ''}`}
          className="pointer-events-auto inline-flex h-8 items-center gap-1 rounded-xl border border-stone-200/90 bg-white/88 px-2 text-[11px] font-semibold text-stone-700 shadow-xs backdrop-blur-md transition-colors hover:bg-white dark:border-zinc-700/90 dark:bg-zinc-900/88 dark:text-zinc-200 dark:hover:bg-zinc-900"
        >
          <ChevronLeft className="h-3.5 w-3.5 text-stone-500 dark:text-zinc-400" />
          <span className="font-mono-num">{showBrl ? '€ / R$' : '€'}</span>
        </button>
      ) : (
        <div className="pointer-events-auto relative overflow-hidden rounded-xl border border-stone-200/95 bg-white/90 shadow-sm backdrop-blur-md dark:border-zinc-700/90 dark:bg-zinc-900/90">
          <div className="flex items-center">
            <button
              type="button"
              onClick={onOpenSummary}
              title={
                budget > 0
                  ? `Total completo: ${formatEurosStrict(totalSpent)}${showBrl ? ` (${formatReaisStrict(brlTotal)})` : ''} (${ratio}% de ${formatEurosStrict(budget)}) · Pulsa para ver el resumen`
                  : 'Total completo de todo el calendario · Pulsa para ver el resumen'
              }
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-left transition-colors hover:bg-stone-100/70 sm:gap-2 sm:px-3 sm:py-2 dark:hover:bg-zinc-800/70"
            >
              <span className="text-[10px] font-medium text-stone-500 sm:text-[11px] dark:text-zinc-400">
                Total
              </span>
              <div className="leading-tight">
                <span
                  className={`font-mono-num block text-xs font-bold tracking-tight sm:text-sm ${
                    isOverBudget
                      ? 'text-red-700 dark:text-red-400'
                      : 'text-blue-700 dark:text-blue-400'
                  }`}
                >
                  {formatEurosStrict(totalSpent)}
                </span>
                {showBrl && (
                  <span className="font-mono-num block text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                    {formatReaisStrict(brlTotal)}
                  </span>
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Minimizar total flotante"
              title="Minimizar"
              className="inline-flex h-8 w-6 items-center justify-center self-stretch border-l border-stone-200/80 text-stone-400 transition-colors hover:bg-stone-100/70 hover:text-stone-700 sm:w-7 dark:border-zinc-800 dark:text-zinc-500 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-200"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {budget > 0 && (
            <div
              aria-hidden="true"
              className="h-0.5 w-full bg-stone-200/70 dark:bg-zinc-800"
            >
              <div
                className={`h-full transition-all duration-300 ${
                  isOverBudget
                    ? 'bg-red-600 dark:bg-red-500'
                    : 'bg-emerald-600 dark:bg-emerald-500'
                }`}
                style={{width: `${ratio}%`}}
              />
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
