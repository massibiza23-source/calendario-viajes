import type {
  CalendarState,
  CategoryBreakdown,
  DayEntry,
  MonthDescriptor,
  TransportCategoryKey,
  Trip,
  TripColor,
} from '../types/calendar';
import {
  type BackupManifestStats,
  getBackupManifestStats,
  saveLastBackupExportedAt,
} from './storage';

export const CALENDAR_MONTHS: MonthDescriptor[] = [
  {id: '2026-12', year: 2026, month: 12, name: 'Diciembre', shortName: 'Dic 26'},
  {id: '2027-01', year: 2027, month: 1, name: 'Enero', shortName: 'Ene'},
  {id: '2027-02', year: 2027, month: 2, name: 'Febrero', shortName: 'Feb'},
  {id: '2027-03', year: 2027, month: 3, name: 'Marzo', shortName: 'Mar'},
  {id: '2027-04', year: 2027, month: 4, name: 'Abril', shortName: 'Abr'},
  {id: '2027-05', year: 2027, month: 5, name: 'Mayo', shortName: 'May'},
  {id: '2027-06', year: 2027, month: 6, name: 'Junio', shortName: 'Jun'},
  {id: '2027-07', year: 2027, month: 7, name: 'Julio', shortName: 'Jul'},
  {id: '2027-08', year: 2027, month: 8, name: 'Agosto', shortName: 'Ago'},
  {id: '2027-09', year: 2027, month: 9, name: 'Septiembre', shortName: 'Sep'},
  {id: '2027-10', year: 2027, month: 10, name: 'Octubre', shortName: 'Oct'},
  {id: '2027-11', year: 2027, month: 11, name: 'Noviembre', shortName: 'Nov'},
  {id: '2027-12', year: 2027, month: 12, name: 'Diciembre', shortName: 'Dic 27'},
];

export const WEEKDAY_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
export const WEEKDAY_FULL_LABELS = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
];

export const TRIP_COLOR_STYLES: Record<
  TripColor,
  {
    label: string;
    band: string;
    cellBg: string;
    cellBorder: string;
    text: string;
    dot: string;
  }
> = {
  blue: {
    label: 'Azul cobalto',
    band: 'bg-blue-700 dark:bg-blue-500',
    cellBg: 'bg-blue-50/75 dark:bg-blue-950/35',
    cellBorder: 'border-blue-200 dark:border-blue-800/80',
    text: 'text-blue-800 dark:text-blue-200',
    dot: 'bg-blue-700 dark:bg-blue-400',
  },
  emerald: {
    label: 'Verde bosque',
    band: 'bg-emerald-700 dark:bg-emerald-500',
    cellBg: 'bg-emerald-50/75 dark:bg-emerald-950/30',
    cellBorder: 'border-emerald-200 dark:border-emerald-800/80',
    text: 'text-emerald-800 dark:text-emerald-200',
    dot: 'bg-emerald-700 dark:bg-emerald-400',
  },
  amber: {
    label: 'Ámbar cálido',
    band: 'bg-amber-600 dark:bg-amber-500',
    cellBg: 'bg-amber-50/80 dark:bg-amber-950/30',
    cellBorder: 'border-amber-200 dark:border-amber-800/80',
    text: 'text-amber-900 dark:text-amber-200',
    dot: 'bg-amber-600 dark:bg-amber-400',
  },
  violet: {
    label: 'Ciruela',
    band: 'bg-violet-700 dark:bg-violet-500',
    cellBg: 'bg-violet-50/75 dark:bg-violet-950/30',
    cellBorder: 'border-violet-200 dark:border-violet-800/80',
    text: 'text-violet-900 dark:text-violet-200',
    dot: 'bg-violet-700 dark:bg-violet-400',
  },
  slate: {
    label: 'Pizarra',
    band: 'bg-stone-700 dark:bg-zinc-400',
    cellBg: 'bg-stone-100/90 dark:bg-zinc-800/60',
    cellBorder: 'border-stone-300 dark:border-zinc-700',
    text: 'text-stone-800 dark:text-zinc-200',
    dot: 'bg-stone-700 dark:bg-zinc-400',
  },
};

export type StayColorKey = 'blue' | 'emerald' | 'amber' | 'violet' | 'cyan' | 'rose';

export const STAY_COLOR_KEYS: StayColorKey[] = [
  'blue',
  'emerald',
  'amber',
  'violet',
  'cyan',
  'rose',
];

export const STAY_COLOR_STYLES: Record<
  StayColorKey,
  {
    band: string;
    cellBg: string;
    text: string;
    dot: string;
  }
