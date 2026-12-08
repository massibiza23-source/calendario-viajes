import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Bus,
  CalendarRange,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  LayoutGrid,
  List,
  Plane,
  Plus,
  X,
} from 'lucide-react';
import type {
  DayEntry,
  MonthDescriptor,
  TextScale,
  TransportCategoryKey,
  Trip,
  TripColor,
} from '../types/calendar';
import type {DayStayInfo, ScheduledTransportEvent} from '../utils/calendarUtils';
import {
  CALENDAR_MONTHS,
  STAY_COLOR_STYLES,
  TRIP_COLOR_STYLES,
  WEEKDAY_LABELS,
  findTripsForDate,
  formatDayMonthSpanish,
  formatEuros,
  formatShortDateSpanish,
  formatTripDuration,
  getAutoDayQuickTitle,
  getDayRouteDisplay,
  getDayTotal,
  getEffectiveDayQuickTitle,
  getEntryTransports,
  getMonthDaysGrid,
  getMonthTotal,
  getTodayKeyInRange,
  hasDayContent,
  normalizeRange,
  parseTravelerNamesInput,
} from '../utils/calendarUtils';

interface WallCalendarProps {
  days: Record<string, DayEntry>;
  trips: Trip[];
  dayStaysMap: Record<string, DayStayInfo>;
  incomingTransportsMap: Record<string, ScheduledTransportEvent[]>;
  inTransitTransportsMap: Record<string, ScheduledTransportEvent[]>;
  cellTextScale: TextScale;
  onChangeCellTextScale: (scale: TextScale) => void;
  onSelectDay: (dateKey: string) => void;
  onQuickNoteChange: (dateKey: string, value: string) => void;
  onCreateTrip: (trip: Omit<Trip, 'id'>) => void;
}

const COLOR_OPTIONS: TripColor[] = ['blue', 'emerald', 'amber', 'violet', 'slate'];

const CELL_TEXT_CLASSES: Record<
  TextScale,
  {
    dayBadge: string;
    monthShort: string;
    price: string;
    trip: string;
    route: string;
    item: string;
    input: string;
    mobileTitle: string;
  }
> = {
  normal: {
    dayBadge: 'h-5 min-w-[18px] text-[11px] sm:h-7 sm:min-w-[24px] sm:text-sm',
    monthShort: 'text-[9px] sm:text-[11px]',
    price: 'text-[9px] sm:text-xs',
    trip: 'text-[9px] sm:text-[11px]',
    route: 'text-[11px]',
    item: 'text-[10px]',
    input: 'text-[11px] leading-tight',
    mobileTitle: 'text-[9px] leading-tight',
  },
  large: {
    dayBadge: 'h-6 min-w-[26px] text-sm sm:h-7 sm:text-base',
    monthShort: 'text-[11px] sm:text-xs',
    price: 'text-xs sm:text-sm',
    trip: 'text-xs sm:text-[13px]',
    route: 'text-[13px]',
    item: 'text-xs',
    input: 'text-[13px] leading-tight',
    mobileTitle: 'text-xs leading-tight',
  },
  xlarge: {
    dayBadge: 'h-7 min-w-[28px] text-base sm:h-8 sm:text-lg',
    monthShort: 'text-xs sm:text-[13px]',
    price: 'text-[13px] sm:text-[15px]',
    trip: 'text-[13px] sm:text-sm',
    route: 'text-sm',
    item: 'text-[13px]',
    input: 'text-[15px] leading-tight',
    mobileTitle: 'text-[13px] leading-tight',
  },
};

function TransportCategoryIcon({
  category,
  className = 'h-3 w-3 shrink-0',
}: {
  category: TransportCategoryKey;
  className?: string;
}) {
  if (category === 'flight') return <Plane className={className} aria-hidden="true" />;
  if (category === 'car') return <Car className={className} aria-hidden="true" />;
  if (category === 'publicTransport') return <Bus className={className} aria-hidden="true" />;
  return <Clock className={className} aria-hidden="true" />;
}

