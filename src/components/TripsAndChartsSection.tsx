import React, {useMemo, useState} from 'react';
import {Calendar, Check, Eye, Minus, Pencil, Plus, Trash2, UserPlus, Users, X} from 'lucide-react';
import type {DayEntry, Trip} from '../types/calendar';
import {
  CALENDAR_MONTHS,
  DEFAULT_BRL_PER_EUR,
  TRIP_COLOR_STYLES,
  buildTripAutoSummary,
  eurToBrl,
  formatEuros,
  formatEurosStrict,
  formatReaisStrict,
  formatShortDateSpanish,
  formatTripDuration,
  getCategoryBreakdown,
  getMonthTotal,
  getTripDuration,
  mergeTravelerNames,
  parseTravelerNamesInput,
} from '../utils/calendarUtils';

import {AutoTripSummary} from './AutoTripSummary';

interface TripsAndChartsSectionProps {
  displayMode?: 'all' | 'summary' | 'trips' | 'charts';
  activeMonthId: string;
  days: Record<string, DayEntry>;
  trips: Trip[];
  budget: number;
  peopleCount: number;
  brlPerEur?: number;
  showBrl?: boolean;
  onJumpToMonth: (monthId: string) => void;
  onGoToCalendar?: () => void;
  onSelectDay: (dateKey: string) => void;
  onRenameTrip: (tripId: string, newName: string) => void;
  onUpdateTripPeopleCount: (tripId: string, count: number) => void;
  onUpdateTripTravelers: (tripId: string, travelers: string[]) => void;
  onAddTravelerToDay: (dateKey: string, travelerName: string, applyUntilDate?: string) => void;
  onDeleteTrip: (tripId: string) => void;
  onOpenPdfViewer: (tripId: string | null) => void;
}

