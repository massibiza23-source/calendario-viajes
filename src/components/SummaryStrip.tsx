import React, {useEffect, useRef, useState} from 'react';
import {Check, Minus, Pencil, Plus, Users} from 'lucide-react';
import type {MonthDescriptor} from '../types/calendar';
import {
  DEFAULT_BRL_PER_EUR,
  eurToBrl,
  formatEurosStrict,
  formatReaisStrict,
} from '../utils/calendarUtils';

interface SummaryStripProps {
  budget: number;
  peopleCount: number;
  totalSpent: number;
  monthSpent: number;
  activeMonth: MonthDescriptor;
  tripsCount: number;
  brlPerEur?: number;
  showBrl?: boolean;
  onUpdateBudget: (newBudget: number) => void;
  onUpdatePeopleCount: (newCount: number) => void;
  onUpdateBrlPerEur?: (newRate: number) => void;
  onToggleShowBrl?: () => void;
}

export const SummaryStrip: React.FC<SummaryStripProps> = ({
  budget,
  peopleCount,
  totalSpent,
  monthSpent,
  activeMonth,
  tripsCount,
  brlPerEur = DEFAULT_BRL_PER_EUR,
  showBrl = true,
  onUpdateBudget,
  onUpdatePeopleCount,
  onUpdateBrlPerEur,
  onToggleShowBrl,
}) => {
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(String(budget));
  const [rateDraft, setRateDraft] = useState(String(brlPerEur));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setBudgetDraft(String(budget));
  }, [budget]);

  useEffect(() => {
    setRateDraft(String(brlPerEur));
  }, [brlPerEur]);

  useEffect(() => {
    if (isEditingBudget) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditingBudget]);

  const safePeople = Math.max(1, peopleCount);
  const remaining = budget - totalSpent;
  const isOverBudget = budget > 0 && remaining < 0;
  const ratio = budget > 0 ? Math.min(100, Math.round((totalSpent / budget) * 100)) : 0;

  const commitBudget = () => {
    const normalized = budgetDraft.replace(',', '.').trim();
    const parsed = Number(normalized);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onUpdateBudget(Math.round(parsed * 100) / 100);
    } else {
      setBudgetDraft(String(budget));
    }
    setIsEditingBudget(false);
  };

  const handleRateChange = (raw: string) => {
    setRateDraft(raw);
    const parsed = Number(raw.replace(',', '.').trim());
    if (Number.isFinite(parsed) && parsed > 0 && parsed <= 1000 && onUpdateBrlPerEur) {
      onUpdateBrlPerEur(Math.round(parsed * 10000) / 10000);
    }
  };

  return (
    <section
      id="resumen"
      aria-label="Resumen acumulado del calendario"
      className="rounded-2xl border border-stone-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4">
        {/* 1. Presupuesto + Nº Personas */}
        <div className="border-b border-r border-stone-200 p-3.5 sm:p-5 lg:border-b-0 dark:border-zinc-800">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-medium text-stone-500 sm:text-xs dark:text-zinc-400">
              Presupuesto
            </span>
            {!isEditingBudget && (
              <button
                type="button"
                onClick={() => setIsEditingBudget(true)}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-blue-700 transition-colors hover:bg-blue-50 sm:min-h-[32px] sm:px-2 sm:text-xs dark:text-blue-400 dark:hover:bg-blue-950/50 whitespace-nowrap shrink-0"
              >
                <Pencil className="h-3 w-3" />
                <span>Editar</span>
              </button>
            )}
          </div>

          {isEditingBudget ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                commitBudget();
              }}
              className="mt-1.5 flex items-center gap-1.5"
            >
              <div className="relative flex-1 min-w-0">
                <input
                  ref={inputRef}
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={budgetDraft}
                  onChange={(e) => setBudgetDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setBudgetDraft(String(budget));
                      setIsEditingBudget(false);
                    }
                  }}
                  aria-label="Presupuesto total en euros"
                  className="font-mono-num w-full rounded-lg border border-blue-500 bg-stone-50 px-2.5 py-1.5 pr-6 text-base font-semibold text-stone-900 focus:outline-none sm:text-lg dark:border-blue-400 dark:bg-zinc-950 dark:text-zinc-100"
                />
                <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-stone-500 dark:text-zinc-400">
                  €
                </span>
              </div>
              <button
                type="submit"
                aria-label="Guardar presupuesto"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 shrink-0"
              >
                <Check className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <div>
              <button
                type="button"
                onClick={() => setIsEditingBudget(true)}
                className="mt-1 block text-left font-mono-num text-lg font-bold tracking-tight text-stone-900 hover:text-blue-700 sm:mt-1.5 sm:text-2xl dark:text-zinc-100 dark:hover:text-blue-400"
                title="Pulsa para cambiar el presupuesto"
              >
                {formatEurosStrict(budget)}
              </button>
              {showBrl && budget > 0 && (
                <span className="font-mono-num block text-[11px] font-medium text-emerald-700 sm:text-xs dark:text-emerald-400">
                  {formatReaisStrict(eurToBrl(budget, brlPerEur))}
                </span>
              )}
            </div>
          )}

          {/* Nº de personas stepper */}
          <div className="mt-2 flex items-center justify-between gap-2 pt-0.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600 sm:text-xs dark:text-zinc-400">
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span>Personas</span>
            </span>
            <div className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-stone-100/80 p-0.5 dark:border-zinc-700 dark:bg-zinc-950">
              <button
                type="button"
                disabled={safePeople <= 1}
                onClick={() => onUpdatePeopleCount(Math.max(1, safePeople - 1))}
                aria-label="Restar una persona"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-800 shadow-2xs transition-colors hover:bg-stone-100 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 disabled:pointer-events-none disabled:opacity-35 sm:h-8 sm:w-8 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono-num min-w-[26px] text-center text-xs font-bold text-stone-900 dark:text-zinc-100">
                {safePeople}
              </span>
              <button
                type="button"
                disabled={safePeople >= 99}
                onClick={() => onUpdatePeopleCount(Math.min(99, safePeople + 1))}
                aria-label="Sumar una persona"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-800 shadow-2xs transition-colors hover:bg-stone-100 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 disabled:pointer-events-none disabled:opacity-35 sm:h-8 sm:w-8 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* 2. Gasto acumulado € y R$ */}
        <div className="border-b border-stone-200 p-3.5 sm:p-5 lg:border-b-0 lg:border-r dark:border-zinc-800">
          <span className="block text-[11px] font-medium text-stone-500 sm:text-xs dark:text-zinc-400">
            Acumulado 26–27
          </span>
          <p className="mt-1 font-mono-num text-lg font-bold tracking-tight text-stone-900 sm:mt-1.5 sm:text-2xl dark:text-zinc-100">
            {formatEurosStrict(totalSpent)}
          </p>
          {showBrl && (
            <p className="mt-0.5 font-mono-num text-[11px] font-semibold text-emerald-700 sm:text-xs dark:text-emerald-400">
              {formatReaisStrict(eurToBrl(totalSpent, brlPerEur))}
            </p>
          )}
          <p className="mt-0.5 font-mono-num text-[11px] text-stone-500 sm:text-xs dark:text-zinc-400">
            {budget > 0 ? `${ratio}% del presupuesto` : 'Todo el calendario'}
          </p>
        </div>

        {/* 3. Disponible */}
        <div className="border-r border-stone-200 p-3.5 sm:p-5 dark:border-zinc-800">
          <div className="flex items-center justify-between gap-1">
            <span className="truncate text-[11px] font-medium text-stone-500 sm:text-xs dark:text-zinc-400">
              {isOverBudget ? 'Excedido' : 'Disponible'}
            </span>
            {budget > 0 && (
              <span
                className={`text-[10px] font-semibold sm:text-xs shrink-0 ${
                  isOverBudget
                    ? 'text-red-700 dark:text-red-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {isOverBudget ? 'Sobre límite' : 'En margen'}
              </span>
            )}
          </div>
          <p
            className={`mt-1 font-mono-num text-lg font-bold tracking-tight sm:mt-1.5 sm:text-2xl ${
              isOverBudget
                ? 'text-red-700 dark:text-red-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {budget > 0 ? formatEurosStrict(remaining) : '—'}
          </p>
          {showBrl && budget > 0 && (
            <p className="mt-0.5 font-mono-num text-[11px] font-medium text-stone-600 sm:text-xs dark:text-zinc-400">
              {formatReaisStrict(eurToBrl(remaining, brlPerEur))}
            </p>
          )}
          {budget > 0 ? (
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-100 sm:mt-2 dark:bg-zinc-800">
              <div
                className={`h-full transition-all duration-300 ${
                  isOverBudget
                    ? 'bg-red-600 dark:bg-red-500'
                    : 'bg-emerald-600 dark:bg-emerald-500'
                }`}
                style={{width: `${ratio}%`}}
              />
            </div>
          ) : (
            <p className="mt-0.5 text-[11px] text-stone-500 sm:mt-1 sm:text-xs dark:text-zinc-400">
              Fija presupuesto
            </p>
          )}
        </div>

        {/* 4. Gasto del mes actual */}
        <div className="p-3.5 sm:p-5">
          <span className="block truncate text-[11px] font-medium text-stone-500 sm:text-xs dark:text-zinc-400">
            {activeMonth.name} {activeMonth.year}
          </span>
          <p className="mt-1 font-mono-num text-lg font-bold tracking-tight text-blue-700 sm:mt-1.5 sm:text-2xl dark:text-blue-400">
            {formatEurosStrict(monthSpent)}
          </p>
          {showBrl && (
            <p className="mt-0.5 font-mono-num text-[11px] font-semibold text-emerald-700 sm:text-xs dark:text-emerald-400">
              {formatReaisStrict(eurToBrl(monthSpent, brlPerEur))}
            </p>
          )}
          <p className="mt-0.5 font-mono-num text-[11px] text-stone-500 sm:text-xs dark:text-zinc-400">
            {tripsCount === 0
              ? 'Sin viajes'
              : tripsCount === 1
                ? '1 viaje marcado'
                : `${tripsCount} viajes`}
          </p>
        </div>
      </div>

      {/* Dual Currency € / R$ Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-stone-200 bg-stone-50/70 px-3.5 py-2.5 sm:px-5 dark:border-zinc-800 dark:bg-zinc-950/60">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
            Moneda (€ y reales R$):
          </span>
          {onToggleShowBrl && (
            <button
              type="button"
              onClick={onToggleShowBrl}
              aria-pressed={showBrl}
              className={`inline-flex min-h-[30px] items-center rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                showBrl
                  ? 'border-emerald-700 bg-emerald-700 text-white dark:border-emerald-500 dark:bg-emerald-600'
                  : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              {showBrl ? '€ y R$ visibles' : 'Solo €'}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <label
            htmlFor="exchange-rate-brl"
            className="text-xs font-medium text-stone-600 dark:text-zinc-400"
          >
            Cambio: <span className="font-mono-num font-semibold">1 € =</span>
          </label>
          <input
            id="exchange-rate-brl"
            type="number"
            min="0.01"
            max="1000"
            step="0.01"
            inputMode="decimal"
            value={rateDraft}
            onChange={(e) => handleRateChange(e.target.value)}
            onBlur={() => setRateDraft(String(brlPerEur))}
            aria-label="Tipo de cambio de 1 euro a reales brasileños"
            className="font-mono-num w-20 rounded-lg border border-stone-300 bg-white px-2 py-1 text-right text-xs font-semibold text-stone-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          />
          <span className="font-mono-num text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            R$
          </span>
        </div>
      </div>
    </section>
  );
};