export const WallCalendar: React.FC<WallCalendarProps> = ({
  days,
  trips,
  dayStaysMap,
  incomingTransportsMap,
  inTransitTransportsMap,
  cellTextScale,
  onChangeCellTextScale,
  onSelectDay,
  onQuickNoteChange,
  onCreateTrip,
}) => {
  const [rangeMode, setRangeMode] = useState(false);
  const [rangeAnchor, setRangeAnchor] = useState<string | null>(null);
  const [rangeHover, setRangeHover] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pendingRange, setPendingRange] = useState<{startDate: string; endDate: string} | null>(
    null,
  );
  const [tripName, setTripName] = useState('');
  const [tripTravelersInput, setTripTravelersInput] = useState('');
  const [tripColor, setTripColor] = useState<TripColor>('blue');
  const activeMonthIds = useMemo(() => {
    return CALENDAR_MONTHS.filter((monthDesc) => {
      const monthStart = `${monthDesc.year}-${String(monthDesc.month).padStart(2, '0')}-01`;
      const lastDayNum = new Date(monthDesc.year, monthDesc.month, 0).getDate();
      const monthEnd = `${monthDesc.year}-${String(monthDesc.month).padStart(2, '0')}-${String(lastDayNum).padStart(2, '0')}`;
      const hasTrip = trips.some((t) => !(t.endDate < monthStart || t.startDate > monthEnd));
      if (hasTrip) return true;
      for (let d = 1; d <= lastDayNum; d++) {
        const dateKey = `${monthDesc.year}-${String(monthDesc.month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        if (days[dateKey] && hasDayContent(days[dateKey])) return true;
        if (dayStaysMap[dateKey]) return true;
        if (incomingTransportsMap[dateKey] && incomingTransportsMap[dateKey].length > 0) return true;
        if (inTransitTransportsMap[dateKey] && inTransitTransportsMap[dateKey].length > 0) return true;
      }
      return false;
    }).map((m) => m.id);
  }, [trips, days, dayStaysMap, incomingTransportsMap, inTransitTransportsMap]);

  const [autoFilterEmptyMonths, setAutoFilterEmptyMonths] = useState(true);
  const [manualMonthIds, setManualMonthIds] = useState<string[]>(() =>
    CALENDAR_MONTHS.map((m) => m.id),
  );
  const [showMonthPicker, setShowMonthPicker] = useState(false);

  const selectedMonthIds = useMemo(() => {
    if (autoFilterEmptyMonths) {
      return activeMonthIds.length > 0 ? activeMonthIds : CALENDAR_MONTHS.map((m) => m.id);
    }
    return manualMonthIds;
  }, [autoFilterEmptyMonths, activeMonthIds, manualMonthIds]);

  const handleSelectAllMonths = () => {
    setAutoFilterEmptyMonths(false);
    setManualMonthIds(CALENDAR_MONTHS.map((m) => m.id));
  };

  const handleSelectTripMonthsOnly = () => {
    setAutoFilterEmptyMonths(true);
  };

  const handleToggleMonthId = (id: string) => {
    const base = autoFilterEmptyMonths ? selectedMonthIds : manualMonthIds;
    const next = base.includes(id) ? base.filter((mId) => mId !== id) : [...base, id];
    setAutoFilterEmptyMonths(false);
    setManualMonthIds(next);
  };

  const visibleMonths = useMemo(() => {
    const filtered = CALENDAR_MONTHS.filter((m) => selectedMonthIds.includes(m.id));
    return filtered.length > 0 ? filtered : CALENDAR_MONTHS;
  }, [selectedMonthIds]);

  const calendarDateRangeLabel = useMemo(() => {
    let minDate = '';
    let maxDate = '';

    if (autoFilterEmptyMonths) {
      const considerDate = (dateKey: string) => {
        if (!minDate || dateKey < minDate) minDate = dateKey;
        if (!maxDate || dateKey > maxDate) maxDate = dateKey;
      };

      for (const trip of trips) {
        considerDate(trip.startDate);
        considerDate(trip.endDate);
      }
      for (const [dateKey, entry] of Object.entries(days)) {
        if (hasDayContent(entry)) considerDate(dateKey);
      }
      for (const dateKey of Object.keys(dayStaysMap)) {
        considerDate(dateKey);
      }
      for (const [dateKey, events] of Object.entries(incomingTransportsMap)) {
        if (events && events.length > 0) considerDate(dateKey);
      }
      for (const [dateKey, events] of Object.entries(inTransitTransportsMap)) {
        if (events && events.length > 0) considerDate(dateKey);
      }
    }

    if (!minDate || !maxDate) {
      const firstMonth = visibleMonths[0];
      const lastMonth = visibleMonths[visibleMonths.length - 1];
      const lastDayNum = new Date(lastMonth.year, lastMonth.month, 0).getDate();
      minDate = `${firstMonth.year}-${String(firstMonth.month).padStart(2, '0')}-01`;
      maxDate = `${lastMonth.year}-${String(lastMonth.month).padStart(2, '0')}-${String(lastDayNum).padStart(2, '0')}`;
    }

    if (minDate === maxDate) {
      return formatShortDateSpanish(minDate);
    }
    return `Desde ${formatShortDateSpanish(minDate)} hasta ${formatShortDateSpanish(maxDate)}`;
  }, [
    autoFilterEmptyMonths,
    trips,
    days,
    dayStaysMap,
    incomingTransportsMap,
    inTransitTransportsMap,
    visibleMonths,
  ]);

  const clickTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef<{dateKey: string; time: number} | null>(null);

  useEffect(() => {
    return () => {
      if (clickTimerRef.current !== null) {
        window.clearTimeout(clickTimerRef.current);
      }
    };
  }, []);

  const cellText = CELL_TEXT_CLASSES[cellTextScale];
  const todayKey = getTodayKeyInRange();

  const previewRange = useMemo(() => {
    if (pendingRange) return pendingRange;
    if (rangeAnchor && rangeHover) return normalizeRange(rangeAnchor, rangeHover);
    if (rangeAnchor) return {startDate: rangeAnchor, endDate: rangeAnchor};
    return null;
  }, [pendingRange, rangeAnchor, rangeHover]);

  const previewSpend = useMemo(() => {
    if (!previewRange) return 0;
    let sum = 0;
    for (const [k, entry] of Object.entries(days)) {
      if (k >= previewRange.startDate && k <= previewRange.endDate) {
        sum += getDayTotal(entry);
      }
    }
    return sum;
  }, [days, previewRange]);

  const cancelRangeSelection = () => {
    setRangeMode(false);
    setRangeAnchor(null);
    setRangeHover(null);
    setIsDragging(false);
    setPendingRange(null);
    setTripName('');
    setTripTravelersInput('');
  };

  const handleCellClick = (dateKey: string, e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
      return;
    }

    const now = Date.now();

    if (rangeMode || e.shiftKey) {
      e.preventDefault();
      if (clickTimerRef.current !== null) {
        window.clearTimeout(clickTimerRef.current);
        clickTimerRef.current = null;
      }

      if (pendingRange) {
        const isSecondClickOfEndDoubleTap =
          e.detail >= 2 ||
          (lastTapRef.current !== null &&
            lastTapRef.current.dateKey === dateKey &&
            now - lastTapRef.current.time < 400);
        if (isSecondClickOfEndDoubleTap) {
          lastTapRef.current = null;
          return;
        }
        setPendingRange(null);
        setRangeAnchor(dateKey);
        setRangeHover(dateKey);
        lastTapRef.current = null;
        return;
      }

      if (!rangeAnchor) {
        setPendingRange(null);
        setRangeAnchor(dateKey);
        setRangeHover(dateKey);
        lastTapRef.current = null;
      } else {
        const normalized = normalizeRange(rangeAnchor, dateKey);
        setPendingRange(normalized);
        setRangeAnchor(null);
        setRangeHover(null);
        lastTapRef.current = {dateKey, time: now};
      }
      return;
    }

    const isDoubleClick =
      e.detail >= 2 ||
      (lastTapRef.current !== null &&
        lastTapRef.current.dateKey === dateKey &&
        now - lastTapRef.current.time < 350);

    if (isDoubleClick) {
      e.preventDefault();
      if (clickTimerRef.current !== null) {
        window.clearTimeout(clickTimerRef.current);
        clickTimerRef.current = null;
      }
      lastTapRef.current = null;
      setRangeMode(true);
      setPendingRange(null);
      setRangeAnchor(dateKey);
      setRangeHover(dateKey);
      return;
    }

    lastTapRef.current = {dateKey, time: now};
    if (clickTimerRef.current !== null) {
      window.clearTimeout(clickTimerRef.current);
    }
    clickTimerRef.current = window.setTimeout(() => {
      clickTimerRef.current = null;
      lastTapRef.current = null;
      onSelectDay(dateKey);
    }, 260);
  };

  const handleMouseDownCell = (dateKey: string, e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.closest('button[data-no-drag="true"]')
    ) {
      return;
    }
    if (rangeMode && !rangeAnchor && !pendingRange) {
      setRangeAnchor(dateKey);
      setRangeHover(dateKey);
      setIsDragging(true);
    }
  };

  const handleMouseEnterCell = (dateKey: string) => {
    if (rangeAnchor && !pendingRange) {
      setRangeHover(dateKey);
    }
  };

  const handleMouseUpGrid = () => {
    if (isDragging && rangeAnchor && rangeHover && rangeAnchor !== rangeHover) {
      setPendingRange(normalizeRange(rangeAnchor, rangeHover));
      setRangeAnchor(null);
      setRangeHover(null);
    }
    setIsDragging(false);
  };

  const handleSaveTrip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingRange) return;
    const travelers = parseTravelerNamesInput(tripTravelersInput);
    onCreateTrip({
      name: tripName.trim() || 'Nuevo viaje',
      startDate: pendingRange.startDate,
      endDate: pendingRange.endDate,
      color: tripColor,
      travelers: travelers.length > 0 ? travelers : undefined,
      peopleCount: travelers.length > 0 ? travelers.length : undefined,
    });
    cancelRangeSelection();
  };

  return (
    <section
      id="calendario"
      aria-label="Calendario continuo unificado de diciembre 2026 a diciembre 2027"
      onMouseUp={handleMouseUpGrid}
      onMouseLeave={() => setIsDragging(false)}
      className="space-y-3 sm:space-y-6"
    >
      {/* Top Toolbar: Range selection & Cell text sizing */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-300 bg-white p-2.5 shadow-xs sm:gap-4 sm:rounded-2xl sm:px-6 sm:py-4 dark:border-zinc-800 dark:bg-zinc-900">
        <div>
          <h2 className="font-display text-sm font-semibold text-stone-900 sm:text-2xl dark:text-zinc-100">
            Calendario · {calendarDateRangeLabel}
          </h2>
          <p className="hidden text-xs text-stone-500 sm:block dark:text-zinc-400">
            Todos los meses consecutivos en vista continua · Haz doble clic en cualquier casilla para empezar o terminar un viaje
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Cell Font-Size Stepper */}
          <div
            className="inline-flex min-h-[36px] items-center rounded-xl border border-stone-300 bg-white px-0.5 sm:min-h-[40px] sm:px-1 dark:border-zinc-700 dark:bg-zinc-900"
            role="group"
            aria-label="Tamaño de texto en casillas"
          >
            <span className="hidden pl-2 pr-1 text-[11px] font-medium text-stone-500 sm:inline dark:text-zinc-400">
              Casillas
            </span>
            <button
              type="button"
              disabled={cellTextScale === 'normal'}
              onClick={() =>
                onChangeCellTextScale(cellTextScale === 'xlarge' ? 'large' : 'normal')
              }
              aria-label="Reducir texto de las casillas"
              title="Reducir texto en casillas"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-100 disabled:opacity-35 sm:h-8 sm:w-8 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              A-
            </button>
            <span className="min-w-[18px] text-center text-[11px] font-semibold text-stone-700 sm:min-w-[20px] dark:text-zinc-300">
              {cellTextScale === 'xlarge' ? 'XL' : cellTextScale === 'large' ? 'G' : 'A'}
            </span>
            <button
              type="button"
              disabled={cellTextScale === 'xlarge'}
              onClick={() =>
                onChangeCellTextScale(cellTextScale === 'normal' ? 'large' : 'xlarge')
              }
              aria-label="Aumentar texto de las casillas"
              title="Aumentar texto en casillas"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold text-stone-800 transition-colors hover:bg-stone-100 disabled:opacity-35 sm:h-8 sm:w-8 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              A+
            </button>
          </div>

          {/* Choose Months Custom Picker */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMonthPicker(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 sm:min-h-[40px] sm:px-3.5 sm:py-2 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              title="Personalizar meses visibles"
            >
              <CalendarRange className="h-3.5 w-3.5 text-blue-600 sm:h-4 sm:w-4 dark:text-blue-400" />
              <span>Meses ({selectedMonthIds.length}/13)</span>
            </button>

            {showMonthPicker && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
                <div className="w-full max-w-md rounded-2xl border border-stone-300 bg-white p-6 shadow-2xl dark:border-zinc-700 dark:bg-zinc-900">
                  <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-zinc-800">
                    <h3 className="font-semibold text-base text-stone-900 dark:text-zinc-100">
                      Personalizar meses visibles
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowMonthPicker(false)}
                      className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 py-4">
                    <button
                      type="button"
                      onClick={handleSelectTripMonthsOnly}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                        autoFilterEmptyMonths
                          ? 'bg-blue-700 text-white dark:bg-blue-600'
                          : 'bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60'
                      }`}
                    >
                      Solo con actividad (auto)
                    </button>
                    <button
                      type="button"
                      onClick={handleSelectAllMonths}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                        !autoFilterEmptyMonths && selectedMonthIds.length === CALENDAR_MONTHS.length
                          ? 'bg-stone-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                          : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                      }`}
                    >
                      Mostrar todos (13)
                    </button>
                  </div>

                  {autoFilterEmptyMonths && activeMonthIds.length === 0 && (
                    <p className="mb-3 text-xs text-stone-500 dark:text-zinc-400">
                      Aún no hay actividad creada; se muestran todos los meses hasta que añadas un viaje o gasto.
                    </p>
                  )}

                  <div className="grid grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
                    {CALENDAR_MONTHS.map((m) => {
                      const isSelected = selectedMonthIds.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleToggleMonthId(m.id)}
                          className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-medium transition-colors ${
                            isSelected
                              ? 'bg-blue-700 text-white font-semibold shadow-xs dark:bg-blue-600'
                              : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:bg-zinc-800'
                          }`}
                        >
                          <span className="truncate">{m.name}</span>
                          {isSelected && <Check className="h-4 w-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-5 pt-4 border-t border-stone-200 dark:border-zinc-800 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setShowMonthPicker(false)}
                      className="rounded-xl bg-stone-900 px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
                    >
                      Aplicar y ver
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Range Selection Toggle */}
          <button
            type="button"
            onClick={() => {
              if (rangeMode) {
                cancelRangeSelection();
              } else {
                setRangeMode(true);
                setPendingRange(null);
                setRangeAnchor(null);
              }
            }}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors sm:min-h-[40px] sm:px-4 sm:py-2 whitespace-nowrap shrink-0 ${
              rangeMode
                ? 'bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500'
                : 'border border-stone-300 bg-white text-stone-800 hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <CalendarRange className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span className="sm:hidden">{rangeMode ? 'Cancelar' : 'Marcar viaje'}</span>
            <span className="hidden sm:inline">
              {rangeMode ? 'Cancelar selección' : 'Marcar viaje (varios días)'}
            </span>
          </button>
        </div>
      </div>

      {/* Contextual Range Selection Bar */}
      {(rangeMode || pendingRange) && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/90 p-4 shadow-sm dark:border-blue-900/70 dark:bg-blue-950/40">
          {!pendingRange ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-blue-950 dark:text-blue-100">
              <p>
                {!rangeAnchor
                  ? 'Paso 1: Pulsa el día de inicio del viaje en cualquier mes (o haz doble clic).'
                  : `Inicio elegido: ${formatShortDateSpanish(rangeAnchor)}. Paso 2: Pulsa o haz doble clic en el último día para terminar el viaje.`}
              </p>
              {rangeAnchor && (
                <button
                  type="button"
                  onClick={() => setPendingRange({startDate: rangeAnchor, endDate: rangeAnchor})}
                  className="font-semibold underline underline-offset-2"
                >
                  Guardar solo este día
                </button>
              )}
            </div>
          ) : (
            <form onSubmit={handleSaveTrip} className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-blue-950 dark:text-blue-100">
                  Viaje seleccionado: {formatShortDateSpanish(pendingRange.startDate)} –{' '}
                  {formatShortDateSpanish(pendingRange.endDate)}
                </p>
                <p className="text-xs text-blue-800 dark:text-blue-300">
                  {formatTripDuration(pendingRange.startDate, pendingRange.endDate)}
                  {previewSpend > 0 && (
                    <> · Gasto acumulado en estos días: {formatEuros(previewSpend)}</>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={tripName}
                  onChange={(e) => setTripName(e.target.value)}
                  placeholder="Nombre del viaje (ej. Roma en familia)"
                  aria-label="Nombre del viaje"
                  className="min-h-[40px] flex-1 rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:outline-none sm:w-52 dark:border-blue-800 dark:bg-zinc-900 dark:text-zinc-100"
                  autoFocus
                />

                <input
                  type="text"
                  value={tripTravelersInput}
                  onChange={(e) => setTripTravelersInput(e.target.value)}
                  placeholder="Viajantes (ej. Ana, Luis, Carlos)"
                  aria-label="Nombres de los viajantes separados por coma"
                  className="min-h-[40px] flex-1 rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:outline-none sm:w-56 dark:border-blue-800 dark:bg-zinc-900 dark:text-zinc-100"
                />

                <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Color del viaje">
                  {COLOR_OPTIONS.map((c) => {
                    const style = TRIP_COLOR_STYLES[c];
                    const selected = tripColor === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setTripColor(c)}
                        aria-label={style.label}
                        aria-checked={selected}
                        role="radio"
                        className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition-transform ${
                          selected
                            ? 'scale-110 border-stone-900 dark:border-white'
                            : 'border-transparent opacity-75 hover:opacity-100'
                        }`}
                      >
                        <span className={`h-5 w-5 rounded-full ${style.band}`} />
                      </button>
                    );
                  })}
                </div>

                <button
                  type="submit"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Guardar viaje</span>
                </button>
                <button
                  type="button"
                  onClick={cancelRangeSelection}
                  aria-label="Cancelar"
                  className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Stack of Active or All Months */}
      <div className="space-y-3 sm:space-y-6">
        {visibleMonths.map((monthDesc) => {
          const cells = getMonthDaysGrid(monthDesc.year, monthDesc.month);
          const monthTotal = getMonthTotal(monthDesc.id, days);

          return (
            <div
              key={monthDesc.id}
              id={`mes-${monthDesc.id}`}
              className="overflow-hidden rounded-xl border border-stone-300 bg-white shadow-xs sm:rounded-2xl dark:border-zinc-800 dark:bg-zinc-900"
            >
              {/* Month Header Strip */}
              <div className="flex items-center justify-between border-b border-stone-200 bg-[#FAF9F5] px-3 py-2 sm:px-6 sm:py-3 dark:border-zinc-800 dark:bg-zinc-950/70">
                <div className="flex items-baseline gap-3">
                  <h3 className="font-display text-base font-semibold tracking-tight text-stone-900 sm:text-2xl dark:text-zinc-100">
                    {monthDesc.name} {monthDesc.year}
                  </h3>
                </div>
                <div className="text-right">
                  <span className="hidden text-xs text-stone-500 sm:inline dark:text-zinc-400">
                    Total mes:{' '}
                  </span>
                  <span className="font-mono-num text-xs font-semibold text-stone-900 sm:text-sm dark:text-zinc-100">
                    {formatEuros(monthTotal)}
                  </span>
                </div>
              </div>

              {/* Weekday Header */}
              <div className="grid grid-cols-7 border-b border-stone-200 bg-stone-50/80 dark:border-zinc-800 dark:bg-zinc-950/40">
                {WEEKDAY_LABELS.map((label, idx) => (
                  <div
                    key={label}
                    className={`py-1 text-center text-[11px] font-semibold tracking-wide sm:py-2 sm:text-xs ${
                      idx >= 5
                        ? 'text-stone-500 dark:text-zinc-400'
                        : 'text-stone-700 dark:text-zinc-300'
                    }`}
                  >
                    {label}
                  </div>
                ))}
              </div>

              {/* Calendar Days Grid */}
              <div className="grid grid-cols-7 divide-x divide-y divide-stone-200 border-stone-200 select-none dark:divide-zinc-800">
                {cells.map((cell, index) => {
                  const {dateKey, day, monthShort, isCurrentMonth, isInSupportedRange} = cell;

                  if (!isInSupportedRange) {
                    return (
                      <div
                        key={dateKey}
                        aria-disabled="true"
                        className="flex min-h-[52px] flex-col justify-between bg-stone-50/70 p-1 text-stone-400 sm:min-h-[120px] sm:p-2.5 dark:bg-zinc-950/45 dark:text-zinc-600"
                      >
                        <div className="flex items-center gap-0.5 pt-0.5 sm:gap-1">
                          <span className="font-mono-num text-[11px] font-medium sm:text-sm">{day}</span>
                          <span className="text-[9px] font-medium uppercase tracking-wide sm:text-[10px]">
                            {monthShort}
                          </span>
                        </div>
                      </div>
                    );
                  }

                  const entry = days[dateKey];
                  const total = getDayTotal(entry);
                  const dayTrips = findTripsForDate(dateKey, trips);
                  const primaryTrip = dayTrips[0];
                  const tripStyle = primaryTrip ? TRIP_COLOR_STYLES[primaryTrip.color] : null;
                  const stayInfo = dayStaysMap[dateKey];
                  const stayStyle = stayInfo ? STAY_COLOR_STYLES[stayInfo.colorKey] : null;
                  const incomingArrivals = incomingTransportsMap[dateKey] ?? [];
                  const inTransit = inTransitTransportsMap[dateKey] ?? [];
                  const timedTransports = getEntryTransports(entry).filter(
                    (ev) => ev.departureTime || ev.arrivalTime || ev.crossesDay,
                  );
                  const isSelectedInRange =
                    previewRange !== null &&
                    dateKey >= previewRange.startDate &&
                    dateKey <= previewRange.endDate;
                  const isToday = dateKey === todayKey;
                  const isTripStart = primaryTrip && primaryTrip.startDate === dateKey;
                  const isMonday = index % 7 === 0;
                  const showTripLabel = primaryTrip && (isTripStart || isMonday || day === 1);
                  const routeSummary = getDayRouteDisplay(entry);
                  const autoTitle = getAutoDayQuickTitle(entry, stayInfo, incomingArrivals);
                  const effectiveTitle = getEffectiveDayQuickTitle(entry, stayInfo, incomingArrivals);
                  const hasManualQuickNote = Boolean(entry?.quickNote.trim());
                  const hasScheduleLines =
                    incomingArrivals.length > 0 || timedTransports.length > 0 || inTransit.length > 0;
                  const filledItemsCount = entry
                    ? [
                        entry.flightDesc || entry.flightPrice,
                        entry.carDesc || entry.carPrice,
                        entry.publicTransportDesc || entry.publicTransportPrice,
                        entry.transportDesc || entry.transportPrice,
                        entry.hotelDesc || entry.hotelPrice,
                        entry.foodDesc || entry.foodPrice,
                        entry.activitiesDesc || entry.activitiesPrice,
                        entry.excursionsDesc || entry.excursionsPrice,
                        entry.otherDesc || entry.otherPrice,
                      ].filter(Boolean).length
                    : 0;

                  return (
                    <div
                      key={dateKey}
                      onMouseDown={(e) => handleMouseDownCell(dateKey, e)}
                      onMouseEnter={() => handleMouseEnterCell(dateKey)}
                      onClick={(e) => handleCellClick(dateKey, e)}
                      className={`group relative flex min-h-[58px] cursor-pointer touch-manipulation flex-col justify-between overflow-hidden p-1 transition-colors sm:min-h-[130px] sm:p-2.5 ${
                        isSelectedInRange
                          ? 'bg-blue-100/80 ring-2 ring-inset ring-blue-600 dark:bg-blue-950/60 dark:ring-blue-400'
                          : stayStyle
                            ? `${stayStyle.cellBg} hover:brightness-98 ${!isCurrentMonth ? 'opacity-85' : ''}`
                            : tripStyle
                              ? `${tripStyle.cellBg} hover:brightness-98 ${!isCurrentMonth ? 'opacity-85' : ''}`
                              : isCurrentMonth
                                ? 'bg-white hover:bg-stone-50/90 dark:bg-zinc-900 dark:hover:bg-zinc-800/60'
                                : 'bg-stone-50/75 hover:bg-stone-100/80 dark:bg-zinc-950/40 dark:hover:bg-zinc-900/70'
                      }`}
                    >
                      {primaryTrip && tripStyle && (
                        <div
                          className={`absolute inset-x-0 top-0 h-1 sm:h-1.5 ${tripStyle.band}`}
                          aria-hidden="true"
                        />
                      )}

                      {stayStyle && (
                        <div
                          className={
                            primaryTrip && tripStyle
                              ? `absolute inset-y-0 left-0 w-0.5 sm:w-1 ${stayStyle.band}`
                              : `absolute inset-x-0 top-0 h-1 sm:h-1.5 ${stayStyle.band}`
                          }
                          aria-hidden="true"
                        />
                      )}

                      <div className="min-w-0 pt-0.5">
                        <div className="flex items-start justify-between gap-0.5 sm:gap-1">
                          <div className="flex items-baseline gap-0.5 sm:gap-1">
                            <span
                              className={`inline-flex items-center justify-center rounded-md px-0.5 font-mono-num font-semibold sm:px-1 ${cellText.dayBadge} ${
                                isToday
                                  ? 'bg-blue-700 text-white dark:bg-blue-500 dark:text-zinc-950'
                                  : isCurrentMonth
                                    ? 'text-stone-900 dark:text-zinc-100'
                                    : 'text-stone-500 dark:text-zinc-400'
                              }`}
                            >
                              {day}
                            </span>
                            {!isCurrentMonth && (
                              <span className={`font-medium text-stone-400 dark:text-zinc-500 ${cellText.monthShort}`}>
                                {monthShort}
                              </span>
                            )}
                          </div>

                          {total > 0 && (
                            <span
                              className={`font-mono-num font-semibold truncate ${cellText.price} ${
                                isCurrentMonth
                                  ? 'text-stone-800 dark:text-zinc-100'
                                  : 'text-stone-500 dark:text-zinc-400'
                              }`}
                            >
                              {formatEuros(total)}
                            </span>
                          )}
                        </div>

                        {showTripLabel && tripStyle && (
                          <p
                            className={`mt-1 truncate font-semibold leading-tight ${cellText.trip} ${tripStyle.text}`}
                          >
                            {primaryTrip.name}
                          </p>
                        )}

                        {hasManualQuickNote && routeSummary && (
                          <p
                            className={`mt-1 hidden truncate font-medium text-stone-700 sm:block dark:text-zinc-300 ${cellText.route}`}
                          >
                            {routeSummary}
                          </p>
                        )}

                        {hasScheduleLines && (
                          <div className="mt-0.5 hidden space-y-0.5 sm:block">
                            {incomingArrivals.slice(0, 2).map((ev) => (
                              <p
                                key={`in-${ev.id}`}
                                title={`Llega ${ev.arrivalTime ?? ''} (${ev.categoryLabel}: ${ev.from ? `${ev.from} → ` : ''}${ev.to || ev.desc}) · Salió el ${formatDayMonthSpanish(ev.departureDate)}${ev.departureTime ? ` a las ${ev.departureTime}` : ''}`}
                                className={`flex items-center gap-1 truncate font-semibold text-blue-700 dark:text-blue-300 ${cellText.item}`}
                              >
                                <TransportCategoryIcon category={ev.category} className="h-2.5 w-2.5 shrink-0" />
                                <span className="truncate">
                                  Llega{ev.arrivalTime ? ` ${ev.arrivalTime}` : ''}
                                  {ev.to ? ` ${ev.to}` : ''}
                                  {` (sal. ${formatDayMonthSpanish(ev.departureDate)})`}
                                </span>
                              </p>
                            ))}
                            {inTransit.slice(0, 1).map((ev) => (
                              <p
                                key={`tr-${ev.id}`}
                                className={`flex items-center gap-1 truncate font-medium text-blue-600 dark:text-blue-400 ${cellText.item}`}
                              >
                                <TransportCategoryIcon category={ev.category} className="h-2.5 w-2.5 shrink-0" />
                                <span className="truncate">
                                  En vuelo/ruta · llega {formatDayMonthSpanish(ev.arrivalDate)}
                                </span>
                              </p>
                            ))}
                            {timedTransports.slice(0, 2).map((ev) => (
                              <p
                                key={`dep-${ev.id}`}
                                title={`${ev.categoryLabel}: ${ev.desc}${ev.to ? ` → ${ev.to}` : ''} (${ev.scheduleLabel})`}
                                className={`flex items-center gap-1 truncate font-medium text-stone-700 dark:text-zinc-200 ${cellText.item}`}
                              >
                                <TransportCategoryIcon category={ev.category} className="h-2.5 w-2.5 shrink-0" />
                                <span className="truncate">
                                  {ev.compactScheduleLabel}
                                  {ev.to ? ` ${ev.to}` : ev.desc !== ev.categoryLabel ? ` ${ev.desc}` : ''}
                                </span>
                              </p>
                            ))}
                          </div>
                        )}

                        {filledItemsCount > 0 && !hasScheduleLines && (
                          <p
                            className={`mt-0.5 hidden truncate text-stone-500 sm:block dark:text-zinc-400 ${cellText.item}`}
                          >
                            {entry?.hotelDesc ||
                              entry?.flightDesc ||
                              entry?.carDesc ||
                              entry?.publicTransportDesc ||
                              entry?.transportDesc ||
                              entry?.foodDesc ||
                              entry?.activitiesDesc ||
                              entry?.excursionsDesc ||
                              `${filledItemsCount} conceptos`}
                          </p>
                        )}
                      </div>

                      <div className="mt-0.5 min-w-0 sm:mt-1 sm:pt-0.5">
                        {!rangeMode ? (
                          <input
                            type="text"
                            value={entry?.quickNote ?? ''}
                            onChange={(e) => onQuickNoteChange(dateKey, e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                            placeholder={autoTitle || 'Escribir...'}
                            title={effectiveTitle || undefined}
                            aria-label={`Nota rápida para el ${day} de ${monthShort}`}
                            className={`hidden w-full truncate rounded bg-transparent px-1 py-0.5 text-stone-800 focus:bg-white focus:ring-1 focus:ring-blue-500 focus:outline-none sm:block dark:text-zinc-100 dark:focus:bg-zinc-950 ${cellText.input} ${
                              hasManualQuickNote || autoTitle
                                ? `opacity-100 ${
                                    autoTitle && !hasManualQuickNote
                                      ? stayStyle
                                        ? `placeholder:font-medium ${
                                            stayInfo.colorKey === 'blue'
                                              ? 'placeholder:text-blue-900/90 dark:placeholder:text-blue-200/90'
                                              : stayInfo.colorKey === 'emerald'
                                                ? 'placeholder:text-emerald-900/90 dark:placeholder:text-emerald-200/90'
                                                : stayInfo.colorKey === 'amber'
                                                  ? 'placeholder:text-amber-900/90 dark:placeholder:text-amber-200/90'
                                                  : stayInfo.colorKey === 'violet'
                                                    ? 'placeholder:text-violet-900/90 dark:placeholder:text-violet-200/90'
                                                    : stayInfo.colorKey === 'cyan'
                                                      ? 'placeholder:text-cyan-900/90 dark:placeholder:text-cyan-200/90'
                                                      : 'placeholder:text-rose-900/90 dark:placeholder:text-rose-200/90'
                                          }`
                                        : 'placeholder:font-medium placeholder:text-stone-700 dark:placeholder:text-zinc-200'
                                      : 'placeholder:text-stone-400/80 dark:placeholder:text-zinc-500'
                                  }`
                                : 'opacity-0 placeholder:text-stone-400/80 group-hover:opacity-100 focus:opacity-100 dark:placeholder:text-zinc-500'
                            }`}
                          />
                        ) : null}

                        {incomingArrivals.length > 0 ? (
                          <p
                            className={`mt-0.5 line-clamp-2 font-semibold text-blue-700 sm:hidden dark:text-blue-300 ${cellText.mobileTitle}`}
                          >
                            Llega {incomingArrivals[0].arrivalTime ?? ''}{' '}
                            {incomingArrivals[0].to || incomingArrivals[0].desc}
                          </p>
                        ) : timedTransports.length > 0 ? (
                          <p
                            className={`mt-0.5 line-clamp-2 font-medium sm:hidden ${cellText.mobileTitle} ${
                              stayStyle ? stayStyle.text : 'text-stone-700 dark:text-zinc-300'
                            }`}
                          >
                            {timedTransports[0].compactScheduleLabel}
                            {timedTransports[0].to ? ` ${timedTransports[0].to}` : ''}
                          </p>
                        ) : effectiveTitle ? (
                          <p
                            className={`mt-0.5 line-clamp-2 font-medium sm:hidden ${cellText.mobileTitle} ${
                              stayStyle ? stayStyle.text : 'text-stone-700 dark:text-zinc-300'
                            }`}
                          >
                            {effectiveTitle}
                          </p>
                        ) : hasDayContent(entry) ? (
                          <div className="mt-0.5 flex items-center justify-end sm:hidden">
                            <span className="h-1.5 w-1.5 rounded-full bg-blue-700 dark:bg-blue-400" />
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