export const TripsAndChartsSection: React.FC<TripsAndChartsSectionProps> = ({
  displayMode = 'all',
  activeMonthId,
  days,
  trips,
  budget,
  peopleCount,
  brlPerEur = DEFAULT_BRL_PER_EUR,
  showBrl = true,
  onJumpToMonth,
  onGoToCalendar,
  onSelectDay,
  onRenameTrip,
  onUpdateTripPeopleCount,
  onUpdateTripTravelers,
  onAddTravelerToDay,
  onDeleteTrip,
  onOpenPdfViewer,
}) => {
  const [hoveredMonthId, setHoveredMonthId] = useState<string | null>(null);
  const [categoryScope, setCategoryScope] = useState<'all' | 'month'>('all');
  const [editingTripId, setEditingTripId] = useState<string | null>(null);
  const [tripDraftName, setTripDraftName] = useState('');
  const [editingTravelersTripId, setEditingTravelersTripId] = useState<string | null>(null);
  const [tripTravelerDraft, setTripTravelerDraft] = useState('');
  const [confirmDeleteTripId, setConfirmDeleteTripId] = useState<string | null>(null);

  const sortedTrips = useMemo(
    () => [...trips].sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [trips],
  );

  const monthlySeries = useMemo(() => {
    return CALENDAR_MONTHS.map((m) => ({
      ...m,
      total: getMonthTotal(m.id, days),
    }));
  }, [days]);

  const maxMonthlySpend = useMemo(() => {
    const maxVal = Math.max(...monthlySeries.map((m) => m.total), 0);
    return maxVal > 0 ? maxVal : 100;
  }, [monthlySeries]);

  const totalCalendarSpend = useMemo(
    () => monthlySeries.reduce((acc, m) => acc + m.total, 0),
    [monthlySeries],
  );

  const categoryBreakdown = useMemo(
    () => getCategoryBreakdown(days, categoryScope === 'month' ? activeMonthId : undefined),
    [days, categoryScope, activeMonthId],
  );

  const categoryScopeTotal = useMemo(
    () => categoryBreakdown.reduce((acc, c) => acc + c.total, 0),
    [categoryBreakdown],
  );

  const inspectedMonth =
    monthlySeries.find((m) => m.id === (hoveredMonthId ?? activeMonthId)) ?? monthlySeries[0];

  const activeMonthDescriptor =
    CALENDAR_MONTHS.find((m) => m.id === activeMonthId) ?? CALENDAR_MONTHS[0];

  const showSummary = displayMode === 'all' || displayMode === 'summary';
  const showTrips = displayMode === 'all' || displayMode === 'trips';
  const showCharts = displayMode === 'all' || displayMode === 'charts';

  return (
    <div className="space-y-8">
      {/* Automatic Trip Summary of Everything Annotated */}
      {showSummary && (
        <AutoTripSummary
          days={days}
          trips={trips}
          peopleCount={peopleCount}
          brlPerEur={brlPerEur}
          showBrl={showBrl}
          onSelectDay={onSelectDay}
          onAddTravelerToDay={onAddTravelerToDay}
          onOpenPdfViewer={onOpenPdfViewer}
        />
      )}

      {/* Mis Viajes Section */}
      {showTrips && (
      <section
        id="viajes"
        aria-label="Lista de viajes marcados"
        className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-200 pb-4 dark:border-zinc-800">
          <div>
            <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-zinc-100">
              Viajes marcados
            </h2>
            <p className="mt-0.5 text-xs text-stone-500 dark:text-zinc-400">
              Duración automática en días y noches junto al gasto acumulado de cada viaje
            </p>
          </div>
          <span className="font-mono-num text-xs font-medium text-stone-500 dark:text-zinc-400">
            {sortedTrips.length === 1 ? '1 viaje' : `${sortedTrips.length} viajes`}
          </span>
        </div>

        {sortedTrips.length === 0 ? (
          <div className="py-8 text-center">
            <Calendar className="mx-auto h-7 w-7 text-stone-400 dark:text-zinc-500" />
            <p className="mt-2 text-sm font-medium text-stone-800 dark:text-zinc-200">
              Todavía no has marcado ningún viaje
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-stone-500 dark:text-zinc-400">
              Pulsa «Marcar viaje (varios días)» en el calendario y elige el primer y último
              día para calcular sus noches y gasto total automáticamente.
            </p>
            {onGoToCalendar && (
              <button
                type="button"
                onClick={onGoToCalendar}
                className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <Calendar className="h-4 w-4" />
                <span>Ir al calendario para marcar viaje</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-stone-200 dark:divide-zinc-800">
            {sortedTrips.map((trip) => {
              const style = TRIP_COLOR_STYLES[trip.color];
              const baseTravelers = trip.travelers ?? [];
              const tripPeople = Math.max(1, trip.peopleCount ?? peopleCount, baseTravelers.length);
              const tripSummary = buildTripAutoSummary(days, {
                title: trip.name,
                startDate: trip.startDate,
                endDate: trip.endDate,
                peopleCount: tripPeople,
                baseTravelers,
                trips,
              });
              const tripTotal = tripSummary.totalSpent;
              const {days: tripDays} = getTripDuration(trip.startDate, trip.endDate);
              const perDay = tripDays > 0 ? tripTotal / tripDays : 0;
              const isEditing = editingTripId === trip.id;
              const isEditingTravelers = editingTravelersTripId === trip.id;
              const isConfirmingDelete = confirmDeleteTripId === trip.id;

              const handleAddTripTravelers = () => {
                const parsed = parseTravelerNamesInput(tripTravelerDraft);
                if (parsed.length === 0) return;
                onUpdateTripTravelers(trip.id, mergeTravelerNames(baseTravelers, parsed));
                setTripTravelerDraft('');
              };

              return (
                <div key={trip.id} className="space-y-3 py-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (tripDraftName.trim()) {
                              onRenameTrip(trip.id, tripDraftName.trim());
                            }
                            setEditingTripId(null);
                          }}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="text"
                            value={tripDraftName}
                            onChange={(e) => setTripDraftName(e.target.value)}
                            autoFocus
                            aria-label="Editar nombre del viaje"
                            className="min-h-[38px] flex-1 rounded-lg border border-blue-500 bg-stone-50 px-3 py-1 text-sm font-medium text-stone-900 focus:outline-none sm:max-w-xs dark:bg-zinc-950 dark:text-zinc-100"
                          />
                          <button
                            type="submit"
                            aria-label="Guardar nombre"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700 text-white hover:bg-blue-800"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingTripId(null)}
                            aria-label="Cancelar edición"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-600 dark:border-zinc-700 dark:text-zinc-300"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </form>
                      ) : (
                        <div className="flex items-center gap-2.5">
                          <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${style.dot}`} />
                          <button
                            type="button"
                            onClick={() => onJumpToMonth(trip.startDate.slice(0, 7))}
                            className="truncate text-left text-base font-semibold text-stone-900 hover:text-blue-700 dark:text-zinc-100 dark:hover:text-blue-400"
                          >
                            {trip.name}
                          </button>
                        </div>
                      )}

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 pl-5 text-xs text-stone-500 dark:text-zinc-400">
                        <span>
                          {formatShortDateSpanish(trip.startDate)} –{' '}
                          {formatShortDateSpanish(trip.endDate)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-stone-700 dark:text-zinc-300">
                          {formatTripDuration(trip.startDate, trip.endDate)}
                        </span>
                        {tripTotal > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num">
                              {formatEuros(perDay)} / día
                            </span>
                          </>
                        )}
                      </div>

                      {/* Traveler names chips & mid-trip additions */}
                      {(baseTravelers.length > 0 || tripSummary.addedTravelers.length > 0) && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-5">
                          {baseTravelers.map((name) => (
                            <span
                              key={name}
                              className="inline-flex items-center rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] font-medium text-stone-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                            >
                              {name}
                            </span>
                          ))}
                          {tripSummary.addedTravelers.map((name) => (
                            <span
                              key={`added-${name}`}
                              className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200"
                            >
                              + {name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pl-5 sm:justify-end sm:pl-0">
                      {/* Trip People Stepper */}
                      <div className="flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-950">
                        <Users className="h-3.5 w-3.5 text-stone-500 dark:text-zinc-400" />
                        <button
                          type="button"
                          disabled={tripPeople <= 1}
                          onClick={() =>
                            onUpdateTripPeopleCount(trip.id, Math.max(1, tripPeople - 1))
                          }
                          aria-label={`Restar persona en ${trip.name}`}
                          className="inline-flex h-6 w-6 items-center justify-center rounded text-stone-700 hover:bg-stone-200/70 disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-zinc-800"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="font-mono-num min-w-[20px] text-center text-xs font-semibold text-stone-900 dark:text-zinc-100">
                          {tripSummary.hasVariablePeopleCount
                            ? `${tripSummary.minPeopleCount}–${tripSummary.maxPeopleCount}`
                            : tripPeople}
                        </span>
                        <button
                          type="button"
                          disabled={tripPeople >= 99}
                          onClick={() =>
                            onUpdateTripPeopleCount(trip.id, Math.min(99, tripPeople + 1))
                          }
                          aria-label={`Sumar persona en ${trip.name}`}
                          className="inline-flex h-6 w-6 items-center justify-center rounded text-stone-700 hover:bg-stone-200/70 disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-zinc-800"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="text-left sm:text-right">
                        <span className="block text-[11px] text-stone-500 dark:text-zinc-400">
                          Total viaje
                        </span>
                        <span className="font-mono-num block text-lg font-semibold text-stone-900 dark:text-zinc-100">
                          {formatEurosStrict(tripTotal)}
                        </span>
                        {showBrl && (
                          <span className="font-mono-num block text-xs font-medium text-emerald-700 dark:text-emerald-400">
                            {formatReaisStrict(eurToBrl(tripTotal, brlPerEur))}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTravelersTripId(isEditingTravelers ? null : trip.id);
                            setTripTravelerDraft('');
                          }}
                          aria-expanded={isEditingTravelers}
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                            isEditingTravelers
                              ? 'border-stone-900 bg-stone-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                              : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                          }`}
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          <span>Viajantes</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenPdfViewer(trip.id)}
                          aria-label={`Abrir visor PDF de ${trip.name}`}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/80 px-2.5 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 dark:border-blue-900/70 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950/70 whitespace-nowrap"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>PDF</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onJumpToMonth(trip.startDate.slice(0, 7))}
                          className="inline-flex min-h-[38px] items-center rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 whitespace-nowrap"
                        >
                          Ver mes
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingTripId(trip.id);
                            setTripDraftName(trip.name);
                          }}
                          aria-label={`Renombrar viaje ${trip.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>

                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteTrip(trip.id);
                                setConfirmDeleteTripId(null);
                              }}
                              className="inline-flex min-h-[36px] items-center rounded-lg bg-red-600 px-2.5 text-xs font-semibold text-white hover:bg-red-700"
                            >
                              Quitar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteTripId(null)}
                              className="inline-flex min-h-[36px] items-center rounded-lg border border-stone-200 px-2 text-xs text-stone-600 dark:border-zinc-700 dark:text-zinc-300"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTripId(trip.id)}
                            aria-label={`Eliminar viaje ${trip.name}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-500 hover:bg-red-50 hover:text-red-700 dark:text-zinc-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Inline Trip Travelers Editor */}
                  {isEditingTravelers && (
                    <div className="ml-5 rounded-xl border border-stone-200 bg-stone-50/80 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-stone-800 dark:text-zinc-200">
                          Viajantes iniciales de «{trip.name}» ({baseTravelers.length})
                        </span>
                        <span className="text-[11px] text-stone-500 dark:text-zinc-400">
                          Si se apunta alguien a mitad de viaje, añádelo en su día
                        </span>
                      </div>

                      {baseTravelers.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {baseTravelers.map((name) => (
                            <span
                              key={name}
                              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                            >
                              <span>{name}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateTripTravelers(
                                    trip.id,
                                    baseTravelers.filter(
                                      (n) => n.toLowerCase() !== name.toLowerCase(),
                                    ),
                                  )
                                }
                                aria-label={`Quitar a ${name} de ${trip.name}`}
                                className="ml-0.5 rounded p-0.5 text-stone-400 hover:bg-stone-100 hover:text-stone-800 dark:text-zinc-500 dark:hover:bg-zinc-800"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleAddTripTravelers();
                        }}
                        className="mt-2.5 flex flex-wrap items-center gap-2"
                      >
                        <input
                          type="text"
                          value={tripTravelerDraft}
                          onChange={(e) => setTripTravelerDraft(e.target.value)}
                          placeholder="Añadir nombres (ej. Ana, Luis, Carlos)"
                          aria-label={`Añadir viajantes a ${trip.name}`}
                          className="min-h-[36px] flex-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:outline-none sm:max-w-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                        <button
                          type="submit"
                          disabled={!tripTravelerDraft.trim()}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-40 dark:bg-blue-600 dark:hover:bg-blue-500"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Añadir</span>
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
      )}

      {/* Gráficos Interactivos */}
      {showCharts && (
      <section
        id="graficos"
        aria-label="Gráficos interactivos de gastos"
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        {/* Monthly Evolution Interactive Chart */}
        <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 lg:col-span-7 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-200 pb-4 dark:border-zinc-800">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-zinc-100">
                Historial de gastos mensuales
              </h2>
              <p className="mt-0.5 text-xs text-stone-500 dark:text-zinc-400">
                Pasa el ratón o pulsa una barra para inspeccionar y saltar a ese mes
              </p>
            </div>

            <div className="text-right">
              <span className="block text-xs font-medium text-stone-500 dark:text-zinc-400">
                {inspectedMonth.name} {inspectedMonth.year}
              </span>
              <span className="font-mono-num text-lg font-semibold text-blue-700 dark:text-blue-400">
                {formatEurosStrict(inspectedMonth.total)}
              </span>
              {totalCalendarSpend > 0 && (
                <span className="ml-1.5 font-mono-num text-xs text-stone-500 dark:text-zinc-400">
                  ({Math.round((inspectedMonth.total / totalCalendarSpend) * 100)}%)
                </span>
              )}
              {showBrl && (
                <span className="block font-mono-num text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  {formatReaisStrict(eurToBrl(inspectedMonth.total, brlPerEur))}
                </span>
              )}
            </div>
          </div>

          <div className="mt-6">
            <div className="flex h-52 items-end gap-1.5 sm:gap-2">
              {monthlySeries.map((m) => {
                const heightPct =
                  m.total > 0 ? Math.max(8, Math.round((m.total / maxMonthlySpend) * 100)) : 3;
                const isActive = m.id === activeMonthId;
                const isHovered = m.id === hoveredMonthId;

                return (
                  <button
                    key={m.id}
                    type="button"
                    onMouseEnter={() => setHoveredMonthId(m.id)}
                    onMouseLeave={() => setHoveredMonthId(null)}
                    onFocus={() => setHoveredMonthId(m.id)}
                    onBlur={() => setHoveredMonthId(null)}
                    onClick={() => onJumpToMonth(m.id)}
                    aria-label={`${m.name} ${m.year}: ${formatEurosStrict(m.total)}`}
                    className="group flex h-full flex-1 flex-col items-center justify-end focus:outline-none"
                  >
                    <div className="relative flex w-full flex-1 items-end justify-center">
                      {m.total > 0 && (
                        <span
                          className={`pointer-events-none absolute -top-6 font-mono-num text-[10px] font-semibold transition-opacity ${
                            isHovered || isActive
                              ? 'opacity-100 text-stone-900 dark:text-zinc-100'
                              : 'opacity-0 group-hover:opacity-100 text-stone-600 dark:text-zinc-400'
                          }`}
                        >
                          {Math.round(m.total)}€
                        </span>
                      )}
                      <div
                        style={{height: `${heightPct}%`}}
                        className={`w-full max-w-[34px] rounded-t-md transition-all duration-200 ${
                          m.total === 0
                            ? 'bg-stone-200/80 dark:bg-zinc-800'
                            : isActive
                              ? 'bg-blue-700 dark:bg-blue-500'
                              : isHovered
                                ? 'bg-blue-500 dark:bg-blue-400'
                                : 'bg-stone-800 dark:bg-zinc-300'
                        }`}
                      />
                    </div>
                    <span
                      className={`mt-2 text-[10px] font-medium sm:text-[11px] ${
                        isActive
                          ? 'font-bold text-blue-700 dark:text-blue-400'
                          : 'text-stone-500 dark:text-zinc-400'
                      }`}
                    >
                      {m.shortName.replace(' 26', "'26").replace(' 27', "'27")}
                    </span>
                  </button>
                );
              })}
            </div>

            {budget > 0 && (
              <p className="mt-4 text-xs text-stone-500 dark:text-zinc-400">
                Promedio mensual equivalente de tu presupuesto:{' '}
                <span className="font-mono-num font-medium text-stone-700 dark:text-zinc-300">
                  {formatEurosStrict(budget / CALENDAR_MONTHS.length)}
                </span>
                {showBrl && (
                  <span className="font-mono-num font-medium text-emerald-700 dark:text-emerald-400">
                    {' '}
                    ({formatReaisStrict(eurToBrl(budget / CALENDAR_MONTHS.length, brlPerEur))})
                  </span>
                )}{' '}
                / mes
              </p>
            )}
          </div>
        </div>

        {/* Category Breakdown Interactive Chart */}
        <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 lg:col-span-5 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-4 dark:border-zinc-800">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-zinc-100">
                Reparto por categoría
              </h2>
              <p className="mt-0.5 text-xs text-stone-500 dark:text-zinc-400">
                {categoryScope === 'all'
                  ? 'Acumulado 2026–2027'
                  : `${activeMonthDescriptor.name} ${activeMonthDescriptor.year}`}
              </p>
            </div>

            <div className="flex items-center rounded-xl border border-stone-200 bg-stone-100 p-1 dark:border-zinc-800 dark:bg-zinc-950">
              <button
                type="button"
                onClick={() => setCategoryScope('all')}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  categoryScope === 'all'
                    ? 'bg-white text-stone-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-stone-600 hover:text-stone-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                Todo
              </button>
              <button
                type="button"
                onClick={() => setCategoryScope('month')}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  categoryScope === 'month'
                    ? 'bg-white text-stone-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-stone-600 hover:text-stone-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                Mes actual
              </button>
            </div>
          </div>

          <div className="mt-5 space-y-3.5">
            {categoryBreakdown.map((cat) => {
              const pct =
                categoryScopeTotal > 0
                  ? Math.round((cat.total / categoryScopeTotal) * 100)
                  : 0;
              return (
                <div key={cat.key}>
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-medium text-stone-700 dark:text-zinc-300">
                      {cat.label}
                    </span>
                    <div className="font-mono-num shrink-0 text-right">
                      <span className="font-semibold text-stone-900 dark:text-zinc-100">
                        {formatEurosStrict(cat.total)}
                      </span>
                      {showBrl && cat.total > 0 && (
                        <span className="ml-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                          · {formatReaisStrict(eurToBrl(cat.total, brlPerEur))}
                        </span>
                      )}
                      <span className="ml-1.5 text-stone-500 dark:text-zinc-400">
                        {pct}%
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-zinc-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${cat.colorClass}`}
                      style={{width: `${cat.total > 0 ? Math.max(3, pct) : 0}%`}}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      )}
    </div>
  );
};