> = {
  blue: {
    band: 'bg-blue-600 dark:bg-blue-500',
    cellBg: 'bg-blue-50/75 dark:bg-blue-950/35',
    text: 'text-blue-900 dark:text-blue-200',
    dot: 'bg-blue-600 dark:bg-blue-400',
  },
  emerald: {
    band: 'bg-emerald-600 dark:bg-emerald-500',
    cellBg: 'bg-emerald-50/75 dark:bg-emerald-950/30',
    text: 'text-emerald-900 dark:text-emerald-200',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
  },
  amber: {
    band: 'bg-amber-500 dark:bg-amber-400',
    cellBg: 'bg-amber-50/80 dark:bg-amber-950/30',
    text: 'text-amber-900 dark:text-amber-200',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
  violet: {
    band: 'bg-violet-600 dark:bg-violet-500',
    cellBg: 'bg-violet-50/75 dark:bg-violet-950/30',
    text: 'text-violet-900 dark:text-violet-200',
    dot: 'bg-violet-600 dark:bg-violet-400',
  },
  cyan: {
    band: 'bg-cyan-600 dark:bg-cyan-500',
    cellBg: 'bg-cyan-50/75 dark:bg-cyan-950/30',
    text: 'text-cyan-900 dark:text-cyan-200',
    dot: 'bg-cyan-600 dark:bg-cyan-400',
  },
  rose: {
    band: 'bg-rose-600 dark:bg-rose-500',
    cellBg: 'bg-rose-50/75 dark:bg-rose-950/30',
    text: 'text-rose-900 dark:text-rose-200',
    dot: 'bg-rose-600 dark:bg-rose-400',
  },
};

export function normalizePlaceKey(value?: string): string {
  return (value ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export function resolveExpenseSiteLabel(
  itemFrom?: string,
  itemTo?: string,
  defaultSite = 'Sin sitio asignado',
): string {
  const f = (itemFrom ?? '').trim();
  const t = (itemTo ?? '').trim();
  if (f && t) {
    return t;
  }
  if (t) return t;
  if (f) return f;
  return defaultSite.trim() || 'Sin sitio asignado';
}

export interface DayStayInfo {
  place: string;
  previousPlace?: string;
  stayIndex: number;
  dayNumberInStay: number;
  totalDaysInStay: number;
  startDate: string;
  endDate: string;
  isArrivalDay: boolean;
  colorKey: StayColorKey;
}

export function getDayStaysMap(
  days: Record<string, DayEntry>,
  trips: Trip[],
): Record<string, DayStayInfo> {
  const entries = Object.values(days)
    .filter((entry) => hasDayContent(entry))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (entries.length === 0) return {};

  const stays: Array<{
    place: string;
    startDate: string;
    endDate: string;
    colorKey: StayColorKey;
  }> = [];

  const placeColorMap = new Map<string, StayColorKey>();
  let nextColorIdx = 0;

  const pickColorForPlace = (place: string, prevColor?: StayColorKey): StayColorKey => {
    const norm = place.trim().toLowerCase();
    const existing = placeColorMap.get(norm);
    if (existing && existing !== prevColor) {
      return existing;
    }
    let chosen = STAY_COLOR_KEYS[nextColorIdx % STAY_COLOR_KEYS.length];
    if (chosen === prevColor) {
      nextColorIdx += 1;
      chosen = STAY_COLOR_KEYS[nextColorIdx % STAY_COLOR_KEYS.length];
    }
    nextColorIdx += 1;
    if (!existing) {
      placeColorMap.set(norm, chosen);
    }
    return chosen;
  };

  for (const entry of entries) {
    const dayDestinations: string[] = [];
    if (entry.to.trim()) dayDestinations.push(entry.to.trim());
    if (entry.extraRoutes) {
      for (const r of entry.extraRoutes) {
        if (r.to.trim()) dayDestinations.push(r.to.trim());
      }
    }
    if (dayDestinations.length === 0) {
      const fallbackDest = getLastDestinationOfEntry(entry);
      if (fallbackDest) dayDestinations.push(fallbackDest);
    }

    // Use the end-of-day destination if multiple stops occur on the same day
    const finalDest =
      dayDestinations.length > 0 ? dayDestinations[dayDestinations.length - 1] : '';

    // If the day's trip to finalDest is an overnight leg arriving on a later day (e.g. night flight 24 -> morning 25)
    // and there is no hotel booked on the departure night, start the stay at the arrival date.
    const overnightArrivalForEntry = getEntryOvernightArrivalDate(entry, finalDest);
    const effectiveArrivalDate =
      overnightArrivalForEntry && !entry.hotelDesc.trim() && !entry.hotelCheckIn
        ? overnightArrivalForEntry
        : entry.date;

    let hotelLastNight = '';
    if (entry.hotelCheckOut) {
      const candidate = getPrevDateKey(entry.hotelCheckOut);
      if (candidate >= effectiveArrivalDate && candidate <= '2027-12-31') {
        hotelLastNight = candidate;
      }
    }

    if (finalDest) {
      const currentStay = stays[stays.length - 1];
      if (!currentStay || normalizePlaceKey(currentStay.place) !== normalizePlaceKey(finalDest)) {
        if (currentStay) {
          const dayBefore = getPrevDateKey(effectiveArrivalDate);
          if (dayBefore >= currentStay.startDate) {
            currentStay.endDate = dayBefore;
          }
        }
        const colorKey = pickColorForPlace(finalDest, currentStay?.colorKey);
        stays.push({
          place: finalDest,
          startDate: effectiveArrivalDate,
          endDate: hotelLastNight > effectiveArrivalDate ? hotelLastNight : effectiveArrivalDate,
          colorKey,
        });
      } else {
        const candidateEnd = hotelLastNight > effectiveArrivalDate ? hotelLastNight : effectiveArrivalDate;
        if (candidateEnd > currentStay.endDate) {
          currentStay.endDate = candidateEnd;
        }
      }
    } else if (stays.length > 0) {
      const currentStay = stays[stays.length - 1];
      const candidateEnd = hotelLastNight > entry.date ? hotelLastNight : entry.date;
      if (candidateEnd > currentStay.endDate) {
        currentStay.endDate = candidateEnd;
      }
    }
  }

  // If the last stay falls inside a marked Trip whose endDate extends further, color up to trip endDate
  if (stays.length > 0 && trips.length > 0) {
    const lastStay = stays[stays.length - 1];
    for (const trip of trips) {
      if (
        lastStay.startDate >= trip.startDate &&
        lastStay.startDate <= trip.endDate &&
        trip.endDate > lastStay.endDate
      ) {
        lastStay.endDate = trip.endDate;
      }
    }
  }

  // Also ensure any stay inside a trip doesn't cross into the startDate of the next stay
  for (let i = 0; i < stays.length - 1; i++) {
    const cur = stays[i];
    const next = stays[i + 1];
    if (cur.endDate >= next.startDate) {
      const dayBeforeNext = getPrevDateKey(next.startDate);
      cur.endDate = dayBeforeNext >= cur.startDate ? dayBeforeNext : cur.startDate;
    }
  }

  const result: Record<string, DayStayInfo> = {};

  stays.forEach((stay, stayIndex) => {
    const dur = getTripDuration(stay.startDate, stay.endDate);
    const totalDaysInStay = Math.max(1, dur.days);
    const prevStayPlace = stayIndex > 0 ? stays[stayIndex - 1].place : undefined;
    let cursor = stay.startDate;
    let dayNum = 1;
    let guard = 0;
    while (cursor <= stay.endDate && guard < 400) {
      if (isDateKeyInSupportedRange(cursor)) {
        result[cursor] = {
          place: stay.place,
          previousPlace: cursor === stay.startDate ? prevStayPlace : undefined,
          stayIndex,
          dayNumberInStay: dayNum,
          totalDaysInStay,
          startDate: stay.startDate,
          endDate: stay.endDate,
          isArrivalDay: cursor === stay.startDate,
          colorKey: stay.colorKey,
        };
      }
      cursor = getNextDateKey(cursor);
      dayNum += 1;
      guard += 1;
    }
  });

  return result;
}

export function getAutoDayQuickTitle(
  entry?: DayEntry | null,
  stayInfo?: DayStayInfo | null,
  incomingArrivals?: ScheduledTransportEvent[],
): string {
  if (entry) {
    const route = getDayRouteDisplay(entry);
    if (route) return route;
  }

  if (incomingArrivals && incomingArrivals.length > 0 && !stayInfo) {
    const first = incomingArrivals[0];
    const timePart = first.arrivalTime ? ` ${first.arrivalTime}` : '';
    const placePart = first.to || first.desc || first.categoryLabel;
    return `Llega${timePart} · ${placePart}`;
  }

  if (stayInfo) {
    return stayInfo.totalDaysInStay > 1
      ? `En ${stayInfo.place} (${stayInfo.dayNumberInStay}/${stayInfo.totalDaysInStay})`
      : `En ${stayInfo.place}`;
  }

  if (!entry) return '';

  const firstConcept =
    entry.hotelDesc.trim() ||
    entry.flightDesc.trim() ||
    entry.carDesc.trim() ||
    entry.publicTransportDesc.trim() ||
    entry.transportDesc.trim() ||
    entry.extraTransports?.[0]?.desc.trim() ||
    entry.activitiesDesc.trim() ||
    entry.excursionsDesc.trim() ||
    entry.foodDesc.trim() ||
    entry.otherDesc.trim();

  if (firstConcept) return firstConcept;

  const trimmedNotes = entry.notes.trim();
  if (trimmedNotes) {
    const firstLine = trimmedNotes.split('\n')[0].trim();
    return firstLine.length > 42 ? `${firstLine.slice(0, 40)}…` : firstLine;
  }

  return '';
}

export function getEffectiveDayQuickTitle(
  entry?: DayEntry | null,
  stayInfo?: DayStayInfo | null,
  incomingArrivals?: ScheduledTransportEvent[],
): string {
  if (entry && entry.quickNote.trim()) {
    return entry.quickNote.trim();
  }
  return getAutoDayQuickTitle(entry, stayInfo, incomingArrivals);
}

export function createEmptyDayEntry(date: string): DayEntry {
  return {
    date,
    quickNote: '',
    from: '',
    to: '',
    flightDesc: '',
    flightPrice: null,
    carDesc: '',
    carPrice: null,
    publicTransportDesc: '',
    publicTransportPrice: null,
    transportDesc: '',
    transportPrice: null,
    hotelDesc: '',
    hotelPrice: null,
    foodDesc: '',
    foodPrice: null,
    activitiesDesc: '',
    activitiesPrice: null,
    excursionsDesc: '',
    excursionsPrice: null,
    otherDesc: '',
    otherPrice: null,
    notes: '',
    updatedAt: new Date().toISOString(),
  };
}

export function getDayTotal(entry?: DayEntry | null): number {
  if (!entry) return 0;
  const extraTransportSum = (entry.extraTransports ?? []).reduce(
    (acc, leg) => acc + (leg.price ?? 0),
    0,
  );
  return (
    (entry.flightPrice ?? 0) +
    (entry.carPrice ?? 0) +
    (entry.publicTransportPrice ?? 0) +
    (entry.transportPrice ?? 0) +
    extraTransportSum +
    (entry.hotelPrice ?? 0) +
    (entry.foodPrice ?? 0) +
    (entry.activitiesPrice ?? 0) +
    (entry.excursionsPrice ?? 0) +
    (entry.otherPrice ?? 0)
  );
}

export function formatRoutePair(from?: string, to?: string): string {
  const f = (from ?? '').trim();
  const t = (to ?? '').trim();
  if (f && t) return `${f} → ${t}`;
  if (t) return `→ ${t}`;
  if (f) return `Desde ${f}`;
  return '';
}

export function getDayRouteDisplay(entry?: DayEntry | null): string {
  if (!entry) return '';
  const stops: string[] = [];
  const main = formatRoutePair(entry.from, entry.to);
  if (main) stops.push(main);
  if (entry.extraRoutes) {
    for (const r of entry.extraRoutes) {
      const s = formatRoutePair(r.from, r.to);
      if (s) stops.push(s);
    }
  }
  return stops.join(' · ');
}

export function normalizeSafeExternalUrl(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return undefined;

  const hasExplicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  try {
    if (hasExplicitScheme) {
      const parsed = new URL(trimmed);
      if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname) {
        return parsed.href;
      }
      return undefined;
    }
    if (!trimmed.includes('.') || trimmed.startsWith('/') || trimmed.startsWith('.')) {
      return undefined;
    }
    const parsed = new URL(`https://${trimmed}`);
    if (parsed.protocol === 'https:' && parsed.hostname.includes('.')) {
      return parsed.href;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function hasDayContent(entry?: DayEntry | null): boolean {
  if (!entry) return false;
  const hasExtraRoutes = Boolean(
    entry.extraRoutes?.some((r) => r.from.trim() || r.to.trim()),
  );
  const hasExtraTransports = Boolean(entry.extraTransports && entry.extraTransports.length > 0);
  const hasTravelers = Boolean(entry.travelers && entry.travelers.length > 0);
  return Boolean(
    entry.quickNote.trim() ||
      entry.from.trim() ||
      entry.to.trim() ||
      hasExtraRoutes ||
      hasExtraTransports ||
      hasTravelers ||
      entry.flightDesc.trim() ||
      entry.flightFrom?.trim() ||
      entry.flightTo?.trim() ||
      entry.flightLink?.trim() ||
      entry.flightDepartureTime ||
      entry.flightArrivalDate ||
      entry.flightArrivalTime ||
      entry.carDesc.trim() ||
      entry.carFrom?.trim() ||
      entry.carTo?.trim() ||
      entry.carLink?.trim() ||
      entry.carDepartureTime ||
      entry.carArrivalDate ||
      entry.carArrivalTime ||
      entry.publicTransportDesc.trim() ||
      entry.publicTransportFrom?.trim() ||
      entry.publicTransportTo?.trim() ||
      entry.publicTransportLink?.trim() ||
      entry.publicTransportDepartureTime ||
      entry.publicTransportArrivalDate ||
      entry.publicTransportArrivalTime ||
      entry.transportDesc.trim() ||
      entry.transportFrom?.trim() ||
      entry.transportTo?.trim() ||
      entry.transportLink?.trim() ||
      entry.transportDepartureTime ||
      entry.transportArrivalDate ||
      entry.transportArrivalTime ||
      entry.hotelDesc.trim() ||
      entry.hotelFrom?.trim() ||
      entry.hotelTo?.trim() ||
      entry.hotelLink?.trim() ||
      entry.foodDesc.trim() ||
      entry.foodFrom?.trim() ||
      entry.foodTo?.trim() ||
      entry.foodLink?.trim() ||
      entry.activitiesDesc.trim() ||
      entry.activitiesFrom?.trim() ||
      entry.activitiesTo?.trim() ||
      entry.activitiesLink?.trim() ||
      entry.excursionsDesc.trim() ||
      entry.excursionsFrom?.trim() ||
      entry.excursionsTo?.trim() ||
      entry.excursionsLink?.trim() ||
      entry.otherDesc.trim() ||
      entry.otherFrom?.trim() ||
      entry.otherTo?.trim() ||
      entry.otherLink?.trim() ||
      entry.notes.trim() ||
      getDayTotal(entry) > 0,
  );
}

export function formatEuros(amount: number): string {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatEurosStrict(amount: number): string {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export const DEFAULT_BRL_PER_EUR = 6.0;

export function eurToBrl(eurAmount: number, brlPerEur = DEFAULT_BRL_PER_EUR): number {
  const rate = Number.isFinite(brlPerEur) && brlPerEur > 0 ? brlPerEur : DEFAULT_BRL_PER_EUR;
  return Math.round(eurAmount * rate * 100) / 100;
}

export function brlToEur(brlAmount: number, brlPerEur = DEFAULT_BRL_PER_EUR): number {
  const rate = Number.isFinite(brlPerEur) && brlPerEur > 0 ? brlPerEur : DEFAULT_BRL_PER_EUR;
  return Math.round((brlAmount / rate) * 100) / 100;
}

export function formatReaisStrict(brlAmount: number): string {
  const formatted = new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(brlAmount);
  return `R$ ${formatted}`;
}

export function formatReaisCompact(brlAmount: number): string {
  const isWhole = Math.abs(brlAmount % 1) < 0.005;
  const formatted = new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(brlAmount);
  return `R$ ${formatted}`;
}

export function formatDualCurrency(
  eurAmount: number,
  brlPerEur = DEFAULT_BRL_PER_EUR,
  showBrl = true,
): string {
  if (!showBrl) return formatEurosStrict(eurAmount);
  return `${formatEurosStrict(eurAmount)} · ${formatReaisStrict(eurToBrl(eurAmount, brlPerEur))}`;
}

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function toDateKey(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function parseDateKey(dateKey: string): {year: number; month: number; day: number} {
  const [y, m, d] = dateKey.split('-').map(Number);
  return {year: y, month: m, day: d};
}

export function formatDateSpanish(dateKey: string): string {
  const {year, month, day} = parseDateKey(dateKey);
  const monthDesc = CALENDAR_MONTHS.find((m) => m.year === year && m.month === month);
  const jsDate = new Date(year, month - 1, day);
  const weekdayIdx = (jsDate.getDay() + 6) % 7;
  const weekdayName = WEEKDAY_FULL_LABELS[weekdayIdx];
  const monthName = monthDesc ? monthDesc.name.toLowerCase() : `${month}`;
  return `${weekdayName}, ${day} de ${monthName} de ${year}`;
}

export function formatShortDateSpanish(dateKey: string): string {
  const {year, month, day} = parseDateKey(dateKey);
  const monthNames = [
    'ene',
    'feb',
    'mar',
    'abr',
    'may',
    'jun',
    'jul',
    'ago',
    'sep',
    'oct',
    'nov',
    'dic',
  ];
  return `${day} ${monthNames[month - 1]} ${year}`;
}

export function formatDayMonthSpanish(dateKey: string): string {
  const {month, day} = parseDateKey(dateKey);
  const monthNames = [
    'ene',
    'feb',
    'mar',
    'abr',
    'may',
    'jun',
    'jul',
    'ago',
    'sep',
    'oct',
    'nov',
    'dic',
  ];
  return `${day} ${monthNames[month - 1] ?? month}`;
}

export interface CalendarGridCell {
  dateKey: string;
  day: number;
  monthShort: string;
  isCurrentMonth: boolean;
  isInSupportedRange: boolean;
}

const SHORT_MONTH_NAMES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

export function isDateKeyInSupportedRange(dateKey: string): boolean {
  return dateKey >= '2026-12-01' && dateKey <= '2027-12-31';
}

export function getMonthDaysGrid(year: number, month: number): CalendarGridCell[] {
  const firstDay = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0

  const cells: CalendarGridCell[] = [];

  // Previous month trailing days
  if (startOffset > 0) {
    const prevMonthLastDate = new Date(year, month - 1, 0);
    const prevYear = prevMonthLastDate.getFullYear();
    const prevMonth = prevMonthLastDate.getMonth() + 1;
    const prevTotalDays = prevMonthLastDate.getDate();

    for (let i = startOffset - 1; i >= 0; i--) {
      const d = prevTotalDays - i;
      const dateKey = toDateKey(prevYear, prevMonth, d);
      cells.push({
        dateKey,
        day: d,
        monthShort: SHORT_MONTH_NAMES[prevMonth - 1],
        isCurrentMonth: false,
        isInSupportedRange: isDateKeyInSupportedRange(dateKey),
      });
    }
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const dateKey = toDateKey(year, month, d);
    cells.push({
      dateKey,
      day: d,
      monthShort: SHORT_MONTH_NAMES[month - 1],
      isCurrentMonth: true,
      isInSupportedRange: isDateKeyInSupportedRange(dateKey),
    });
  }

  // Next month leading days to complete the week row(s)
  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const trailingCount = 7 - remainder;
    const nextMonthFirstDate = new Date(year, month, 1);
    const nextYear = nextMonthFirstDate.getFullYear();
    const nextMonth = nextMonthFirstDate.getMonth() + 1;

    for (let d = 1; d <= trailingCount; d++) {
      const dateKey = toDateKey(nextYear, nextMonth, d);
      cells.push({
        dateKey,
        day: d,
        monthShort: SHORT_MONTH_NAMES[nextMonth - 1],
        isCurrentMonth: false,
        isInSupportedRange: isDateKeyInSupportedRange(dateKey),
      });
    }
  }

  return cells;
}

export function normalizeRange(a: string, b: string): {startDate: string; endDate: string} {
  return a <= b ? {startDate: a, endDate: b} : {startDate: b, endDate: a};
}

export function getTripDuration(startDate: string, endDate: string): {days: number; nights: number} {
  const s = parseDateKey(startDate);
  const e = parseDateKey(endDate);
  const startUTC = Date.UTC(s.year, s.month - 1, s.day);
  const endUTC = Date.UTC(e.year, e.month - 1, e.day);
  const diff = Math.max(0, Math.round((endUTC - startUTC) / 86400000));
  return {
    days: diff + 1,
    nights: diff,
  };
}

export function formatTripDuration(startDate: string, endDate: string): string {
  const {days, nights} = getTripDuration(startDate, endDate);
  const dayLabel = days === 1 ? '1 día' : `${days} días`;
  const nightLabel = nights === 1 ? '1 noche' : `${nights} noches`;
  return `${dayLabel} · ${nightLabel}`;
}

export function getTripTotal(trip: Trip, days: Record<string, DayEntry>): number {
  let total = 0;
  for (const [dateKey, entry] of Object.entries(days)) {
    if (dateKey >= trip.startDate && dateKey <= trip.endDate) {
      total += getDayTotal(entry);
    }
  }
  return total;
}

export function getMonthTotal(monthId: string, days: Record<string, DayEntry>): number {
  let total = 0;
  for (const [dateKey, entry] of Object.entries(days)) {
    if (dateKey.startsWith(monthId)) {
      total += getDayTotal(entry);
    }
  }
  return total;
}

export function getCalendarTotal(days: Record<string, DayEntry>): number {
  let total = 0;
  for (const entry of Object.values(days)) {
    total += getDayTotal(entry);
  }
  return total;
}

export function getCategoryBreakdown(
  days: Record<string, DayEntry>,
  monthFilter?: string,
): CategoryBreakdown[] {
  const totals = {
    flightPrice: 0,
    carPrice: 0,
    publicTransportPrice: 0,
    transportPrice: 0,
    hotelPrice: 0,
    foodPrice: 0,
    activitiesPrice: 0,
    excursionsPrice: 0,
    otherPrice: 0,
  };

  for (const [dateKey, entry] of Object.entries(days)) {
    if (monthFilter && !dateKey.startsWith(monthFilter)) continue;
    totals.flightPrice += entry.flightPrice ?? 0;
    totals.carPrice += entry.carPrice ?? 0;
    totals.publicTransportPrice += entry.publicTransportPrice ?? 0;
    totals.transportPrice += entry.transportPrice ?? 0;
    if (entry.extraTransports) {
      for (const leg of entry.extraTransports) {
        if (leg.price === null) continue;
        if (leg.category === 'flight') totals.flightPrice += leg.price;
        else if (leg.category === 'car') totals.carPrice += leg.price;
        else if (leg.category === 'publicTransport') totals.publicTransportPrice += leg.price;
        else if (leg.category === 'transport') totals.transportPrice += leg.price;
      }
    }
    totals.hotelPrice += entry.hotelPrice ?? 0;
    totals.foodPrice += entry.foodPrice ?? 0;
    totals.activitiesPrice += entry.activitiesPrice ?? 0;
    totals.excursionsPrice += entry.excursionsPrice ?? 0;
    totals.otherPrice += entry.otherPrice ?? 0;
  }

  return [
    {
      key: 'flightPrice',
      label: 'Vuelos',
      total: totals.flightPrice,
      colorClass: 'bg-blue-600 dark:bg-blue-500',
      barHex: '#2563EB',
    },
    {
      key: 'carPrice',
      label: 'Coches, alquiler y gasolina',
      total: totals.carPrice,
      colorClass: 'bg-indigo-600 dark:bg-indigo-400',
      barHex: '#4F46E5',
    },
    {
      key: 'publicTransportPrice',
      label: 'Transporte público',
      total: totals.publicTransportPrice,
      colorClass: 'bg-sky-600 dark:bg-sky-400',
      barHex: '#0284C7',
    },
    {
      key: 'transportPrice',
      label: 'Taxi, Uber y VTC',
      total: totals.transportPrice,
      colorClass: 'bg-violet-600 dark:bg-violet-500',
      barHex: '#7C3AED',
    },
    {
      key: 'hotelPrice',
      label: 'Hotel y alojamiento',
      total: totals.hotelPrice,
      colorClass: 'bg-emerald-600 dark:bg-emerald-500',
      barHex: '#059669',
    },
    {
      key: 'foodPrice',
      label: 'Comida',
      total: totals.foodPrice,
      colorClass: 'bg-amber-500 dark:bg-amber-400',
      barHex: '#D97706',
    },
    {
      key: 'activitiesPrice',
      label: 'Actividades',
      total: totals.activitiesPrice,
      colorClass: 'bg-cyan-600 dark:bg-cyan-500',
      barHex: '#0891B2',
    },
    {
      key: 'excursionsPrice',
      label: 'Excursiones y diversión',
      total: totals.excursionsPrice,
      colorClass: 'bg-rose-600 dark:bg-rose-500',
      barHex: '#E11D48',
    },
    {
      key: 'otherPrice',
      label: 'Otros gastos',
      total: totals.otherPrice,
      colorClass: 'bg-stone-500 dark:bg-zinc-400',
      barHex: '#78716C',
    },
  ];
}

export function findTripsForDate(dateKey: string, trips: Trip[]): Trip[] {
  return trips.filter((t) => dateKey >= t.startDate && dateKey <= t.endDate);
}

export function mergeTravelerNames(
  ...lists: Array<string[] | undefined>
): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const list of lists) {
    if (!list) continue;
    for (const raw of list) {
      const clean = raw.trim();
      if (!clean) continue;
      const norm = clean.toLowerCase();
      if (!seen.has(norm)) {
        seen.add(norm);
        result.push(clean);
      }
    }
  }
  return result;
}

export function parseTravelerNamesInput(raw: string): string[] {
  const parts = raw.split(/[,;\n]+/);
  return mergeTravelerNames(parts);
}

export function getEffectiveDayTravelers(
  entry?: DayEntry | null,
  dayTrips?: Trip[],
): string[] {
  if (entry?.travelers !== undefined) {
    return mergeTravelerNames(entry.travelers);
  }
  if (dayTrips && dayTrips.length > 0) {
    return mergeTravelerNames(...dayTrips.map((t) => t.travelers));
  }
  return [];
}

export function getAllTravelerSuggestions(
  days: Record<string, DayEntry>,
  trips: Trip[],
): string[] {
  return mergeTravelerNames(
    ...trips.map((t) => t.travelers),
    ...Object.values(days).map((d) => d.travelers),
  );
}

export function getEffectivePeopleCount(
  entry?: DayEntry | null,
  dayTrips?: Trip[],
  globalPeopleCount = 1,
): number {
  const travelers = getEffectiveDayTravelers(entry, dayTrips);
  const raw = entry?.peopleCount ?? dayTrips?.[0]?.peopleCount ?? globalPeopleCount;
  const base = Math.max(1, Math.floor(raw || 1));
  return Math.max(1, Math.min(99, Math.max(base, travelers.length)));
}

export function getTodayKeyInRange(): string {
  const now = new Date();
  const key = toDateKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
  if (key >= '2026-12-01' && key <= '2027-12-31') {
    return key;
  }
  return '2026-12-01';
}

export function getInitialMonthId(): string {
  const now = new Date();
  const currentId = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
  const match = CALENDAR_MONTHS.find((m) => m.id === currentId);
  return match ? match.id : '2026-12';
}

export function buildCsvContent(state: CalendarState): string {
  const headers = [
    'Fecha',
    'Viaje',
    'Desde',
    'Hasta',
    'Otros sitios (desde → hasta)',
    'Nota rápida',
    'Vuelo',
    'Precio vuelo (€)',
    'Coches / Alquiler / Gasolina',
    'Precio coche (€)',
    'Transporte público',
    'Precio transporte público (€)',
    'Taxi / Uber / VTC',
    'Precio taxi/Uber (€)',
    'Hotel / Alojamiento',
    'Check-in / Check-out hotel',
    'Precio hotel (€)',
    'Comida',
    'Precio comida (€)',
    'Actividades',
    'Precio actividades (€)',
    'Excursiones y diversión',
    'Precio excursiones/diversión (€)',
    'Otros gastos',
    'Precio otros (€)',
    'Enlaces de reserva',
    'Personas',
    'Viajantes',
    'Total día (€)',
    'Total día (R$)',
    'Notas libres',
  ];

  const escapeCsv = (val: string | number | null | undefined): string => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (/[",\n\r;]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const withRouteAndSchedule = (
    desc: string,
    from: string | undefined,
    to: string | undefined,
    depDate: string,
    depTime?: string,
    arrDate?: string,
    arrTime?: string,
  ): string => {
    const route = formatRoutePair(from, to);
    const timing = computeTransportTiming(depDate, depTime, arrDate, arrTime);
    const meta = [route, timing.scheduleLabel].filter(Boolean).join(' | ');
    if (!meta) return desc;
    return desc.trim() ? `${desc.trim()} [${meta}]` : `[${meta}]`;
  };

  const sortedEntries = Object.values(state.days)
    .filter((entry) => hasDayContent(entry))
    .sort((a, b) => a.date.localeCompare(b.date));

  const rows = sortedEntries.map((entry) => {
    const dayTrips = findTripsForDate(entry.date, state.trips);
    const tripNames = dayTrips.map((t) => t.name).join(' / ');
    const extraRoutesText = (entry.extraRoutes ?? [])
      .map((r) => formatRoutePair(r.from, r.to))
      .filter(Boolean)
      .join(' | ');
    const dayTotal = getDayTotal(entry);
    const people = getEffectivePeopleCount(entry, dayTrips, state.peopleCount);
    const travelersText = getEffectiveDayTravelers(entry, dayTrips).join(', ');

    const extraByCat = (cat: TransportCategoryKey): string =>
      (entry.extraTransports ?? [])
        .filter((leg) => leg.category === cat)
        .map((leg) =>
          withRouteAndSchedule(
            leg.desc || TRANSPORT_CATEGORY_LABELS[leg.category],
            leg.from,
            leg.to,
            entry.date,
            leg.departureTime,
            leg.arrivalDate,
            leg.arrivalTime,
          ),
        )
        .join(' + ');

    const sumExtraPrice = (cat: TransportCategoryKey): number =>
      (entry.extraTransports ?? [])
        .filter((leg) => leg.category === cat)
        .reduce((acc, leg) => acc + (leg.price ?? 0), 0);

    const flightText = [
      withRouteAndSchedule(
        entry.flightDesc,
        entry.flightFrom,
        entry.flightTo,
        entry.date,
        entry.flightDepartureTime,
        entry.flightArrivalDate,
        entry.flightArrivalTime,
      ),
      extraByCat('flight'),
    ]
      .filter(Boolean)
      .join(' + ');
    const flightPriceSum = (entry.flightPrice ?? 0) + sumExtraPrice('flight');

    const carText = [
      withRouteAndSchedule(
        entry.carDesc,
        entry.carFrom,
        entry.carTo,
        entry.date,
        entry.carDepartureTime,
        entry.carArrivalDate,
        entry.carArrivalTime,
      ),
      extraByCat('car'),
    ]
      .filter(Boolean)
      .join(' + ');
    const carPriceSum = (entry.carPrice ?? 0) + sumExtraPrice('car');

    const pubText = [
      withRouteAndSchedule(
        entry.publicTransportDesc,
        entry.publicTransportFrom,
        entry.publicTransportTo,
        entry.date,
        entry.publicTransportDepartureTime,
        entry.publicTransportArrivalDate,
        entry.publicTransportArrivalTime,
      ),
      extraByCat('publicTransport'),
    ]
      .filter(Boolean)
      .join(' + ');
    const pubPriceSum = (entry.publicTransportPrice ?? 0) + sumExtraPrice('publicTransport');

    const taxiText = [
      withRouteAndSchedule(
        entry.transportDesc,
        entry.transportFrom,
        entry.transportTo,
        entry.date,
        entry.transportDepartureTime,
        entry.transportArrivalDate,
        entry.transportArrivalTime,
      ),
      extraByCat('transport'),
    ]
      .filter(Boolean)
      .join(' + ');
    const taxiPriceSum = (entry.transportPrice ?? 0) + sumExtraPrice('transport');

    const withRoute = (desc: string, from?: string, to?: string): string => {
      const route = formatRoutePair(from, to);
      if (!route) return desc;
      return desc.trim() ? `${desc.trim()} [${route}]` : `[${route}]`;
    };

    const hotelRangeText =
      entry.hotelCheckIn && entry.hotelCheckOut
        ? `${entry.hotelCheckIn} → ${entry.hotelCheckOut}`
        : entry.hotelCheckIn ?? '';

    const linksText = [
      entry.flightLink,
      entry.carLink,
      entry.publicTransportLink,
      entry.transportLink,
      entry.hotelLink,
      entry.foodLink,
      entry.activitiesLink,
      entry.excursionsLink,
      entry.otherLink,
      ...(entry.extraTransports ?? []).map((leg) => leg.link),
    ]
      .filter((l): l is string => Boolean(l && l.trim()))
      .join(' | ');

    return [
      entry.date,
      tripNames,
      entry.from,
      entry.to,
      extraRoutesText,
      entry.quickNote,
      flightText,
      flightPriceSum > 0 || entry.flightPrice !== null ? flightPriceSum.toFixed(2) : '',
      carText,
      carPriceSum > 0 || entry.carPrice !== null ? carPriceSum.toFixed(2) : '',
      pubText,
      pubPriceSum > 0 || entry.publicTransportPrice !== null ? pubPriceSum.toFixed(2) : '',
      taxiText,
      taxiPriceSum > 0 || entry.transportPrice !== null ? taxiPriceSum.toFixed(2) : '',
      withRoute(entry.hotelDesc, entry.hotelFrom, entry.hotelTo),
      hotelRangeText,
      entry.hotelPrice !== null ? entry.hotelPrice.toFixed(2) : '',
      withRoute(entry.foodDesc, entry.foodFrom, entry.foodTo),
      entry.foodPrice !== null ? entry.foodPrice.toFixed(2) : '',
      withRoute(entry.activitiesDesc, entry.activitiesFrom, entry.activitiesTo),
      entry.activitiesPrice !== null ? entry.activitiesPrice.toFixed(2) : '',
      withRoute(entry.excursionsDesc, entry.excursionsFrom, entry.excursionsTo),
      entry.excursionsPrice !== null ? entry.excursionsPrice.toFixed(2) : '',
      withRoute(entry.otherDesc, entry.otherFrom, entry.otherTo),
      entry.otherPrice !== null ? entry.otherPrice.toFixed(2) : '',
      linksText,
      people,
      travelersText,
      dayTotal.toFixed(2),
      eurToBrl(dayTotal, state.brlPerEur ?? DEFAULT_BRL_PER_EUR).toFixed(2),
      entry.notes,
    ]
      .map(escapeCsv)
      .join(',');
  });

  // Add BOM for clean Excel UTF-8 accent rendering in Spanish
  return '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
}

function getLastDestinationOfEntry(entry: DayEntry): string {
  if (entry.extraRoutes && entry.extraRoutes.length > 0) {
    for (let i = entry.extraRoutes.length - 1; i >= 0; i--) {
      const candidate = entry.extraRoutes[i].to.trim();
      if (candidate) return candidate;
    }
  }
  if (entry.to.trim()) return entry.to.trim();
  if (entry.extraTransports && entry.extraTransports.length > 0) {
    for (let i = entry.extraTransports.length - 1; i >= 0; i--) {
      const candidate = entry.extraTransports[i].to?.trim();
      if (candidate) return candidate;
    }
  }
  const catDestinations = [
    entry.otherTo,
    entry.excursionsTo,
    entry.activitiesTo,
    entry.foodTo,
    entry.hotelTo,
    entry.transportTo,
    entry.publicTransportTo,
    entry.carTo,
    entry.flightTo,
  ];
  for (const d of catDestinations) {
    if (d && d.trim()) return d.trim();
  }
  return '';
}

export function getPreviousDestination(
  dateKey: string,
  days: Record<string, DayEntry>,
): {destination: string; fromDate: string} | null {
  const candidates = Object.values(days)
    .filter((entry) => entry.date < dateKey && getLastDestinationOfEntry(entry).length > 0)
    .sort((a, b) => b.date.localeCompare(a.date));

  if (candidates.length === 0) return null;
  return {
    destination: getLastDestinationOfEntry(candidates[0]),
    fromDate: candidates[0].date,
  };
}

export function downloadCsvExport(state: CalendarState): void {
  const csv = buildCsvContent(state);
  const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'gastos-viajes-2026-2027.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface CsvImportResult {
  nextState: CalendarState;
  importedDaysCount: number;
  createdTripsCount: number;
  totalImportedSpent: number;
  skippedRowsCount: number;
}

function normalizeCsvHeader(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\(€\)/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function detectCsvDelimiter(firstLine: string): ',' | ';' | '\t' {
  let inQuotes = false;
  let commas = 0;
  let semicolons = 0;
  let tabs = 0;
  for (let i = 0; i < firstLine.length; i++) {
    const ch = firstLine[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (!inQuotes) {
      if (ch === ',') commas += 1;
      else if (ch === ';') semicolons += 1;
      else if (ch === '\t') tabs += 1;
    }
  }
  if (semicolons > commas && semicolons >= tabs) return ';';
  if (tabs > commas && tabs > semicolons) return '\t';
  return ',';
}

function parseCsvMatrix(rawText: string): string[][] {
  const clean = rawText.replace(/^\uFEFF/, '');
  const firstNewline = clean.search(/\r?\n/);
  const firstLine = firstNewline === -1 ? clean : clean.slice(0, firstNewline);
  const delimiter = detectCsvDelimiter(firstLine);

  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

function parseCsvDateKey(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(trimmed);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${pad2(m)}-${pad2(d)}`;
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const esMatch = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(trimmed);
  if (esMatch) {
    const d = Number(esMatch[1]);
    const m = Number(esMatch[2]);
    const y = Number(esMatch[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${pad2(m)}-${pad2(d)}`;
    }
  }

  return null;
}

function parseCsvPriceValue(raw: string): number | null {
  const cleaned = raw.replace(/[€\s]/g, '').replace(/eur/gi, '').trim();
  if (!cleaned) return null;

  let normalized = cleaned;
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  if (lastComma !== -1 && lastDot !== -1) {
    if (lastComma > lastDot) {
      // 1.234,56 -> 1234.56
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      // 1,234.56 -> 1234.56
      normalized = cleaned.replace(/,/g, '');
    }
  } else if (lastComma !== -1) {
    normalized = cleaned.replace(',', '.');
  }

  const num = Number(normalized);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100) / 100;
}

function splitRoutePairText(raw: string): {from: string; to: string} | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const arrowMatch = /^(.*?)(?:→|->)(.*)$/.exec(trimmed);
  if (arrowMatch) {
    return {
      from: arrowMatch[1].trim(),
      to: arrowMatch[2].trim(),
    };
  }
  return {from: trimmed, to: ''};
}

function extractCsvDescAndMeta(raw: string): {
  desc: string;
  from?: string;
  to?: string;
  departureTime?: string;
  arrivalTime?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) return {desc: ''};

  const bracketMatch = /^(.*?)\s*\[([^\]]+)\]\s*$/.exec(trimmed);
  if (!bracketMatch) {
    return {desc: trimmed};
  }

  const desc = bracketMatch[1].trim();
  const metaParts = bracketMatch[2]
    .split('|')
    .map((p) => p.trim())
    .filter(Boolean);

  let from: string | undefined;
  let to: string | undefined;
  let departureTime: string | undefined;
  let arrivalTime: string | undefined;

  for (const part of metaParts) {
    const timeRange = /(\d{2}:\d{2})\s*(?:→|->|–|-)\s*(\d{2}:\d{2})/.exec(part);
    if (timeRange) {
      departureTime = timeRange[1];
      arrivalTime = timeRange[2];
      continue;
    }
    const singleDep = /salida\s+(\d{2}:\d{2})/i.exec(part);
    if (singleDep) {
      departureTime = singleDep[1];
      continue;
    }
    if (!from && !to) {
      const route = splitRoutePairText(part);
      if (route && (route.from || route.to)) {
        from = route.from || undefined;
        to = route.to || undefined;
      }
    }
  }

  return {desc, from, to, departureTime, arrivalTime};
}

export function importCsvIntoState(
  csvText: string,
  currentState: CalendarState,
): CsvImportResult {
  const matrix = parseCsvMatrix(csvText);
  if (matrix.length < 2) {
    throw new Error('El archivo CSV está vacío o no tiene filas de datos.');
  }

  const headerRow = matrix[0].map(normalizeCsvHeader);
  const colIndex = (...aliases: string[]): number => {
    for (const alias of aliases) {
      const idx = headerRow.findIndex((h) => h === alias || h.startsWith(alias + ' '));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const idxDate = colIndex('fecha', 'date', 'dia');
  if (idxDate === -1) {
    throw new Error('El archivo CSV debe incluir una columna "Fecha".');
  }

  const idxTrip = colIndex('viaje', 'trip');
  const idxFrom = colIndex('desde', 'origen', 'from');
  const idxTo = colIndex('hasta', 'destino', 'to');
  const idxExtraRoutes = colIndex('otros sitios');
  const idxQuickNote = colIndex('nota rapida', 'titulo', 'resumen');
  const idxFlight = colIndex('vuelo', 'flight');
  const idxFlightPrice = colIndex('precio vuelo', 'importe vuelo', 'coste vuelo');
  const idxCar = colIndex('coches alquiler gasolina', 'coche', 'coches', 'alquiler');
  const idxCarPrice = colIndex('precio coche', 'importe coche');
  const idxPub = colIndex('transporte publico', 'tren autobus');
  const idxPubPrice = colIndex('precio transporte publico', 'importe transporte publico');
  const idxTaxi = colIndex('taxi uber vtc', 'taxi', 'uber');
  const idxTaxiPrice = colIndex('precio taxi uber', 'precio taxi', 'importe taxi');
  const idxHotel = colIndex('hotel alojamiento', 'hotel', 'alojamiento');
  const idxHotelRange = colIndex('check in check out hotel', 'check in check out', 'fechas hotel');
  const idxHotelPrice = colIndex('precio hotel', 'importe hotel');
  const idxFood = colIndex('comida', 'restaurantes');
  const idxFoodPrice = colIndex('precio comida', 'importe comida');
  const idxActivities = colIndex('actividades');
  const idxActivitiesPrice = colIndex('precio actividades', 'importe actividades');
  const idxExcursions = colIndex('excursiones y diversion', 'excursiones', 'diversion');
  const idxExcursionsPrice = colIndex('precio excursiones diversion', 'precio excursiones');
  const idxOther = colIndex('otros gastos', 'otros');
  const idxOtherPrice = colIndex('precio otros', 'importe otros');
  const idxLinks = colIndex('enlaces de reserva', 'enlaces', 'links');
  const idxPeople = colIndex('personas', 'viajeros');
  const idxTravelers = colIndex('viajantes', 'acompanantes');
  const idxDayTotal = colIndex('total dia', 'total');
  const idxNotes = colIndex('notas libres', 'notas');

  const getCell = (row: string[], idx: number): string =>
    idx >= 0 && idx < row.length ? row[idx].trim() : '';

  const nextDays: Record<string, DayEntry> = {...currentState.days};
  const tripRangeTracker = new Map<string, {start: string; end: string; peopleCount?: number; travelers?: string[]}>();

  let importedDaysCount = 0;
  let totalImportedSpent = 0;
  let skippedRowsCount = 0;
  const nowIso = new Date().toISOString();

  for (let r = 1; r < matrix.length; r++) {
    const row = matrix[r];
    const dateKey = parseCsvDateKey(getCell(row, idxDate));
    if (!dateKey) {
      skippedRowsCount += 1;
      continue;
    }

    const base = nextDays[dateKey] ?? createEmptyDayEntry(dateKey);

    const flightMeta = extractCsvDescAndMeta(getCell(row, idxFlight));
    const carMeta = extractCsvDescAndMeta(getCell(row, idxCar));
    const pubMeta = extractCsvDescAndMeta(getCell(row, idxPub));
    const taxiMeta = extractCsvDescAndMeta(getCell(row, idxTaxi));
    const hotelMeta = extractCsvDescAndMeta(getCell(row, idxHotel));
    const foodMeta = extractCsvDescAndMeta(getCell(row, idxFood));
    const actMeta = extractCsvDescAndMeta(getCell(row, idxActivities));
    const excMeta = extractCsvDescAndMeta(getCell(row, idxExcursions));
    const otherMeta = extractCsvDescAndMeta(getCell(row, idxOther));

    const flightPrice = idxFlightPrice >= 0 ? parseCsvPriceValue(getCell(row, idxFlightPrice)) : null;
    const carPrice = idxCarPrice >= 0 ? parseCsvPriceValue(getCell(row, idxCarPrice)) : null;
    const pubPrice = idxPubPrice >= 0 ? parseCsvPriceValue(getCell(row, idxPubPrice)) : null;
    const taxiPrice = idxTaxiPrice >= 0 ? parseCsvPriceValue(getCell(row, idxTaxiPrice)) : null;
    const hotelPrice = idxHotelPrice >= 0 ? parseCsvPriceValue(getCell(row, idxHotelPrice)) : null;
    const foodPrice = idxFoodPrice >= 0 ? parseCsvPriceValue(getCell(row, idxFoodPrice)) : null;
    const activitiesPrice =
      idxActivitiesPrice >= 0 ? parseCsvPriceValue(getCell(row, idxActivitiesPrice)) : null;
    const excursionsPrice =
      idxExcursionsPrice >= 0 ? parseCsvPriceValue(getCell(row, idxExcursionsPrice)) : null;
    let otherPrice = idxOtherPrice >= 0 ? parseCsvPriceValue(getCell(row, idxOtherPrice)) : null;
    let otherDesc = otherMeta.desc;

    // Fallback: if CSV only provides a single Total column without category price columns
    const categorySum =
      (flightPrice ?? 0) +
      (carPrice ?? 0) +
      (pubPrice ?? 0) +
      (taxiPrice ?? 0) +
      (hotelPrice ?? 0) +
      (foodPrice ?? 0) +
      (activitiesPrice ?? 0) +
      (excursionsPrice ?? 0) +
      (otherPrice ?? 0);
    const totalColVal = idxDayTotal >= 0 ? parseCsvPriceValue(getCell(row, idxDayTotal)) : null;
    if (categorySum === 0 && totalColVal !== null && totalColVal > 0) {
      otherPrice = totalColVal;
      if (!otherDesc) {
        otherDesc = getCell(row, idxQuickNote) || 'Gasto importado';
      }
    }

    const extraRoutesRaw = getCell(row, idxExtraRoutes);
    const extraRoutes = extraRoutesRaw
      ? extraRoutesRaw
          .split('|')
          .map((part) => splitRoutePairText(part))
          .filter((rItem): rItem is {from: string; to: string} =>
            Boolean(rItem && (rItem.from || rItem.to)),
          )
      : undefined;

    let hotelCheckIn: string | undefined;
    let hotelCheckOut: string | undefined;
    const hotelRangeRaw = getCell(row, idxHotelRange);
    if (hotelRangeRaw) {
      const parts = hotelRangeRaw.split(/→|->/).map((p) => parseCsvDateKey(p));
      if (parts[0]) hotelCheckIn = parts[0];
      if (parts[1]) hotelCheckOut = parts[1];
    }

    const hotelGroupId =
      hotelCheckIn && hotelCheckOut
        ? `csv_hotel_${hotelCheckIn}_${hotelCheckOut}_${(hotelMeta.desc || 'hotel').toLowerCase().replace(/[^a-z0-9]+/g, '_')}`
        : base.hotelGroupId;

    const peopleRaw = parseInt(getCell(row, idxPeople), 10);
    const peopleCount =
      Number.isFinite(peopleRaw) && peopleRaw >= 1 ? Math.min(99, peopleRaw) : base.peopleCount;
    const travelersRaw = getCell(row, idxTravelers);
    const travelers = travelersRaw ? parseTravelerNamesInput(travelersRaw) : base.travelers;

    const rawLinks = getCell(row, idxLinks)
      .split('|')
      .map((s) => normalizeSafeExternalUrl(s))
      .filter((u): u is string => Boolean(u));

    let hotelLink = base.hotelLink;
    let flightLink = base.flightLink;
    const remainingLinks: string[] = [];
    for (const u of rawLinks) {
      if (!hotelLink && (hotelMeta.desc || hotelPrice !== null)) {
        hotelLink = u;
      } else if (!flightLink && (flightMeta.desc || flightPrice !== null)) {
        flightLink = u;
      } else {
        remainingLinks.push(u);
      }
    }

    const rawNotes = idxNotes >= 0 ? getCell(row, idxNotes) : base.notes;
    const notesWithExtraLinks =
      remainingLinks.length > 0
        ? [rawNotes, ...remainingLinks.filter((u) => !rawNotes.includes(u))].filter(Boolean).join('\n')
        : rawNotes;

    const updatedEntry: DayEntry = {
      ...base,
      date: dateKey,
      from: idxFrom >= 0 ? getCell(row, idxFrom) : base.from,
      to: idxTo >= 0 ? getCell(row, idxTo) : base.to,
      extraRoutes: extraRoutes && extraRoutes.length > 0 ? extraRoutes : base.extraRoutes,
      quickNote: idxQuickNote >= 0 ? getCell(row, idxQuickNote) : base.quickNote,
      peopleCount,
      travelers: travelers && travelers.length > 0 ? travelers : undefined,
      flightDesc: idxFlight >= 0 ? flightMeta.desc : base.flightDesc,
      flightPrice: idxFlightPrice >= 0 ? flightPrice : base.flightPrice,
      flightFrom: flightMeta.from ?? base.flightFrom,
      flightTo: flightMeta.to ?? base.flightTo,
      flightLink,
      flightDepartureTime: flightMeta.departureTime ?? base.flightDepartureTime,
      flightArrivalTime: flightMeta.arrivalTime ?? base.flightArrivalTime,
      carDesc: idxCar >= 0 ? carMeta.desc : base.carDesc,
      carPrice: idxCarPrice >= 0 ? carPrice : base.carPrice,
      carFrom: carMeta.from ?? base.carFrom,
      carTo: carMeta.to ?? base.carTo,
      carDepartureTime: carMeta.departureTime ?? base.carDepartureTime,
      carArrivalTime: carMeta.arrivalTime ?? base.carArrivalTime,
      publicTransportDesc: idxPub >= 0 ? pubMeta.desc : base.publicTransportDesc,
      publicTransportPrice: idxPubPrice >= 0 ? pubPrice : base.publicTransportPrice,
      publicTransportFrom: pubMeta.from ?? base.publicTransportFrom,
      publicTransportTo: pubMeta.to ?? base.publicTransportTo,
      publicTransportDepartureTime: pubMeta.departureTime ?? base.publicTransportDepartureTime,
      publicTransportArrivalTime: pubMeta.arrivalTime ?? base.publicTransportArrivalTime,
      transportDesc: idxTaxi >= 0 ? taxiMeta.desc : base.transportDesc,
      transportPrice: idxTaxiPrice >= 0 ? taxiPrice : base.transportPrice,
      transportFrom: taxiMeta.from ?? base.transportFrom,
      transportTo: taxiMeta.to ?? base.transportTo,
      transportDepartureTime: taxiMeta.departureTime ?? base.transportDepartureTime,
      transportArrivalTime: taxiMeta.arrivalTime ?? base.transportArrivalTime,
      hotelDesc: idxHotel >= 0 ? hotelMeta.desc : base.hotelDesc,
      hotelPrice: idxHotelPrice >= 0 ? hotelPrice : base.hotelPrice,
      hotelFrom: hotelMeta.from ?? base.hotelFrom,
      hotelTo: hotelMeta.to ?? base.hotelTo,
      hotelLink,
      hotelCheckIn: hotelCheckIn ?? base.hotelCheckIn,
      hotelCheckOut: hotelCheckOut ?? base.hotelCheckOut,
      hotelGroupId,
      foodDesc: idxFood >= 0 ? foodMeta.desc : base.foodDesc,
      foodPrice: idxFoodPrice >= 0 ? foodPrice : base.foodPrice,
      foodFrom: foodMeta.from ?? base.foodFrom,
      foodTo: foodMeta.to ?? base.foodTo,
      activitiesDesc: idxActivities >= 0 ? actMeta.desc : base.activitiesDesc,
      activitiesPrice: idxActivitiesPrice >= 0 ? activitiesPrice : base.activitiesPrice,
      activitiesFrom: actMeta.from ?? base.activitiesFrom,
      activitiesTo: actMeta.to ?? base.activitiesTo,
      excursionsDesc: idxExcursions >= 0 ? excMeta.desc : base.excursionsDesc,
      excursionsPrice: idxExcursionsPrice >= 0 ? excursionsPrice : base.excursionsPrice,
      excursionsFrom: excMeta.from ?? base.excursionsFrom,
      excursionsTo: excMeta.to ?? base.excursionsTo,
      otherDesc: idxOther >= 0 || idxDayTotal >= 0 ? otherDesc : base.otherDesc,
      otherPrice: idxOtherPrice >= 0 || idxDayTotal >= 0 ? otherPrice : base.otherPrice,
      otherFrom: otherMeta.from ?? base.otherFrom,
      otherTo: otherMeta.to ?? base.otherTo,
      notes: notesWithExtraLinks,
      updatedAt: nowIso,
    };

    if (hasDayContent(updatedEntry)) {
      nextDays[dateKey] = updatedEntry;
      importedDaysCount += 1;
      totalImportedSpent += getDayTotal(updatedEntry);
    }

    const tripCell = getCell(row, idxTrip);
    if (tripCell) {
      const tripNames = tripCell
        .split('/')
        .map((n) => n.trim())
        .filter(Boolean);
      for (const tripName of tripNames) {
        const existingRange = tripRangeTracker.get(tripName);
        if (existingRange) {
          if (dateKey < existingRange.start) existingRange.start = dateKey;
          if (dateKey > existingRange.end) existingRange.end = dateKey;
          if (peopleCount && (!existingRange.peopleCount || peopleCount > existingRange.peopleCount)) {
            existingRange.peopleCount = peopleCount;
          }
          if (travelers && travelers.length > 0) {
            existingRange.travelers = mergeTravelerNames(existingRange.travelers, travelers);
          }
        } else {
          tripRangeTracker.set(tripName, {
            start: dateKey,
            end: dateKey,
            peopleCount,
            travelers,
          });
        }
      }
    }
  }

  if (importedDaysCount === 0) {
    throw new Error('No se encontraron filas válidas con fecha en el archivo CSV.');
  }

  const nextTrips = [...currentState.trips];
  const tripColors: TripColor[] = ['blue', 'emerald', 'amber', 'violet', 'slate'];
  let createdTripsCount = 0;

  tripRangeTracker.forEach((range, name) => {
    const alreadyExists = nextTrips.some(
      (t) => t.name.trim().toLowerCase() === name.toLowerCase(),
    );
    if (!alreadyExists) {
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `trip_csv_${Date.now()}_${createdTripsCount}`;
      nextTrips.push({
        id,
        name,
        startDate: range.start,
        endDate: range.end,
        color: tripColors[(nextTrips.length + createdTripsCount) % tripColors.length],
        peopleCount: range.peopleCount,
        travelers: range.travelers && range.travelers.length > 0 ? range.travelers : undefined,
      });
      createdTripsCount += 1;
    }
  });

  return {
    nextState: {
      ...currentState,
      days: nextDays,
      trips: nextTrips,
    },
    importedDaysCount,
    createdTripsCount,
    totalImportedSpent: Math.round(totalImportedSpent * 100) / 100,
    skippedRowsCount,
  };
}

export function downloadJsonBackup(state: CalendarState): {
  exportedAt: string;
  stats: BackupManifestStats;
} {
  const exportedAt = new Date().toISOString();
  const stats = getBackupManifestStats(state);
  const payload = {
    backupVersion: 2,
    app: 'Calendario de Viajes 2026-2027',
    exportedAt,
    summary: stats,
    state,
  };
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], {type: 'application/json;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `copia-calendario-viajes-${exportedAt.slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  saveLastBackupExportedAt(exportedAt);
  return {exportedAt, stats};
}

export function getNextDateKey(dateKey: string): string {
  const {year, month, day} = parseDateKey(dateKey);
  const dt = new Date(Date.UTC(year, month - 1, day + 1));
  return toDateKey(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function getPrevDateKey(dateKey: string): string {
  const {year, month, day} = parseDateKey(dateKey);
  const dt = new Date(Date.UTC(year, month - 1, day - 1));
  return toDateKey(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function getNightKeysInRange(checkIn: string, checkOut: string): string[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(checkIn)) return [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(checkOut) || checkOut <= checkIn) {
    return isDateKeyInSupportedRange(checkIn) ? [checkIn] : [];
  }

  const result: string[] = [];
  let cursor = checkIn;
  let guard = 0;
  while (cursor < checkOut && guard < 400) {
    if (isDateKeyInSupportedRange(cursor)) {
      result.push(cursor);
    }
    cursor = getNextDateKey(cursor);
    guard += 1;
  }
  return result;
}

export function getHotelGroupTotal(
  days: Record<string, DayEntry>,
  groupId: string | undefined,
  fallbackPrice: number | null,
): number | null {
  if (!groupId) return fallbackPrice;
  let found = false;
  let sum = 0;
  for (const entry of Object.values(days)) {
    if (entry.hotelGroupId === groupId && entry.hotelPrice !== null) {
      found = true;
      sum += entry.hotelPrice;
    }
  }
  return found ? Math.round(sum * 100) / 100 : fallbackPrice;
}

export interface HotelStayParams {
  groupId: string;
  anchorDateKey: string;
  desc: string;
  hotelFrom?: string;
  hotelTo?: string;
  hotelLink?: string;
  inputPrice: number | null;
  pricingMode: 'total' | 'per_night';
  checkIn: string;
  checkOut: string;
}

export function applyHotelStayToDays(
  days: Record<string, DayEntry>,
  params: HotelStayParams,
): Record<string, DayEntry> {
  const nextDays: Record<string, DayEntry> = {...days};

  // Clear previous nights belonging to this hotel group (or ungrouped anchor day)
  for (const [k, existing] of Object.entries(nextDays)) {
    if (
      existing.hotelGroupId === params.groupId ||
      (k === params.anchorDateKey && !existing.hotelGroupId)
    ) {
      const cleaned: DayEntry = {
        ...existing,
        hotelDesc: '',
        hotelPrice: null,
        hotelFrom: undefined,
        hotelTo: undefined,
        hotelLink: undefined,
        hotelCheckIn: undefined,
        hotelCheckOut: undefined,
        hotelGroupId: undefined,
        hotelPricingMode: undefined,
        updatedAt: new Date().toISOString(),
      };
      if (hasDayContent(cleaned)) {
        nextDays[k] = cleaned;
      } else {
        delete nextDays[k];
      }
    }
  }

  // If description, places, link, and price are all empty, leave hotel cleared
  if (
    !params.desc.trim() &&
    !(params.hotelFrom ?? '').trim() &&
    !(params.hotelTo ?? '').trim() &&
    !(params.hotelLink ?? '').trim() &&
    params.inputPrice === null
  ) {
    return nextDays;
  }

  const nightKeys = getNightKeysInRange(params.checkIn, params.checkOut);
  if (nightKeys.length === 0) return nextDays;

  const totalNights = nightKeys.length;
  const nowIso = new Date().toISOString();

  // Compute exact per-night prices
  const nightlyPrices: Array<number | null> = nightKeys.map((_, idx) => {
    if (params.inputPrice === null) return null;
    if (params.pricingMode === 'per_night') {
      return Math.round(params.inputPrice * 100) / 100;
    }
    const totalCents = Math.round(params.inputPrice * 100);
    const baseCents = Math.floor(totalCents / totalNights);
    const remainderCents = totalCents - baseCents * totalNights;
    const centsForNight = baseCents + (idx < remainderCents ? 1 : 0);
    return centsForNight / 100;
  });

  nightKeys.forEach((nightKey, idx) => {
    const base = nextDays[nightKey] ?? createEmptyDayEntry(nightKey);
    nextDays[nightKey] = {
      ...base,
      hotelDesc: params.desc,
      hotelPrice: nightlyPrices[idx],
      hotelFrom: params.hotelFrom?.trim() ? params.hotelFrom : undefined,
      hotelTo: params.hotelTo?.trim() ? params.hotelTo : undefined,
      hotelLink: params.hotelLink?.trim() ? params.hotelLink.trim() : undefined,
      hotelCheckIn: params.checkIn,
      hotelCheckOut: params.checkOut,
      hotelGroupId: params.groupId,
      hotelPricingMode: params.pricingMode,
      updatedAt: nowIso,
    };
  });

  return nextDays;
}

export const TRANSPORT_CATEGORY_LABELS: Record<TransportCategoryKey, string> = {
  flight: 'Vuelo',
  car: 'Coche',
  publicTransport: 'Bus / Tren / Transp.',
  transport: 'Taxi / Uber',
};

export interface ScheduledTransportEvent {
  id: string;
  category: TransportCategoryKey;
  categoryLabel: string;
  desc: string;
  from: string;
  to: string;
  link?: string;
  departureDate: string;
  departureTime?: string;
  arrivalDate: string;
  arrivalTime?: string;
  crossesDay: boolean;
  daysDelta: number;
  durationLabel?: string;
  scheduleLabel: string;
  compactScheduleLabel: string;
  price: number | null;
}

export function computeTransportTiming(
  departureDate: string,
  departureTime?: string,
  arrivalDate?: string,
  arrivalTime?: string,
): {
  effectiveArrivalDate: string;
  daysDelta: number;
  crossesDay: boolean;
  durationLabel?: string;
  scheduleLabel: string;
  compactScheduleLabel: string;
} {
  const effectiveArrivalDate =
    arrivalDate && arrivalDate >= departureDate ? arrivalDate : departureDate;
  const daysDelta = Math.max(0, getTripDuration(departureDate, effectiveArrivalDate).nights);
  const crossesDay = daysDelta > 0;

  let durationLabel: string | undefined;
  if (departureTime && arrivalTime) {
    const [dh, dm] = departureTime.split(':').map(Number);
    const [ah, am] = arrivalTime.split(':').map(Number);
    if (Number.isFinite(dh) && Number.isFinite(dm) && Number.isFinite(ah) && Number.isFinite(am)) {
      const totalMinutes = daysDelta * 1440 + (ah * 60 + am) - (dh * 60 + dm);
      if (totalMinutes > 0 && totalMinutes <= 120 * 60) {
        const hrs = Math.floor(totalMinutes / 60);
        const mins = totalMinutes % 60;
        if (hrs > 0 && mins > 0) durationLabel = `${hrs}h ${mins}m`;
        else if (hrs > 0) durationLabel = `${hrs}h`;
        else durationLabel = `${mins}m`;
      }
    }
  }

  const arrDayShort = formatDayMonthSpanish(effectiveArrivalDate);
  const deltaBadge = crossesDay ? `+${daysDelta} ${daysDelta === 1 ? 'día' : 'días'}` : '';
  const compactDelta = crossesDay ? `+${daysDelta}d` : '';

  let scheduleLabel = '';
  let compactScheduleLabel = '';

  if (departureTime && arrivalTime) {
    const arrPart = crossesDay ? `${arrDayShort} ${arrivalTime}` : arrivalTime;
    const extraParts = [deltaBadge, durationLabel].filter(Boolean).join(' · ');
    scheduleLabel = extraParts
      ? `${departureTime} → ${arrPart} (${extraParts})`
      : `${departureTime} → ${arrPart}`;
    compactScheduleLabel = crossesDay
      ? `${departureTime}→${arrivalTime} (${compactDelta})`
      : `${departureTime}→${arrivalTime}`;
  } else if (departureTime) {
    scheduleLabel = crossesDay
      ? `Sale ${departureTime} → llega ${arrDayShort} (${deltaBadge})`
      : `Sale ${departureTime}`;
    compactScheduleLabel = crossesDay ? `${departureTime} (${compactDelta})` : departureTime;
  } else if (arrivalTime) {
    scheduleLabel = crossesDay
      ? `Llega ${arrDayShort} ${arrivalTime} (${deltaBadge})`
      : `Llega ${arrivalTime}`;
    compactScheduleLabel = crossesDay ? `Llega ${arrivalTime} (${compactDelta})` : `Llega ${arrivalTime}`;
  } else if (crossesDay) {
    scheduleLabel = `Llega ${arrDayShort} (${deltaBadge})`;
    compactScheduleLabel = `(${compactDelta})`;
  }

  return {
    effectiveArrivalDate,
    daysDelta,
    crossesDay,
    durationLabel,
    scheduleLabel,
    compactScheduleLabel,
  };
}

export function getEntryTransports(entry?: DayEntry | null): ScheduledTransportEvent[] {
  if (!entry) return [];
  const events: ScheduledTransportEvent[] = [];

  const pushLeg = (
    id: string,
    category: TransportCategoryKey,
    desc: string,
    price: number | null,
    itemFrom?: string,
    itemTo?: string,
    departureTime?: string,
    arrivalDate?: string,
    arrivalTime?: string,
    link?: string,
  ) => {
    const safeLink = normalizeSafeExternalUrl(link);
    const hasOwnContent = Boolean(
      desc.trim() ||
        itemFrom?.trim() ||
        itemTo?.trim() ||
        link?.trim() ||
        departureTime ||
        (arrivalDate && arrivalDate > entry.date) ||
        arrivalTime ||
        (price !== null && price > 0),
    );
    if (!hasOwnContent) return;

    const timing = computeTransportTiming(entry.date, departureTime, arrivalDate, arrivalTime);
    const useDayRouteFallback = category === 'flight' || timing.crossesDay;
    const from = (itemFrom ?? '').trim() || (useDayRouteFallback ? entry.from.trim() : '');
    const to = (itemTo ?? '').trim() || (useDayRouteFallback ? entry.to.trim() : '');

    events.push({
      id,
      category,
      categoryLabel: TRANSPORT_CATEGORY_LABELS[category],
      desc: desc.trim() || TRANSPORT_CATEGORY_LABELS[category],
      from,
      to,
      link: safeLink,
      departureDate: entry.date,
      departureTime,
      arrivalDate: timing.effectiveArrivalDate,
      arrivalTime,
      crossesDay: timing.crossesDay,
      daysDelta: timing.daysDelta,
      durationLabel: timing.durationLabel,
      scheduleLabel: timing.scheduleLabel,
      compactScheduleLabel: timing.compactScheduleLabel,
      price,
    });
  };

  pushLeg(
    `${entry.date}_flight`,
    'flight',
    entry.flightDesc,
    entry.flightPrice,
    entry.flightFrom,
    entry.flightTo,
    entry.flightDepartureTime,
    entry.flightArrivalDate,
    entry.flightArrivalTime,
    entry.flightLink,
  );
  pushLeg(
    `${entry.date}_car`,
    'car',
    entry.carDesc,
    entry.carPrice,
    entry.carFrom,
    entry.carTo,
    entry.carDepartureTime,
    entry.carArrivalDate,
    entry.carArrivalTime,
    entry.carLink,
  );
  pushLeg(
    `${entry.date}_publicTransport`,
    'publicTransport',
    entry.publicTransportDesc,
    entry.publicTransportPrice,
    entry.publicTransportFrom,
    entry.publicTransportTo,
    entry.publicTransportDepartureTime,
    entry.publicTransportArrivalDate,
    entry.publicTransportArrivalTime,
    entry.publicTransportLink,
  );
  pushLeg(
    `${entry.date}_transport`,
    'transport',
    entry.transportDesc,
    entry.transportPrice,
    entry.transportFrom,
    entry.transportTo,
    entry.transportDepartureTime,
    entry.transportArrivalDate,
    entry.transportArrivalTime,
    entry.transportLink,
  );

  if (entry.extraTransports) {
    entry.extraTransports.forEach((leg) => {
      pushLeg(
        leg.id,
        leg.category,
        leg.desc,
        leg.price,
        leg.from,
        leg.to,
        leg.departureTime,
        leg.arrivalDate,
        leg.arrivalTime,
        leg.link,
      );
    });
  }

  return events.sort((a, b) => {
    const ta = a.departureTime ?? a.arrivalTime ?? '99:99';
    const tb = b.departureTime ?? b.arrivalTime ?? '99:99';
    return ta.localeCompare(tb);
  });
}

function getEntryOvernightArrivalDate(entry: DayEntry, destination: string): string | null {
  if (!destination.trim()) return null;
  const transports = getEntryTransports(entry);
  const overnight = transports.filter((t) => t.crossesDay);
  if (overnight.length === 0) return null;
  const normDest = destination.trim().toLowerCase();
  const exactMatch = overnight.find((t) => t.to.trim().toLowerCase() === normDest);
  if (exactMatch) return exactMatch.arrivalDate;
  const flightMatch = overnight.find((t) => t.category === 'flight');
  return flightMatch ? flightMatch.arrivalDate : null;
}

export function getIncomingTransportsMap(
  days: Record<string, DayEntry>,
): Record<string, ScheduledTransportEvent[]> {
  const map: Record<string, ScheduledTransportEvent[]> = {};
  const entries = Object.values(days).sort((a, b) => a.date.localeCompare(b.date));

  for (const entry of entries) {
    const transports = getEntryTransports(entry);
    for (const ev of transports) {
      if (ev.crossesDay && isDateKeyInSupportedRange(ev.arrivalDate)) {
        if (!map[ev.arrivalDate]) {
          map[ev.arrivalDate] = [];
        }
        map[ev.arrivalDate].push(ev);
      }
    }
  }

  for (const list of Object.values(map)) {
    list.sort((a, b) => (a.arrivalTime ?? '99:99').localeCompare(b.arrivalTime ?? '99:99'));
  }

  return map;
}

export function getInTransitTransportsMap(
  days: Record<string, DayEntry>,
): Record<string, ScheduledTransportEvent[]> {
  const map: Record<string, ScheduledTransportEvent[]> = {};
  const entries = Object.values(days).sort((a, b) => a.date.localeCompare(b.date));

  for (const entry of entries) {
    const transports = getEntryTransports(entry);
    for (const ev of transports) {
      if (ev.daysDelta > 1) {
        let cursor = getNextDateKey(ev.departureDate);
        let guard = 0;
        while (cursor < ev.arrivalDate && guard < 15) {
          if (isDateKeyInSupportedRange(cursor)) {
            if (!map[cursor]) map[cursor] = [];
            map[cursor].push(ev);
          }
          cursor = getNextDateKey(cursor);
          guard += 1;
        }
      }
    }
  }

  return map;
}

export interface AutoSummaryItem {
  dateKey: string;
  dateLabel: string;
  description: string;
  routeLabel?: string;
  scheduleLabel?: string;
  link?: string;
  price: number | null;
}

export interface AutoHotelSummaryItem {
  anchorDateKey: string;
  dateRangeLabel: string;
  nights: number;
  description: string;
  routeLabel?: string;
  link?: string;
  totalPrice: number | null;
}

export interface AutoDayDigest {
  dateKey: string;
  dateLabel: string;
  routeLabel: string;
  quickNote: string;
  notes: string;
  itemsSummary: string[];
  transportsSummary: ScheduledTransportEvent[];
  incomingArrivals: ScheduledTransportEvent[];
  dayTotal: number;
  peopleCount: number;
  travelers: string[];
}

export interface AutoSiteEntryItem {
  dateKey: string;
  dateLabel: string;
  category: string;
  description: string;
  routeLabel?: string;
  scheduleLabel?: string;
  link?: string;
  hotelGroupId?: string;
  price: number | null;
}

export interface AutoSiteSummaryGroup {
  siteKey: string;
  siteLabel: string;
  dateRangeLabel: string;
  daysCount: number;
  spanDays: number;
  nights: number;
  firstDateKey: string;
  items: AutoSiteEntryItem[];
  notes: Array<{dateKey: string; dateLabel: string; text: string}>;
  totalSpent: number;
}

export interface AutoDestinationStay {
  place: string;
  startDate: string;
  endDate: string;
  dateRangeLabel: string;
  days: number;
  nights: number;
  annotatedDaysCount: number;
  totalSpent: number;
}

export interface TravelerShareSummary {
  name: string;
  daysCount: number;
  firstDateKey: string;
  firstDateLabel: string;
  isAddedMidTrip: boolean;
  totalShare: number;
}

export interface AutoTripSummaryData {
  title: string;
  dateRangeLabel: string;
  annotatedDaysCount: number;
  peopleCount: number;
  minPeopleCount: number;
  maxPeopleCount: number;
  hasVariablePeopleCount: boolean;
  baseTravelers: string[];
  allTravelers: string[];
  addedTravelers: string[];
  travelerShares: TravelerShareSummary[];
  routeStops: string[];
  hotels: AutoHotelSummaryItem[];
  flights: AutoSummaryItem[];
  cars: AutoSummaryItem[];
  publicTransports: AutoSummaryItem[];
  taxis: AutoSummaryItem[];
  foods: AutoSummaryItem[];
  activities: AutoSummaryItem[];
  excursions: AutoSummaryItem[];
  others: AutoSummaryItem[];
  siteGroups: AutoSiteSummaryGroup[];
  destinationStays: AutoDestinationStay[];
  dayDigests: AutoDayDigest[];
  totalSpent: number;
  perPersonTotal: number;
}

export function buildTripAutoSummary(
  days: Record<string, DayEntry>,
  options?: {
    title?: string;
    startDate?: string;
    endDate?: string;
    peopleCount?: number;
    baseTravelers?: string[];
    trips?: Trip[];
  },
): AutoTripSummaryData {
  const startDate = options?.startDate;
  const endDate = options?.endDate;
  const tripsList = options?.trips ?? [];
  const baseTravelers = mergeTravelerNames(options?.baseTravelers);
  const peopleCount = Math.max(
    1,
    Math.floor(options?.peopleCount ?? 1),
    baseTravelers.length,
  );

  const incomingTransportsMap = getIncomingTransportsMap(days);

  const entries = Object.values(days)
    .filter((entry) => {
      if (!hasDayContent(entry)) return false;
      if (startDate && entry.date < startDate) return false;
      if (endDate && entry.date > endDate) return false;
      return true;
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  const arrivalDatesInScope = Object.keys(incomingTransportsMap).filter((dateKey) => {
    if (startDate && dateKey < startDate) return false;
    if (endDate && dateKey > endDate) return false;
    return true;
  });

  const routeStops: string[] = [];
  const pushStop = (place: string) => {
    const clean = place.trim();
    if (!clean) return;
    const prev = routeStops[routeStops.length - 1];
    if (!prev || prev.toLowerCase() !== clean.toLowerCase()) {
      routeStops.push(clean);
    }
  };

  const hotelsMap = new Map<string, AutoHotelSummaryItem>();
  const hotels: AutoHotelSummaryItem[] = [];
  const flights: AutoSummaryItem[] = [];
  const cars: AutoSummaryItem[] = [];
  const publicTransports: AutoSummaryItem[] = [];
  const taxis: AutoSummaryItem[] = [];
  const foods: AutoSummaryItem[] = [];
  const activities: AutoSummaryItem[] = [];
  const excursions: AutoSummaryItem[] = [];
  const others: AutoSummaryItem[] = [];
  const dayDigests: AutoDayDigest[] = [];

  const siteGroupMap = new Map<
    string,
    {
      siteKey: string;
      placeNorm: string;
      siteLabel: string;
      datesSet: Set<string>;
      firstDateKey: string;
      lastDateKey: string;
      departureDate?: string;
      items: AutoSiteEntryItem[];
      notes: Array<{dateKey: string; dateLabel: string; text: string}>;
      totalSpent: number;
    }
  >();
  const latestGroupKeyByPlaceNorm = new Map<string, string>();
  let stayGroupSeq = 0;
  let currentActiveStayPlace = '';
  let currentActiveStayGroupKey = '';

  const createOrReuseStayGroup = (
    label: string,
    dateKey: string,
    options?: {isNewStayStop?: boolean; departureDate?: string},
  ) => {
    const cleanLabel = label.trim() || 'Sin sitio asignado';
    const placeNorm =
      cleanLabel === 'Sin sitio asignado' ? '__unassigned__' : normalizePlaceKey(cleanLabel);

    let key = latestGroupKeyByPlaceNorm.get(placeNorm);
    if (options?.isNewStayStop) {
      if (
        !key ||
        placeNorm !== normalizePlaceKey(currentActiveStayPlace)
      ) {
        stayGroupSeq += 1;
        key = `${placeNorm}::${stayGroupSeq}`;
        latestGroupKeyByPlaceNorm.set(placeNorm, key);
      }
      currentActiveStayPlace = cleanLabel;
      currentActiveStayGroupKey = key;
    } else if (!key) {
      stayGroupSeq += 1;
      key = `${placeNorm}::${stayGroupSeq}`;
      latestGroupKeyByPlaceNorm.set(placeNorm, key);
    }

    let group = siteGroupMap.get(key);
    if (!group) {
      group = {
        siteKey: key,
        placeNorm,
        siteLabel: cleanLabel,
        datesSet: new Set<string>(),
        firstDateKey: dateKey,
        lastDateKey: dateKey,
        items: [],
        notes: [],
        totalSpent: 0,
      };
      siteGroupMap.set(key, group);
    }
    group.datesSet.add(dateKey);
    if (dateKey < group.firstDateKey) group.firstDateKey = dateKey;
    if (dateKey > group.lastDateKey) group.lastDateKey = dateKey;
    if (options?.departureDate && (!group.departureDate || options.departureDate > group.departureDate)) {
      group.departureDate = options.departureDate;
    }
    return group;
  };

  let totalSpent = 0;
  let sumPerPersonDays = 0;
  let minPeopleCount = peopleCount;
  let maxPeopleCount = peopleCount;
  let sawAnyDayPeopleDiff = false;

  const baseNormSet = new Set(baseTravelers.map((n) => n.toLowerCase()));
  const travelerTracker = new Map<
    string,
    {
      name: string;
      daysCount: number;
      firstDateKey: string;
      firstDateLabel: string;
      totalShare: number;
    }
  >();

  for (const name of baseTravelers) {
    const key = name.toLowerCase();
    travelerTracker.set(key, {
      name,
      daysCount: 0,
      firstDateKey: startDate ?? '',
      firstDateLabel: startDate ? formatShortDateSpanish(startDate) : '',
      totalShare: 0,
    });
  }

  for (const entry of entries) {
    const dateLabel = formatShortDateSpanish(entry.date);
    const dayTotal = getDayTotal(entry);
    totalSpent += dayTotal;

    const matchingTrips = tripsList.length > 0 ? findTripsForDate(entry.date, tripsList) : [];
    const effectiveDayTravelers =
      entry.travelers !== undefined
        ? mergeTravelerNames(entry.travelers)
        : baseTravelers.length > 0
          ? baseTravelers
          : mergeTravelerNames(...matchingTrips.map((t) => t.travelers));
    const effectiveDayPeople = getEffectivePeopleCount(
      entry,
      matchingTrips.length > 0
        ? matchingTrips
        : baseTravelers.length > 0 || options?.peopleCount !== undefined
          ? [
              {
                id: '__scope__',
                name: '',
                startDate: entry.date,
                endDate: entry.date,
                color: 'blue',
                peopleCount,
                travelers: baseTravelers,
              },
            ]
          : undefined,
      peopleCount,
    );

    if (effectiveDayPeople < minPeopleCount) minPeopleCount = effectiveDayPeople;
    if (effectiveDayPeople > maxPeopleCount) maxPeopleCount = effectiveDayPeople;
    if (effectiveDayPeople !== peopleCount) sawAnyDayPeopleDiff = true;
    sumPerPersonDays += dayTotal / effectiveDayPeople;

    const perPersonOnDay = dayTotal / effectiveDayPeople;
    for (const travelerName of effectiveDayTravelers) {
      const norm = travelerName.toLowerCase();
      const existing = travelerTracker.get(norm);
      if (!existing) {
        travelerTracker.set(norm, {
          name: travelerName,
          daysCount: 1,
          firstDateKey: entry.date,
          firstDateLabel: dateLabel,
          totalShare: perPersonOnDay,
        });
      } else {
        existing.daysCount += 1;
        existing.totalShare += perPersonOnDay;
        if (!existing.firstDateKey || entry.date < existing.firstDateKey) {
          existing.firstDateKey = entry.date;
          existing.firstDateLabel = dateLabel;
        }
      }
    }

    pushStop(entry.from);
    pushStop(entry.to);
    if (entry.extraRoutes) {
      for (const stop of entry.extraRoutes) {
        pushStop(stop.from);
        pushStop(stop.to);
      }
    }

    const explicitDayDestinations: string[] = [];
    if (entry.to.trim()) explicitDayDestinations.push(entry.to.trim());
    if (entry.extraRoutes) {
      for (const r of entry.extraRoutes) {
        if (r.to.trim()) explicitDayDestinations.push(r.to.trim());
      }
    }
    const fallbackCatDest =
      explicitDayDestinations.length === 0 ? getLastDestinationOfEntry(entry) : '';
    const resolvedDayDestinations =
      explicitDayDestinations.length > 0
        ? explicitDayDestinations
        : fallbackCatDest
          ? [fallbackCatDest]
          : [];

    if (resolvedDayDestinations.length > 0) {
      for (const dest of resolvedDayDestinations) {
        if (
          currentActiveStayGroupKey &&
          normalizePlaceKey(currentActiveStayPlace) !== normalizePlaceKey(dest)
        ) {
          const prevGroup = siteGroupMap.get(currentActiveStayGroupKey);
          if (prevGroup && entry.date > prevGroup.lastDateKey && !prevGroup.departureDate) {
            prevGroup.departureDate = entry.date;
          }
        }
        createOrReuseStayGroup(dest, entry.date, {isNewStayStop: true});
      }
    }

    const dayPrimarySiteLabel =
      resolvedDayDestinations[resolvedDayDestinations.length - 1] ||
      currentActiveStayPlace ||
      entry.from.trim() ||
      'Sin sitio asignado';

    if (
      resolvedDayDestinations.length > 0 ||
      currentActiveStayPlace ||
      entry.from.trim() ||
      entry.quickNote.trim() ||
      entry.notes.trim()
    ) {
      const group = createOrReuseStayGroup(dayPrimarySiteLabel, entry.date);
      const noteText = [entry.quickNote.trim(), entry.notes.trim()].filter(Boolean).join(' — ');
      if (noteText) {
        group.notes.push({
          dateKey: entry.date,
          dateLabel,
          text: noteText,
        });
      }
    }

    const addSiteItem = (
      category: string,
      description: string,
      price: number | null,
      itemFrom?: string,
      itemTo?: string,
      scheduleLabel?: string,
      link?: string,
      hotelGroupId?: string,
    ) => {
      const itemRoute = formatRoutePair(itemFrom, itemTo);
      const targetSite = resolveExpenseSiteLabel(itemFrom, itemTo, dayPrimarySiteLabel);
      const group = createOrReuseStayGroup(targetSite, entry.date);
      const safeLink = normalizeSafeExternalUrl(link);
      group.items.push({
        dateKey: entry.date,
        dateLabel,
        category,
        description,
        routeLabel: itemRoute || undefined,
        scheduleLabel: scheduleLabel || undefined,
        link: safeLink,
        hotelGroupId: hotelGroupId || undefined,
        price,
      });
      if (price !== null && price > 0) {
        group.totalSpent = Math.round((group.totalSpent + price) * 100) / 100;
      }
    };

    const hotelRouteLabel = formatRoutePair(entry.hotelFrom, entry.hotelTo);
    const hotelSafeLink = normalizeSafeExternalUrl(entry.hotelLink);
    if (
      entry.hotelDesc.trim() ||
      hotelRouteLabel ||
      hotelSafeLink ||
      (entry.hotelPrice !== null && entry.hotelPrice > 0)
    ) {
      addSiteItem(
        'Hotel',
        entry.hotelDesc.trim() || 'Alojamiento',
        entry.hotelPrice,
        entry.hotelFrom,
        entry.hotelTo,
        undefined,
        hotelSafeLink,
        entry.hotelGroupId,
      );

      if (entry.hotelGroupId) {
        const existing = hotelsMap.get(entry.hotelGroupId);
        if (existing) {
          existing.nights += 1;
          if (!existing.routeLabel && hotelRouteLabel) {
            existing.routeLabel = hotelRouteLabel;
          }
          if (!existing.link && hotelSafeLink) {
            existing.link = hotelSafeLink;
          }
          if (entry.hotelPrice !== null) {
            existing.totalPrice =
              Math.round(((existing.totalPrice ?? 0) + entry.hotelPrice) * 100) / 100;
          }
          if (entry.hotelCheckIn && entry.hotelCheckOut) {
            const lastNight = getPrevDateKey(entry.hotelCheckOut);
            existing.dateRangeLabel =
              existing.nights > 1
                ? `${formatShortDateSpanish(entry.hotelCheckIn)} – ${formatShortDateSpanish(lastNight)}`
                : formatShortDateSpanish(entry.hotelCheckIn);
          }
        } else {
          const item: AutoHotelSummaryItem = {
            anchorDateKey: entry.date,
            dateRangeLabel: dateLabel,
            nights: 1,
            description: entry.hotelDesc.trim() || 'Alojamiento',
            routeLabel: hotelRouteLabel || undefined,
            link: hotelSafeLink,
            totalPrice: entry.hotelPrice,
          };
          hotelsMap.set(entry.hotelGroupId, item);
          hotels.push(item);
        }
      } else {
        hotels.push({
          anchorDateKey: entry.date,
          dateRangeLabel: dateLabel,
          nights: 1,
          description: entry.hotelDesc.trim() || 'Alojamiento',
          routeLabel: hotelRouteLabel || undefined,
          link: hotelSafeLink,
          totalPrice: entry.hotelPrice,
        });
      }
    }

    const pushCat = (
      target: AutoSummaryItem[],
      categoryLabel: string,
      desc: string,
      price: number | null,
      fallbackLabel: string,
      itemFrom?: string,
      itemTo?: string,
      depTime?: string,
      arrDate?: string,
      arrTime?: string,
      link?: string,
    ) => {
      const routeLabel = formatRoutePair(itemFrom, itemTo);
      const timing = computeTransportTiming(entry.date, depTime, arrDate, arrTime);
      const safeLink = normalizeSafeExternalUrl(link);
      if (
        desc.trim() ||
        routeLabel ||
        timing.scheduleLabel ||
        safeLink ||
        (price !== null && price > 0)
      ) {
        const finalDesc = desc.trim() || fallbackLabel;
        target.push({
          dateKey: entry.date,
          dateLabel,
          description: finalDesc,
          routeLabel: routeLabel || undefined,
          scheduleLabel: timing.scheduleLabel || undefined,
          link: safeLink,
          price,
        });
        addSiteItem(
          categoryLabel,
          finalDesc,
          price,
          itemFrom,
          itemTo,
          timing.scheduleLabel || undefined,
          safeLink,
        );
      }
    };

    pushCat(
      flights,
      'Vuelo',
      entry.flightDesc,
      entry.flightPrice,
      'Vuelo',
      entry.flightFrom,
      entry.flightTo,
      entry.flightDepartureTime,
      entry.flightArrivalDate,
      entry.flightArrivalTime,
      entry.flightLink,
    );
    pushCat(
      cars,
      'Coche',
      entry.carDesc,
      entry.carPrice,
      'Coche / gasolina',
      entry.carFrom,
      entry.carTo,
      entry.carDepartureTime,
      entry.carArrivalDate,
      entry.carArrivalTime,
      entry.carLink,
    );
    pushCat(
      publicTransports,
      'Transp. público',
      entry.publicTransportDesc,
      entry.publicTransportPrice,
      'Transporte público',
      entry.publicTransportFrom,
      entry.publicTransportTo,
      entry.publicTransportDepartureTime,
      entry.publicTransportArrivalDate,
      entry.publicTransportArrivalTime,
      entry.publicTransportLink,
    );
    pushCat(
      taxis,
      'Taxi/Uber',
      entry.transportDesc,
      entry.transportPrice,
      'Taxi / Uber',
      entry.transportFrom,
      entry.transportTo,
      entry.transportDepartureTime,
      entry.transportArrivalDate,
      entry.transportArrivalTime,
      entry.transportLink,
    );

    if (entry.extraTransports) {
      for (const leg of entry.extraTransports) {
        const target =
          leg.category === 'flight'
            ? flights
            : leg.category === 'car'
              ? cars
              : leg.category === 'publicTransport'
                ? publicTransports
                : taxis;
        const catLabel = TRANSPORT_CATEGORY_LABELS[leg.category];
        pushCat(
          target,
          catLabel,
          leg.desc,
          leg.price,
          catLabel,
          leg.from,
          leg.to,
          leg.departureTime,
          leg.arrivalDate,
          leg.arrivalTime,
          leg.link,
        );
      }
    }

    pushCat(
      foods,
      'Comida',
      entry.foodDesc,
      entry.foodPrice,
      'Comida',
      entry.foodFrom,
      entry.foodTo,
      undefined,
      undefined,
      undefined,
      entry.foodLink,
    );
    pushCat(
      activities,
      'Actividades',
      entry.activitiesDesc,
      entry.activitiesPrice,
      'Actividad',
      entry.activitiesFrom,
      entry.activitiesTo,
      undefined,
      undefined,
      undefined,
      entry.activitiesLink,
    );
    pushCat(
      excursions,
      'Excursiones y diversión',
      entry.excursionsDesc,
      entry.excursionsPrice,
      'Excursión / diversión',
      entry.excursionsFrom,
      entry.excursionsTo,
      undefined,
      undefined,
      undefined,
      entry.excursionsLink,
    );
    pushCat(
      others,
      'Otros',
      entry.otherDesc,
      entry.otherPrice,
      'Otro gasto',
      entry.otherFrom,
      entry.otherTo,
      undefined,
      undefined,
      undefined,
      entry.otherLink,
    );

    const routeLabel = getDayRouteDisplay(entry);

    const itemsSummary: string[] = [];
    const appendSummary = (
      label: string,
      desc: string,
      price: number | null,
      from?: string,
      to?: string,
      depTime?: string,
      arrDate?: string,
      arrTime?: string,
    ) => {
      const itemRoute = formatRoutePair(from, to);
      const timing = computeTransportTiming(entry.date, depTime, arrDate, arrTime);
      if (!desc.trim() && !itemRoute && !timing.scheduleLabel && (price === null || price === 0)) {
        return;
      }
      const baseText = desc.trim() ? `${label}: ${desc.trim()}` : label;
      const meta = [itemRoute, timing.scheduleLabel].filter(Boolean).join(' · ');
      const withMeta = meta ? `${baseText} [${meta}]` : baseText;
      itemsSummary.push(
        price !== null && price > 0 ? `${withMeta} (${formatEuros(price)})` : withMeta,
      );
    };

    appendSummary(
      'Vuelo',
      entry.flightDesc,
      entry.flightPrice,
      entry.flightFrom,
      entry.flightTo,
      entry.flightDepartureTime,
      entry.flightArrivalDate,
      entry.flightArrivalTime,
    );
    appendSummary(
      'Coche',
      entry.carDesc,
      entry.carPrice,
      entry.carFrom,
      entry.carTo,
      entry.carDepartureTime,
      entry.carArrivalDate,
      entry.carArrivalTime,
    );
    appendSummary(
      'Transp. público',
      entry.publicTransportDesc,
      entry.publicTransportPrice,
      entry.publicTransportFrom,
      entry.publicTransportTo,
      entry.publicTransportDepartureTime,
      entry.publicTransportArrivalDate,
      entry.publicTransportArrivalTime,
    );
    appendSummary(
      'Taxi/Uber',
      entry.transportDesc,
      entry.transportPrice,
      entry.transportFrom,
      entry.transportTo,
      entry.transportDepartureTime,
      entry.transportArrivalDate,
      entry.transportArrivalTime,
    );
    if (entry.extraTransports) {
      for (const leg of entry.extraTransports) {
        appendSummary(
          TRANSPORT_CATEGORY_LABELS[leg.category],
          leg.desc,
          leg.price,
          leg.from,
          leg.to,
          leg.departureTime,
          leg.arrivalDate,
          leg.arrivalTime,
        );
      }
    }
    appendSummary('Hotel', entry.hotelDesc, entry.hotelPrice, entry.hotelFrom, entry.hotelTo);
    appendSummary('Comida', entry.foodDesc, entry.foodPrice, entry.foodFrom, entry.foodTo);
    appendSummary(
      'Actividades',
      entry.activitiesDesc,
      entry.activitiesPrice,
      entry.activitiesFrom,
      entry.activitiesTo,
    );
    appendSummary(
      'Excursiones y diversión',
      entry.excursionsDesc,
      entry.excursionsPrice,
      entry.excursionsFrom,
      entry.excursionsTo,
    );
    appendSummary('Otros', entry.otherDesc, entry.otherPrice, entry.otherFrom, entry.otherTo);

    dayDigests.push({
      dateKey: entry.date,
      dateLabel,
      routeLabel,
      quickNote: entry.quickNote.trim(),
      notes: entry.notes.trim(),
      itemsSummary,
      transportsSummary: getEntryTransports(entry),
      incomingArrivals: incomingTransportsMap[entry.date] ?? [],
      dayTotal,
      peopleCount: effectiveDayPeople,
      travelers: effectiveDayTravelers,
    });
  }

  // Also include days in scope that only have incoming overnight arrivals (e.g. flight departed day 24 night, lands day 25 morning)
  const existingDigestKeys = new Set(dayDigests.map((d) => d.dateKey));
  for (const arrivalDateKey of arrivalDatesInScope) {
    if (existingDigestKeys.has(arrivalDateKey)) continue;
    const incomingArrivals = incomingTransportsMap[arrivalDateKey] ?? [];
    if (incomingArrivals.length === 0) continue;

    const matchingTrips = tripsList.length > 0 ? findTripsForDate(arrivalDateKey, tripsList) : [];
    const effectiveDayTravelers =
      baseTravelers.length > 0
        ? baseTravelers
        : mergeTravelerNames(...matchingTrips.map((t) => t.travelers));
    const effectiveDayPeople = getEffectivePeopleCount(
      undefined,
      matchingTrips.length > 0 ? matchingTrips : undefined,
      peopleCount,
    );

    dayDigests.push({
      dateKey: arrivalDateKey,
      dateLabel: formatShortDateSpanish(arrivalDateKey),
      routeLabel: '',
      quickNote: '',
      notes: '',
      itemsSummary: [],
      transportsSummary: [],
      incomingArrivals,
      dayTotal: 0,
      peopleCount: effectiveDayPeople,
      travelers: effectiveDayTravelers,
    });
  }
  dayDigests.sort((a, b) => a.dateKey.localeCompare(b.dateKey));

  // Calculate chronological stays & days per destination ("calculas los días de cada sitio")
  const rawStays: Array<{
    place: string;
    startDate: string;
    endDate: string;
    departureDate?: string;
    annotatedDates: Set<string>;
    totalSpent: number;
  }> = [];

  for (const entry of entries) {
    const dayDestinations: string[] = [];
    if (entry.to.trim()) dayDestinations.push(entry.to.trim());
    if (entry.extraRoutes) {
      for (const r of entry.extraRoutes) {
        if (r.to.trim()) dayDestinations.push(r.to.trim());
      }
    }
    if (dayDestinations.length === 0) {
      const catDest = getLastDestinationOfEntry(entry);
      if (catDest) dayDestinations.push(catDest);
    }

    const primaryDest = dayDestinations[dayDestinations.length - 1] ?? '';
    const overnightArrivalForEntry = getEntryOvernightArrivalDate(entry, primaryDest);
    const effectiveArrivalDate =
      overnightArrivalForEntry && !entry.hotelDesc.trim() && !entry.hotelCheckIn
        ? overnightArrivalForEntry
        : entry.date;

    let hotelLastNight = '';
    if (entry.hotelCheckOut) {
      const candidate = getPrevDateKey(entry.hotelCheckOut);
      if (candidate >= effectiveArrivalDate && candidate <= '2027-12-31') {
        hotelLastNight = candidate;
      }
    }

    if (dayDestinations.length > 0) {
      dayDestinations.forEach((dest, idx) => {
        const destStart = idx === dayDestinations.length - 1 ? effectiveArrivalDate : entry.date;
        const currentStay = rawStays[rawStays.length - 1];
        if (!currentStay || normalizePlaceKey(currentStay.place) !== normalizePlaceKey(dest)) {
          if (currentStay) {
            const dayBefore = getPrevDateKey(destStart);
            if (dayBefore >= currentStay.startDate) {
              currentStay.endDate = dayBefore;
              currentStay.departureDate = destStart;
            }
          }
          rawStays.push({
            place: dest,
            startDate: destStart,
            endDate: hotelLastNight > destStart ? hotelLastNight : destStart,
            annotatedDates: new Set([destStart]),
            totalSpent: 0,
          });
        } else {
          const candidateEnd = hotelLastNight > destStart ? hotelLastNight : destStart;
          if (candidateEnd > currentStay.endDate) {
            currentStay.endDate = candidateEnd;
          }
          currentStay.annotatedDates.add(entry.date);
        }
      });
    } else if (rawStays.length > 0) {
      const currentStay = rawStays[rawStays.length - 1];
      const candidateEnd = hotelLastNight > entry.date ? hotelLastNight : entry.date;
      if (candidateEnd > currentStay.endDate) {
        currentStay.endDate = candidateEnd;
      }
      currentStay.annotatedDates.add(entry.date);
    }

    // Separate transition-day and stay expenses per destination
    const activeStayAfterEntry = rawStays[rawStays.length - 1];
    const defaultSiteForEntry =
      primaryDest || activeStayAfterEntry?.place || entry.from.trim() || '';

    const attributeExpenseToStay = (
      price: number | null,
      itemFrom?: string,
      itemTo?: string,
    ) => {
      if (price === null || price <= 0 || rawStays.length === 0) return;
      const targetPlace = resolveExpenseSiteLabel(itemFrom, itemTo, defaultSiteForEntry);
      const targetNorm = normalizePlaceKey(targetPlace);
      if (!targetNorm || targetPlace === 'Sin sitio asignado') return;

      for (let i = rawStays.length - 1; i >= 0; i--) {
        if (normalizePlaceKey(rawStays[i].place) === targetNorm) {
          rawStays[i].totalSpent = Math.round((rawStays[i].totalSpent + price) * 100) / 100;
          rawStays[i].annotatedDates.add(entry.date);
          return;
        }
      }
    };

    attributeExpenseToStay(entry.hotelPrice, entry.hotelFrom, entry.hotelTo);
    attributeExpenseToStay(entry.flightPrice, entry.flightFrom, entry.flightTo);
    attributeExpenseToStay(entry.carPrice, entry.carFrom, entry.carTo);
    attributeExpenseToStay(
      entry.publicTransportPrice,
      entry.publicTransportFrom,
      entry.publicTransportTo,
    );
    attributeExpenseToStay(entry.transportPrice, entry.transportFrom, entry.transportTo);
    if (entry.extraTransports) {
      for (const leg of entry.extraTransports) {
        attributeExpenseToStay(leg.price, leg.from, leg.to);
      }
    }
    attributeExpenseToStay(entry.foodPrice, entry.foodFrom, entry.foodTo);
    attributeExpenseToStay(entry.activitiesPrice, entry.activitiesFrom, entry.activitiesTo);
    attributeExpenseToStay(entry.excursionsPrice, entry.excursionsFrom, entry.excursionsTo);
    attributeExpenseToStay(entry.otherPrice, entry.otherFrom, entry.otherTo);
  }

  if (rawStays.length > 0 && endDate) {
    const lastStay = rawStays[rawStays.length - 1];
    if (endDate > lastStay.endDate) {
      lastStay.endDate = endDate;
    }
  }

  const destinationStays: AutoDestinationStay[] = rawStays.map((s) => {
    const spanDur = getTripDuration(s.startDate, s.endDate);
    const nights = s.departureDate
      ? getTripDuration(s.startDate, s.departureDate).nights
      : spanDur.nights;
    return {
      place: s.place,
      startDate: s.startDate,
      endDate: s.endDate,
      dateRangeLabel:
        s.startDate === s.endDate
          ? formatShortDateSpanish(s.startDate)
          : `${formatShortDateSpanish(s.startDate)} – ${formatShortDateSpanish(s.endDate)}`,
      days: spanDur.days,
      nights,
      annotatedDaysCount: s.annotatedDates.size,
      totalSpent: s.totalSpent,
    };
  });

  const siteGroups: AutoSiteSummaryGroup[] = Array.from(siteGroupMap.values()).map((g) => {
    const dur = getTripDuration(g.firstDateKey, g.lastDateKey);
    const stayNights = g.departureDate
      ? getTripDuration(g.firstDateKey, g.departureDate).nights
      : dur.nights;

    const consolidatedItems: AutoSiteEntryItem[] = [];
    const siteHotelByGroup = new Map<
      string,
      {index: number; nights: number; firstDateKey: string; lastDateKey: string}
    >();

    for (const item of g.items) {
      if (item.category === 'Hotel' && item.hotelGroupId) {
        const existingMeta = siteHotelByGroup.get(item.hotelGroupId);
        if (existingMeta) {
          const target = consolidatedItems[existingMeta.index];
          existingMeta.nights += 1;
          if (item.dateKey < existingMeta.firstDateKey) {
            existingMeta.firstDateKey = item.dateKey;
            target.dateKey = item.dateKey;
          }
          if (item.dateKey > existingMeta.lastDateKey) {
            existingMeta.lastDateKey = item.dateKey;
          }
          if (item.price !== null) {
            target.price = Math.round(((target.price ?? 0) + item.price) * 100) / 100;
          }
          if (!target.routeLabel && item.routeLabel) {
            target.routeLabel = item.routeLabel;
          }
          if (!target.link && item.link) {
            target.link = item.link;
          }
          target.dateLabel =
            existingMeta.nights > 1
              ? `${formatShortDateSpanish(existingMeta.firstDateKey)} – ${formatShortDateSpanish(existingMeta.lastDateKey)} (${existingMeta.nights} noches)`
              : formatShortDateSpanish(existingMeta.firstDateKey);
        } else {
          const cloned: AutoSiteEntryItem = {...item};
          const idx = consolidatedItems.length;
          consolidatedItems.push(cloned);
          siteHotelByGroup.set(item.hotelGroupId, {
            index: idx,
            nights: 1,
            firstDateKey: item.dateKey,
            lastDateKey: item.dateKey,
          });
        }
      } else {
        consolidatedItems.push(item);
      }
    }

    return {
      siteKey: g.siteKey,
      siteLabel: g.siteLabel,
      dateRangeLabel:
        g.firstDateKey === g.lastDateKey
          ? formatShortDateSpanish(g.firstDateKey)
          : `${formatShortDateSpanish(g.firstDateKey)} – ${formatShortDateSpanish(g.lastDateKey)}`,
      daysCount: g.datesSet.size,
      spanDays: dur.days,
      nights: Math.max(dur.nights, stayNights),
      firstDateKey: g.firstDateKey,
      items: consolidatedItems,
      notes: g.notes,
      totalSpent: g.totalSpent,
    };
  });

  let dateRangeLabel = '';
  if (startDate && endDate) {
    dateRangeLabel = `${formatShortDateSpanish(startDate)} – ${formatShortDateSpanish(endDate)}`;
  } else if (entries.length === 1) {
    dateRangeLabel = formatShortDateSpanish(entries[0].date);
  } else if (entries.length > 1) {
    dateRangeLabel = `${formatShortDateSpanish(entries[0].date)} – ${formatShortDateSpanish(entries[entries.length - 1].date)}`;
  }

  const roundedTotal = Math.round(totalSpent * 100) / 100;
  const travelerShares: TravelerShareSummary[] = Array.from(travelerTracker.values()).map((t) => ({
    name: t.name,
    daysCount: t.daysCount,
    firstDateKey: t.firstDateKey,
    firstDateLabel: t.firstDateLabel,
    isAddedMidTrip: baseTravelers.length > 0 && !baseNormSet.has(t.name.toLowerCase()),
    totalShare: Math.round(t.totalShare * 100) / 100,
  }));
  const allTravelers = travelerShares.map((t) => t.name);
  const addedTravelers = travelerShares
    .filter((t) => t.isAddedMidTrip)
    .map((t) => t.name);
  const hasVariablePeopleCount = sawAnyDayPeopleDiff || minPeopleCount !== maxPeopleCount;
  const perPersonTotal = hasVariablePeopleCount
    ? Math.round(sumPerPersonDays * 100) / 100
    : Math.round((roundedTotal / peopleCount) * 100) / 100;

  return {
    title: options?.title ?? 'Todo lo apuntado en el calendario',
    dateRangeLabel,
    annotatedDaysCount: entries.length,
    peopleCount,
    minPeopleCount,
    maxPeopleCount,
    hasVariablePeopleCount,
    baseTravelers,
    allTravelers,
    addedTravelers,
    travelerShares,
    routeStops,
    hotels,
    flights,
    cars,
    publicTransports,
    taxis,
    foods,
    activities,
    excursions,
    others,
    siteGroups,
    destinationStays,
    dayDigests,
    totalSpent: roundedTotal,
    perPersonTotal,
  };
}

export function formatTripSummaryAsText(
  summary: AutoTripSummaryData,
  currencyOptions?: {brlPerEur?: number; showBrl?: boolean},
): string {
  const showBrl = currencyOptions?.showBrl ?? true;
  const brlPerEur = currencyOptions?.brlPerEur ?? DEFAULT_BRL_PER_EUR;
  const fmtAmount = (eur: number) => formatDualCurrency(eur, brlPerEur, showBrl);

  const lines: string[] = [];
  lines.push(summary.title.toUpperCase());
  if (summary.dateRangeLabel) lines.push(`Fechas: ${summary.dateRangeLabel}`);
  if (showBrl) {
    lines.push(`Cambio aplicado: 1 € = ${brlPerEur.toFixed(2).replace('.', ',')} R$`);
  }
  if (summary.baseTravelers.length > 0) {
    lines.push(`Viajantes iniciales (${summary.peopleCount}): ${summary.baseTravelers.join(', ')}`);
  }
  if (summary.addedTravelers.length > 0) {
    lines.push(`Se apuntan en ruta: ${summary.addedTravelers.join(', ')}`);
  }
  if (summary.hasVariablePeopleCount) {
    lines.push(
      `Personas: ${summary.minPeopleCount}–${summary.maxPeopleCount} pax · Total: ${fmtAmount(summary.totalSpent)}`,
    );
  } else if (summary.peopleCount > 1) {
    lines.push(
      `Personas: ${summary.peopleCount} · Total: ${fmtAmount(summary.totalSpent)}`,
    );
  } else {
    lines.push(`Total acumulado: ${fmtAmount(summary.totalSpent)}`);
  }
  if (summary.routeStops.length > 0) {
    lines.push(`Ruta: ${summary.routeStops.join(' → ')}`);
  }

  if (summary.destinationStays.length > 0) {
    lines.push('\nDÍAS POR CADA SITIO');
    for (const s of summary.destinationStays) {
      const durText = s.nights > 0 ? `${s.days} días · ${s.nights} noches` : `${s.days} día`;
      const spentText = s.totalSpent > 0 ? ` — ${fmtAmount(s.totalSpent)}` : '';
      lines.push(`• ${s.place}: ${durText} (${s.dateRangeLabel})${spentText}`);
    }
  }

  if (summary.siteGroups.length > 0) {
    lines.push('\nGASTOS SEPARADOS POR LUGAR');
    for (const site of summary.siteGroups) {
      const durText =
        site.spanDays > 1
          ? `${site.spanDays} días (${site.nights === 1 ? '1 noche' : `${site.nights} noches`})`
          : `${site.daysCount} ${site.daysCount === 1 ? 'día' : 'días'}`;
      lines.push(
        `\n[${site.siteLabel}] (${site.dateRangeLabel} · ${durText}) — Total: ${fmtAmount(site.totalSpent)}`,
      );
      for (const item of site.items) {
        const priceText =
          item.price !== null && item.price > 0 ? ` — ${fmtAmount(item.price)}` : '';
        const meta = [item.routeLabel, item.scheduleLabel].filter(Boolean).join(' · ');
        const metaText = meta ? ` [${meta}]` : '';
        const linkText = item.link ? ` · ${item.link}` : '';
        lines.push(
          `  • ${item.dateLabel} · ${item.category}: ${item.description}${metaText}${priceText}${linkText}`,
        );
      }
    }
  }

  if (summary.hotels.length > 0) {
    lines.push('\nALOJAMIENTO');
    for (const h of summary.hotels) {
      const priceText = h.totalPrice !== null ? ` — ${fmtAmount(h.totalPrice)}` : '';
      const nightsText = h.nights > 1 ? ` (${h.nights} noches)` : '';
      const routeText = h.routeLabel ? ` [${h.routeLabel}]` : '';
      const linkText = h.link ? ` · ${h.link}` : '';
      lines.push(`• ${h.dateRangeLabel}${routeText}: ${h.description}${nightsText}${priceText}${linkText}`);
    }
  }

  const addSection = (heading: string, list: AutoSummaryItem[]) => {
    if (list.length === 0) return;
    lines.push(`\n${heading}`);
    for (const item of list) {
      const priceText = item.price !== null ? ` — ${fmtAmount(item.price)}` : '';
      const meta = [item.routeLabel, item.scheduleLabel].filter(Boolean).join(' · ');
      const metaText = meta ? ` [${meta}]` : '';
      const linkText = item.link ? ` · ${item.link}` : '';
      lines.push(`• ${item.dateLabel}${metaText}: ${item.description}${priceText}${linkText}`);
    }
  };

  addSection('VUELOS', summary.flights);
  addSection('COCHES / ALQUILER / GASOLINA', summary.cars);
  addSection('TRANSPORTE PÚBLICO', summary.publicTransports);
  addSection('TAXI / UBER / VTC', summary.taxis);
  addSection('COMIDA', summary.foods);
  addSection('ACTIVIDADES', summary.activities);
  addSection('EXCURSIONES Y DIVERSIÓN', summary.excursions);
  addSection('OTROS GASTOS', summary.others);

  const notesDays = summary.dayDigests.filter((d) => d.quickNote || d.notes);
  if (notesDays.length > 0) {
    lines.push('\nNOTAS Y ANOTACIONES');
    for (const d of notesDays) {
      const combined = [d.quickNote, d.notes].filter(Boolean).join(' · ');
      const routeText = d.routeLabel ? ` (${d.routeLabel})` : '';
      lines.push(`• ${d.dateLabel}${routeText}: ${combined}`);
    }
  }

  return lines.join('\n');
}



