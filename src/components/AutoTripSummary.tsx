import React, {useMemo, useState} from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  Maximize2,
  Minimize2,
  Plus,
  Route,
  UserPlus,
  Users,
} from 'lucide-react';
import type {DayEntry, Trip} from '../types/calendar';
import {
  DEFAULT_BRL_PER_EUR,
  buildTripAutoSummary,
  eurToBrl,
  findTripsForDate,
  formatDayMonthSpanish,
  formatEurosStrict,
  formatReaisStrict,
  formatShortDateSpanish,
  formatTripDuration,
  formatTripSummaryAsText,
} from '../utils/calendarUtils';

interface AutoTripSummaryProps {
  days: Record<string, DayEntry>;
  trips: Trip[];
  peopleCount: number;
  brlPerEur?: number;
  showBrl?: boolean;
  onSelectDay: (dateKey: string) => void;
  onAddTravelerToDay: (dateKey: string, travelerName: string, applyUntilDate?: string) => void;
  onOpenPdfViewer: (tripId: string | null) => void;
}

export const AutoTripSummary: React.FC<AutoTripSummaryProps> = ({
  days,
  trips,
  peopleCount,
  brlPerEur = DEFAULT_BRL_PER_EUR,
  showBrl = true,
  onSelectDay,
  onAddTravelerToDay,
  onOpenPdfViewer,
}) => {
  const [selectedScope, setSelectedScope] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grouped' | 'sites' | 'timeline'>('sites');
  const [copied, setCopied] = useState(false);
  const [showAllDays, setShowAllDays] = useState(false);
  const [expandTexts, setExpandTexts] = useState(false);
  const [addingTravelerDateKey, setAddingTravelerDateKey] = useState<string | null>(null);
  const [timelineTravelerInput, setTimelineTravelerInput] = useState('');
  const [applyToRemainingDays, setApplyToRemainingDays] = useState(true);

  const sortedTrips = useMemo(
    () => [...trips].sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [trips],
  );

  const activeTrip = useMemo(
    () => sortedTrips.find((t) => t.id === selectedScope) ?? null,
    [sortedTrips, selectedScope],
  );

  const effectivePeople = Math.max(
    1,
    activeTrip?.peopleCount ?? peopleCount,
    activeTrip?.travelers?.length ?? 0,
  );

  const summary = useMemo(() => {
    if (activeTrip) {
      return buildTripAutoSummary(days, {
        title: activeTrip.name,
        startDate: activeTrip.startDate,
        endDate: activeTrip.endDate,
        peopleCount: effectivePeople,
        baseTravelers: activeTrip.travelers,
        trips,
      });
    }
    return buildTripAutoSummary(days, {
      title: 'Resumen completo de todo lo apuntado',
      peopleCount: effectivePeople,
      trips,
    });
  }, [days, activeTrip, effectivePeople, trips]);

  const handleCopy = async () => {
    const text = formatTripSummaryAsText(summary, {brlPerEur, showBrl});
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback if clipboard API is unavailable
    }
  };

  const handleOpenPdf = () => {
    onOpenPdfViewer(activeTrip ? activeTrip.id : null);
  };

  const categoryGroups = [
    {label: 'Vuelos', items: summary.flights},
    {label: 'Coches y gasolina', items: summary.cars},
    {label: 'Transporte público', items: summary.publicTransports},
    {label: 'Taxi, Uber y VTC', items: summary.taxis},
    {label: 'Comida', items: summary.foods},
    {label: 'Actividades', items: summary.activities},
    {label: 'Excursiones y diversión', items: summary.excursions},
    {label: 'Otros gastos', items: summary.others},
  ].filter((g) => g.items.length > 0);

  const visibleDigests = showAllDays
    ? summary.dayDigests
    : summary.dayDigests.slice(0, 6);

  return (
    <section
      id="resumen-viaje"
      aria-label="Resumen automático del viaje"
      className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-stone-200 pb-4 sm:flex-row sm:items-start sm:justify-between dark:border-zinc-800">
        <div>
          <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-zinc-100">
            Resumen automático del viaje
          </h2>
          <p className="mt-0.5 text-xs text-stone-500 dark:text-zinc-400">
            Calcula automáticamente los días de cada sitio y reúne rutas, hoteles, transportes, gastos y notas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-stone-200 bg-stone-100 p-1 dark:border-zinc-800 dark:bg-zinc-950">
            <button
              type="button"
              onClick={() => setViewMode('grouped')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'grouped'
                  ? 'bg-white text-stone-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-stone-600 dark:text-zinc-400'
              }`}
            >
              Por apartados
            </button>
            <button
              type="button"
              onClick={() => setViewMode('sites')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'sites'
                  ? 'bg-white text-stone-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-stone-600 dark:text-zinc-400'
              }`}
            >
              Por lugar
            </button>
            <button
              type="button"
              onClick={() => setViewMode('timeline')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'timeline'
                  ? 'bg-white text-stone-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-stone-600 dark:text-zinc-400'
              }`}
            >
              Día a día
            </button>
          </div>

          {summary.annotatedDaysCount > 0 && (
            <>
              <button
                type="button"
                onClick={() => setExpandTexts((prev) => !prev)}
                aria-pressed={expandTexts}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  expandTexts
                    ? 'bg-stone-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'border border-stone-300 bg-white text-stone-800 hover:bg-stone-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                {expandTexts ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
                <span>{expandTexts ? 'Compactar' : 'Ampliar textos'}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenPdf}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Ver PDF</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 transition-colors hover:bg-stone-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copiar resumen</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Trip Selector Tabs when trips exist */}
      {sortedTrips.length > 0 && (
        <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedScope('all')}
            className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              selectedScope === 'all'
                ? 'bg-stone-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300'
            }`}
          >
            Todo lo apuntado
          </button>
          {sortedTrips.map((trip) => (
            <button
              key={trip.id}
              type="button"
              onClick={() => setSelectedScope(trip.id)}
              className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                selectedScope === trip.id
                  ? 'bg-blue-700 text-white dark:bg-blue-600'
                  : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300'
              }`}
            >
              {trip.name}
            </button>
          ))}
        </div>
      )}

      {summary.annotatedDaysCount === 0 && summary.dayDigests.length === 0 ? (
        <div className="py-8 text-center">
          <Route className="mx-auto h-7 w-7 text-stone-400 dark:text-zinc-500" />
          <p className="mt-2 text-sm font-medium text-stone-800 dark:text-zinc-200">
            Aún no hay anotaciones en {activeTrip ? activeTrip.name : 'el calendario'}
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs text-stone-500 dark:text-zinc-400">
            En cuanto escribas destinos, vuelos, hoteles, transportes, comidas o notas en cualquier
            día, aparecerá aquí tu resumen automático completo.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-5">
          {/* Top Overview Bar */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-stone-200 bg-stone-50/75 p-4 sm:grid-cols-3 dark:border-zinc-800 dark:bg-zinc-950/60">
            <div>
              <span className="block text-[11px] font-medium text-stone-500 dark:text-zinc-400">
                {activeTrip ? 'Duración y fechas' : 'Días con anotaciones'}
              </span>
              <p className="mt-0.5 text-sm font-semibold text-stone-900 dark:text-zinc-100">
                {activeTrip
                  ? `${formatTripDuration(activeTrip.startDate, activeTrip.endDate)}`
                  : `${summary.annotatedDaysCount} ${summary.annotatedDaysCount === 1 ? 'día apuntado' : 'días apuntados'}`}
              </p>
              {summary.dateRangeLabel && (
                <p className="text-xs text-stone-500 dark:text-zinc-400">
                  {summary.dateRangeLabel}
                </p>
              )}
            </div>

            <div>
              <span className="block text-[11px] font-medium text-stone-500 dark:text-zinc-400">
                Itinerario y viajantes
              </span>
              <p className="mt-0.5 text-sm font-semibold text-stone-900 dark:text-zinc-100">
                {summary.routeStops.length > 0
                  ? summary.routeStops.join(' → ')
                  : 'Sin trayectos definidos'}
              </p>
              {summary.allTravelers.length > 0 && (
                <p className="mt-1 text-xs text-stone-600 dark:text-zinc-400">
                  <span className="font-semibold text-stone-800 dark:text-zinc-200">
                    Viajantes:
                  </span>{' '}
                  {summary.baseTravelers.length > 0
                    ? summary.baseTravelers.join(', ')
                    : summary.allTravelers.join(', ')}
                  {summary.addedTravelers.length > 0 && (
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {' '}
                      (+ {summary.addedTravelers.join(', ')})
                    </span>
                  )}
                </p>
              )}
            </div>

            <div className="sm:text-right">
              <span className="block text-[11px] font-medium text-stone-500 dark:text-zinc-400">
                Coste total resumido
              </span>
              <p className="mt-0.5 font-mono-num text-xl font-bold text-blue-700 dark:text-blue-400">
                {formatEurosStrict(summary.totalSpent)}
              </p>
              {showBrl && (
                <p className="font-mono-num text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {formatReaisStrict(eurToBrl(summary.totalSpent, brlPerEur))}
                </p>
              )}
            </div>
          </div>

          {/* Calculated Days per Destination Strip */}
          {summary.destinationStays.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-stone-800 dark:text-zinc-200">
                Días calculados en cada sitio ({summary.destinationStays.length})
              </h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {summary.destinationStays.map((stay, idx) => (
                  <button
                    key={`${stay.place}-${stay.startDate}-${idx}`}
                    type="button"
                    onClick={() => onSelectDay(stay.startDate)}
                    className="flex items-start justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 text-left transition-colors hover:bg-stone-100/80 dark:border-zinc-800 dark:bg-zinc-950/50 dark:hover:bg-zinc-800/60"
                  >
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold text-stone-900 dark:text-zinc-100 ${
                          expandTexts ? 'break-words' : 'truncate'
                        }`}
                      >
                        {stay.place}
                      </p>
                      <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                        {stay.nights > 0
                          ? `${stay.days} días · ${stay.nights === 1 ? '1 noche' : `${stay.nights} noches`}`
                          : '1 día'}
                      </p>
                      <p className="text-[11px] text-stone-500 dark:text-zinc-400">
                        {stay.dateRangeLabel}
                      </p>
                    </div>
                    {stay.totalSpent > 0 && (
                      <div className="shrink-0 text-right">
                        <span className="font-mono-num block text-xs font-semibold text-stone-800 dark:text-zinc-200">
                          {formatEurosStrict(stay.totalSpent)}
                        </span>
                        {showBrl && (
                          <span className="font-mono-num block text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                            {formatReaisStrict(eurToBrl(stay.totalSpent, brlPerEur))}
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {viewMode === 'grouped' ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Hotels */}
              {summary.hotels.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-stone-800 dark:text-zinc-200">
                    Alojamientos ({summary.hotels.length})
                  </h3>
                  <div className="divide-y divide-stone-200 rounded-xl border border-stone-200 dark:divide-zinc-800 dark:border-zinc-800">
                    {summary.hotels.map((h, idx) => (
                      <div
                        key={`${h.anchorDateKey}-${idx}`}
                        className="flex items-start justify-between gap-2.5 px-3.5 py-2.5 transition-colors hover:bg-stone-50 dark:hover:bg-zinc-800/50"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectDay(h.anchorDateKey)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p
                            className={`text-sm font-medium text-stone-900 dark:text-zinc-100 ${
                              expandTexts ? 'whitespace-pre-wrap break-words' : 'truncate'
                            }`}
                          >
                            {h.description}
                          </p>
                          <p className="text-xs text-stone-500 dark:text-zinc-400">
                            {h.dateRangeLabel}
                            {h.nights > 1 && ` · ${h.nights} noches`}
                            {h.routeLabel && ` · ${h.routeLabel}`}
                          </p>
                        </button>
                        <div className="flex shrink-0 items-center gap-2">
                          {h.link && (
                            <a
                              href={h.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Abrir enlace de ${h.description}`}
                              aria-label={`Abrir enlace de ${h.description}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900/70 dark:bg-blue-950/40 dark:text-blue-300"
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span>Enlace</span>
                            </a>
                          )}
                          {h.totalPrice !== null && h.totalPrice > 0 && (
                            <div className="text-right">
                              <span className="font-mono-num block text-sm font-semibold text-stone-900 dark:text-zinc-100">
                                {formatEurosStrict(h.totalPrice)}
                              </span>
                              {showBrl && (
                                <span className="font-mono-num block text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                  {formatReaisStrict(eurToBrl(h.totalPrice, brlPerEur))}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Other Expense Categories */}
              {categoryGroups.map((group) => (
                <div key={group.label} className="space-y-2">
                  <h3 className="text-xs font-semibold text-stone-800 dark:text-zinc-200">
                    {group.label} ({group.items.length})
                  </h3>
                  <div className="divide-y divide-stone-200 rounded-xl border border-stone-200 dark:divide-zinc-800 dark:border-zinc-800">
                    {group.items.map((item, idx) => (
                      <div
                        key={`${item.dateKey}-${idx}`}
                        className="flex items-start justify-between gap-2.5 px-3.5 py-2.5 transition-colors hover:bg-stone-50 dark:hover:bg-zinc-800/50"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectDay(item.dateKey)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p
                            className={`text-sm font-medium text-stone-900 dark:text-zinc-100 ${
                              expandTexts ? 'whitespace-pre-wrap break-words' : 'truncate'
                            }`}
                          >
                            {item.description}
                          </p>
                          <p className="text-xs text-stone-500 dark:text-zinc-400">
                            {item.dateLabel}
                            {item.routeLabel && ` · ${item.routeLabel}`}
                            {item.scheduleLabel && (
                              <span className="font-medium text-blue-700 dark:text-blue-400">
                                {` · ${item.scheduleLabel}`}
                              </span>
                            )}
                          </p>
                        </button>
                        <div className="flex shrink-0 items-center gap-2">
                          {item.link && (
                            <a
                              href={item.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Abrir enlace de ${item.description}`}
                              aria-label={`Abrir enlace de ${item.description}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900/70 dark:bg-blue-950/40 dark:text-blue-300"
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span>Enlace</span>
                            </a>
                          )}
                          {item.price !== null && item.price > 0 && (
                            <div className="text-right">
                              <span className="font-mono-num block text-sm font-semibold text-stone-900 dark:text-zinc-100">
                                {formatEurosStrict(item.price)}
                              </span>
                              {showBrl && (
                                <span className="font-mono-num block text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                  {formatReaisStrict(eurToBrl(item.price, brlPerEur))}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {/* Notes & Quick Notes */}
              {summary.dayDigests.some((d) => d.quickNote || d.notes) && (
                <div className="space-y-2 md:col-span-2">
                  <h3 className="text-xs font-semibold text-stone-800 dark:text-zinc-200">
                    Notas y anotaciones libres
                  </h3>
                  <div className="divide-y divide-stone-200 rounded-xl border border-stone-200 dark:divide-zinc-800 dark:border-zinc-800">
                    {summary.dayDigests
                      .filter((d) => d.quickNote || d.notes)
                      .map((d) => (
                        <button
                          key={d.dateKey}
                          type="button"
                          onClick={() => onSelectDay(d.dateKey)}
                          className="block w-full px-3.5 py-2.5 text-left transition-colors hover:bg-stone-50 dark:hover:bg-zinc-800/50"
                        >
                          <span className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                            {d.dateLabel}
                            {d.routeLabel ? ` · ${d.routeLabel}` : ''}
                          </span>
                          <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-stone-800 dark:text-zinc-200">
                            {[d.quickNote, d.notes].filter(Boolean).join(' — ')}
                          </p>
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          ) : viewMode === 'sites' ? (
            /* Grouped by each Desde → Hasta / site */
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {summary.siteGroups.map((site) => (
                <div
                  key={site.siteKey}
                  className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 border-b border-stone-200 bg-stone-50/70 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950/50">
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold text-stone-900 dark:text-zinc-100 ${
                            expandTexts ? 'break-words' : 'truncate'
                          }`}
                        >
                          {site.siteLabel}
                        </p>
                        <p className="text-xs text-stone-500 dark:text-zinc-400">
                          {site.dateRangeLabel} ·{' '}
                          {site.spanDays > 1
                            ? `${site.spanDays} días (${site.nights === 1 ? '1 noche' : `${site.nights} noches`})`
                            : `${site.daysCount} ${site.daysCount === 1 ? 'día' : 'días'}`}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="font-mono-num block text-sm font-bold text-blue-700 dark:text-blue-400">
                          {formatEurosStrict(site.totalSpent)}
                        </span>
                        {showBrl && (
                          <span className="font-mono-num block text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                            {formatReaisStrict(eurToBrl(site.totalSpent, brlPerEur))}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="divide-y divide-stone-100 dark:divide-zinc-800">
                      {site.items.map((item, idx) => (
                        <div
                          key={`${item.dateKey}-${idx}`}
                          className="flex items-start justify-between gap-2.5 px-4 py-2 text-xs transition-colors hover:bg-stone-50 dark:hover:bg-zinc-800/50"
                        >
                          <button
                            type="button"
                            onClick={() => onSelectDay(item.dateKey)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <span className="font-semibold text-stone-800 dark:text-zinc-200">
                              {item.category}:
                            </span>{' '}
                            <span className="text-stone-700 dark:text-zinc-300">
                              {item.description}
                            </span>
                            <span className="block text-[11px] text-stone-500 dark:text-zinc-400">
                              {item.dateLabel}
                              {item.routeLabel &&
                                item.routeLabel.includes('→') &&
                                !item.routeLabel.startsWith('→') &&
                                ` · ${item.routeLabel}`}
                              {item.scheduleLabel && (
                                <span className="font-medium text-blue-700 dark:text-blue-400">
                                  {` · ${item.scheduleLabel}`}
                                </span>
                              )}
                            </span>
                          </button>
                          <div className="flex shrink-0 items-center gap-2">
                            {item.link && (
                              <a
                                href={item.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={`Abrir enlace de ${item.description}`}
                                aria-label={`Abrir enlace de ${item.description}`}
                                className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900/70 dark:bg-blue-950/40 dark:text-blue-300"
                              >
                                <ExternalLink className="h-2.5 w-2.5" />
                                <span>Enlace</span>
                              </a>
                            )}
                            {item.price !== null && item.price > 0 && (
                              <div className="text-right">
                                <span className="font-mono-num block font-semibold text-stone-900 dark:text-zinc-100">
                                  {formatEurosStrict(item.price)}
                                </span>
                                {showBrl && (
                                  <span className="font-mono-num block text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                                    {formatReaisStrict(eurToBrl(item.price, brlPerEur))}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}

                      {site.notes.map((n, idx) => (
                        <button
                          key={`note-${n.dateKey}-${idx}`}
                          type="button"
                          onClick={() => onSelectDay(n.dateKey)}
                          className="block w-full px-4 py-2 text-left text-xs transition-colors hover:bg-stone-50 dark:hover:bg-zinc-800/50"
                        >
                          <span className="font-medium text-stone-500 dark:text-zinc-400">
                            {n.dateLabel}:{' '}
                          </span>
                          <span className="italic text-stone-700 dark:text-zinc-300">
                            {n.text}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Timeline Day-by-Day Complete Summary */
            <div className="space-y-2">
              <div className="divide-y divide-stone-200 rounded-xl border border-stone-200 dark:divide-zinc-800 dark:border-zinc-800">
                {visibleDigests.map((d) => {
                  const dayTrip = activeTrip ?? findTripsForDate(d.dateKey, trips)[0] ?? null;
                  const canPropagate = Boolean(dayTrip && d.dateKey < dayTrip.endDate);
                  const isAddingHere = addingTravelerDateKey === d.dateKey;

                  return (
                    <div key={d.dateKey} className="px-4 py-3 transition-colors hover:bg-stone-50/70 dark:hover:bg-zinc-800/30">
                      <div className="flex w-full flex-col justify-between gap-2 sm:flex-row sm:items-start">
                        <button
                          type="button"
                          onClick={() => onSelectDay(d.dateKey)}
                          className="min-w-0 flex-1 space-y-1 text-left"
                        >
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
                              {d.dateLabel}
                            </span>
                            {d.routeLabel && (
                              <span className="text-xs font-medium text-blue-700 dark:text-blue-400">
                                · {d.routeLabel}
                              </span>
                            )}
                            {(d.peopleCount > 1 || d.travelers.length > 0) && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-1.5 py-0.5 text-[11px] font-medium text-stone-700 dark:bg-zinc-800 dark:text-zinc-300">
                                <Users className="h-3 w-3" />
                                <span>
                                  {d.peopleCount} p.
                                  {d.travelers.length > 0 ? `: ${d.travelers.join(', ')}` : ''}
                                </span>
                              </span>
                            )}
                          </div>
                          {d.incomingArrivals.length > 0 && (
                            <div className="space-y-1 pt-0.5">
                              {d.incomingArrivals.map((ev) => (
                                <p
                                  key={`tl-in-${ev.id}`}
                                  className="inline-flex flex-wrap items-center gap-1 rounded-md border border-blue-200 bg-blue-50/80 px-2 py-0.5 text-xs font-semibold text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300"
                                >
                                  <Clock className="h-3 w-3 shrink-0" />
                                  <span>
                                    Llega{ev.arrivalTime ? ` ${ev.arrivalTime}` : ''} · {ev.categoryLabel}
                                    {ev.desc && ev.desc !== ev.categoryLabel ? `: ${ev.desc}` : ''}
                                    {(ev.from || ev.to) && ` (${ev.from || '?'} → ${ev.to || '?'})`}
                                    {` · sal. ${formatDayMonthSpanish(ev.departureDate)}${ev.departureTime ? ` ${ev.departureTime}` : ''}`}
                                  </span>
                                </p>
                              ))}
                            </div>
                          )}
                          {d.quickNote && (
                            <p className="text-xs font-medium text-stone-800 dark:text-zinc-200">
                              {d.quickNote}
                            </p>
                          )}
                          {d.itemsSummary.length > 0 && (
                            <p className="text-xs text-stone-600 dark:text-zinc-400">
                              {d.itemsSummary.join(' · ')}
                            </p>
                          )}
                          {d.notes && (
                            <p className="text-xs italic text-stone-500 dark:text-zinc-400">
                              «{d.notes}»
                            </p>
                          )}
                        </button>

                        <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                          {d.dayTotal > 0 && (
                            <div className="text-left sm:text-right">
                              <span className="font-mono-num block text-sm font-bold text-stone-900 dark:text-zinc-100">
                                {formatEurosStrict(d.dayTotal)}
                              </span>
                              {showBrl && (
                                <span className="font-mono-num block text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                  {formatReaisStrict(eurToBrl(d.dayTotal, brlPerEur))}
                                </span>
                              )}
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setAddingTravelerDateKey(isAddingHere ? null : d.dateKey);
                              setTimelineTravelerInput('');
                              setApplyToRemainingDays(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 whitespace-nowrap"
                          >
                            <UserPlus className="h-3 w-3" />
                            <span>+ Viajante</span>
                          </button>
                        </div>
                      </div>

                      {isAddingHere && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!timelineTravelerInput.trim()) return;
                            onAddTravelerToDay(
                              d.dateKey,
                              timelineTravelerInput,
                              canPropagate && applyToRemainingDays ? dayTrip?.endDate : undefined,
                            );
                            setTimelineTravelerInput('');
                            setAddingTravelerDateKey(null);
                          }}
                          className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 p-2.5 dark:border-blue-900/60 dark:bg-blue-950/30"
                        >
                          <input
                            type="text"
                            value={timelineTravelerInput}
                            onChange={(e) => setTimelineTravelerInput(e.target.value)}
                            placeholder="Nombre de quien se apunta (ej. Marta)"
                            aria-label={`Añadir viajante el ${d.dateLabel}`}
                            autoFocus
                            className="min-h-[34px] flex-1 rounded-lg border border-blue-300 bg-white px-2.5 py-1 text-xs text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:outline-none sm:max-w-xs dark:border-blue-800 dark:bg-zinc-900 dark:text-zinc-100"
                          />
                          {canPropagate && dayTrip && (
                            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-blue-950 dark:text-blue-200">
                              <input
                                type="checkbox"
                                checked={applyToRemainingDays}
                                onChange={(e) => setApplyToRemainingDays(e.target.checked)}
                                className="h-3.5 w-3.5 rounded border-blue-300 text-blue-700"
                              />
                              <span>
                                También hasta el {formatShortDateSpanish(dayTrip.endDate)}
                              </span>
                            </label>
                          )}
                          <button
                            type="submit"
                            disabled={!timelineTravelerInput.trim()}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-blue-700 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Añadir</span>
                          </button>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>

              {summary.dayDigests.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllDays((prev) => !prev)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
                >
                  {showAllDays ? (
                    <>
                      <ChevronUp className="h-3.5 w-3.5" />
                      <span>Mostrar menos días</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3.5 w-3.5" />
                      <span>Ver los {summary.dayDigests.length} días completos</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
