import type {
  CalendarState,
  DayEntry,
  TextScale,
  TransportCategoryKey,
  TransportLeg,
  Trip,
  TripColor,
} from '../types/calendar';

const STORAGE_KEY = 'calendario_viajes_2026_2027_v1';

export function getDefaultState(): CalendarState {
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;

  return {
    version: 1,
    budget: 3000,
    peopleCount: 1,
    days: {},
    trips: [],
    theme: prefersDark ? 'dark' : 'light',
    textScale: 'normal',
    cellTextScale: 'normal',
    notifications: {
      enabled: false,
      time: '21:00',
      lastNotifiedDate: null,
    },
  };
}

function sanitizeNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100) / 100;
}

function sanitizeOptionalPeopleCount(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const num = Math.floor(Number(value));
  if (!Number.isFinite(num) || num < 1) return undefined;
  return Math.min(99, num);
}

function sanitizeExtraRoutes(raw: unknown): Array<{from: string; to: string}> | undefined {
  if (!Array.isArray(raw)) return undefined;
  const cleaned = raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      from: typeof item.from === 'string' ? item.from : '',
      to: typeof item.to === 'string' ? item.to : '',
    }))
    .filter((item) => item.from.trim() || item.to.trim());
  return cleaned.length > 0 ? cleaned : undefined;
}

function sanitizeOptionalString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  return value.trim() ? value : undefined;
}

function sanitizeTime(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!/^\d{2}:\d{2}$/.test(trimmed)) return undefined;
  const [h, m] = trimmed.split(':').map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return undefined;
  return trimmed;
}

function sanitizeDateKey(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : undefined;
}

const VALID_TRANSPORT_CATEGORIES: TransportCategoryKey[] = [
  'flight',
  'car',
  'publicTransport',
  'transport',
];

function sanitizeExtraTransports(raw: unknown): TransportLeg[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const result: TransportLeg[] = [];
  raw.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const obj = item as Record<string, unknown>;
    const category = VALID_TRANSPORT_CATEGORIES.includes(obj.category as TransportCategoryKey)
      ? (obj.category as TransportCategoryKey)
      : 'publicTransport';
    const desc = typeof obj.desc === 'string' ? obj.desc : '';
    const price = sanitizeNumber(obj.price);
    const from = sanitizeOptionalString(obj.from);
    const to = sanitizeOptionalString(obj.to);
    const link = sanitizeOptionalString(obj.link);
    const departureTime = sanitizeTime(obj.departureTime);
    const arrivalDate = sanitizeDateKey(obj.arrivalDate);
    const arrivalTime = sanitizeTime(obj.arrivalTime);
    if (
      !desc.trim() &&
      price === null &&
      !from &&
      !to &&
      !link &&
      !departureTime &&
      !arrivalDate &&
      !arrivalTime
    ) {
      return;
    }
    result.push({
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : `leg_${idx}_${Date.now()}`,
      category,
      desc,
      price,
      from,
      to,
      link,
      departureTime,
      arrivalDate,
      arrivalTime,
    });
  });
  return result.length > 0 ? result : undefined;
}

function sanitizeTravelers(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const result: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const clean = item.trim();
    if (!clean) continue;
    const norm = clean.toLowerCase();
    if (!seen.has(norm)) {
      seen.add(norm);
      result.push(clean);
    }
  }
  return result.length > 0 ? result : undefined;
}

function sanitizeDayEntry(dateKey: string, raw: unknown): DayEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;

  return {
    date: dateKey,
    quickNote: typeof obj.quickNote === 'string' ? obj.quickNote : '',
    from: typeof obj.from === 'string' ? obj.from : '',
    to: typeof obj.to === 'string' ? obj.to : '',
    extraRoutes: sanitizeExtraRoutes(obj.extraRoutes),
    peopleCount: sanitizeOptionalPeopleCount(obj.peopleCount),
    travelers: sanitizeTravelers(obj.travelers),
    flightDesc: typeof obj.flightDesc === 'string' ? obj.flightDesc : '',
    flightPrice: sanitizeNumber(obj.flightPrice),
    flightFrom: sanitizeOptionalString(obj.flightFrom),
    flightTo: sanitizeOptionalString(obj.flightTo),
    flightLink: sanitizeOptionalString(obj.flightLink),
    flightDepartureTime: sanitizeTime(obj.flightDepartureTime),
    flightArrivalDate: sanitizeDateKey(obj.flightArrivalDate),
    flightArrivalTime: sanitizeTime(obj.flightArrivalTime),
    carDesc: typeof obj.carDesc === 'string' ? obj.carDesc : '',
    carPrice: sanitizeNumber(obj.carPrice),
    carFrom: sanitizeOptionalString(obj.carFrom),
    carTo: sanitizeOptionalString(obj.carTo),
    carLink: sanitizeOptionalString(obj.carLink),
    carDepartureTime: sanitizeTime(obj.carDepartureTime),
    carArrivalDate: sanitizeDateKey(obj.carArrivalDate),
    carArrivalTime: sanitizeTime(obj.carArrivalTime),
    publicTransportDesc: typeof obj.publicTransportDesc === 'string' ? obj.publicTransportDesc : '',
    publicTransportPrice: sanitizeNumber(obj.publicTransportPrice),
    publicTransportFrom: sanitizeOptionalString(obj.publicTransportFrom),
    publicTransportTo: sanitizeOptionalString(obj.publicTransportTo),
    publicTransportLink: sanitizeOptionalString(obj.publicTransportLink),
    publicTransportDepartureTime: sanitizeTime(obj.publicTransportDepartureTime),
    publicTransportArrivalDate: sanitizeDateKey(obj.publicTransportArrivalDate),
    publicTransportArrivalTime: sanitizeTime(obj.publicTransportArrivalTime),
    transportDesc: typeof obj.transportDesc === 'string' ? obj.transportDesc : '',
    transportPrice: sanitizeNumber(obj.transportPrice),
    transportFrom: sanitizeOptionalString(obj.transportFrom),
    transportTo: sanitizeOptionalString(obj.transportTo),
    transportLink: sanitizeOptionalString(obj.transportLink),
    transportDepartureTime: sanitizeTime(obj.transportDepartureTime),
    transportArrivalDate: sanitizeDateKey(obj.transportArrivalDate),
    transportArrivalTime: sanitizeTime(obj.transportArrivalTime),
    extraTransports: sanitizeExtraTransports(obj.extraTransports),
    hotelDesc: typeof obj.hotelDesc === 'string' ? obj.hotelDesc : '',
    hotelPrice: sanitizeNumber(obj.hotelPrice),
    hotelFrom: sanitizeOptionalString(obj.hotelFrom),
    hotelTo: sanitizeOptionalString(obj.hotelTo),
    hotelLink: sanitizeOptionalString(obj.hotelLink),
    hotelCheckIn:
      typeof obj.hotelCheckIn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.hotelCheckIn)
        ? obj.hotelCheckIn
        : undefined,
    hotelCheckOut:
      typeof obj.hotelCheckOut === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.hotelCheckOut)
        ? obj.hotelCheckOut
        : undefined,
    hotelGroupId: typeof obj.hotelGroupId === 'string' ? obj.hotelGroupId : undefined,
    hotelPricingMode:
      obj.hotelPricingMode === 'per_night' || obj.hotelPricingMode === 'total'
        ? obj.hotelPricingMode
        : undefined,
    foodDesc: typeof obj.foodDesc === 'string' ? obj.foodDesc : '',
    foodPrice: sanitizeNumber(obj.foodPrice),
    foodFrom: sanitizeOptionalString(obj.foodFrom),
    foodTo: sanitizeOptionalString(obj.foodTo),
    foodLink: sanitizeOptionalString(obj.foodLink),
    activitiesDesc: typeof obj.activitiesDesc === 'string' ? obj.activitiesDesc : '',
    activitiesPrice: sanitizeNumber(obj.activitiesPrice),
    activitiesFrom: sanitizeOptionalString(obj.activitiesFrom),
    activitiesTo: sanitizeOptionalString(obj.activitiesTo),
    activitiesLink: sanitizeOptionalString(obj.activitiesLink),
    excursionsDesc: typeof obj.excursionsDesc === 'string' ? obj.excursionsDesc : '',
    excursionsPrice: sanitizeNumber(obj.excursionsPrice),
    excursionsFrom: sanitizeOptionalString(obj.excursionsFrom),
    excursionsTo: sanitizeOptionalString(obj.excursionsTo),
    excursionsLink: sanitizeOptionalString(obj.excursionsLink),
    otherDesc: typeof obj.otherDesc === 'string' ? obj.otherDesc : '',
    otherPrice: sanitizeNumber(obj.otherPrice),
    otherFrom: sanitizeOptionalString(obj.otherFrom),
    otherTo: sanitizeOptionalString(obj.otherTo),
    otherLink: sanitizeOptionalString(obj.otherLink),
    notes: typeof obj.notes === 'string' ? obj.notes : '',
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
  };
}

const VALID_COLORS: TripColor[] = ['blue', 'emerald', 'amber', 'violet', 'slate'];

function sanitizeTrip(raw: unknown): Trip | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.id !== 'string' ||
    typeof obj.name !== 'string' ||
    typeof obj.startDate !== 'string' ||
    typeof obj.endDate !== 'string'
  ) {
    return null;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(obj.startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(obj.endDate)) {
    return null;
  }
  const color = VALID_COLORS.includes(obj.color as TripColor) ? (obj.color as TripColor) : 'blue';
  const startDate = obj.startDate <= obj.endDate ? obj.startDate : obj.endDate;
  const endDate = obj.startDate <= obj.endDate ? obj.endDate : obj.startDate;
  return {
    id: obj.id,
    name: obj.name.trim() || 'Viaje sin nombre',
    startDate,
    endDate,
    color,
    peopleCount: sanitizeOptionalPeopleCount(obj.peopleCount),
    travelers: sanitizeTravelers(obj.travelers),
  };
}

export function validateAndMigrateState(raw: unknown): CalendarState {
  const base = getDefaultState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;

  const budgetNum = Number(obj.budget);
  const budget = Number.isFinite(budgetNum) && budgetNum >= 0 ? Math.round(budgetNum * 100) / 100 : base.budget;
  const peopleCount = sanitizeOptionalPeopleCount(obj.peopleCount) ?? base.peopleCount;

  const days: Record<string, DayEntry> = {};
  if (obj.days && typeof obj.days === 'object') {
    for (const [k, v] of Object.entries(obj.days as Record<string, unknown>)) {
      const clean = sanitizeDayEntry(k, v);
      if (clean) days[k] = clean;
    }
  }

  const trips: Trip[] = [];
  if (Array.isArray(obj.trips)) {
    for (const item of obj.trips) {
      const clean = sanitizeTrip(item);
      if (clean) trips.push(clean);
    }
  }

  const theme = obj.theme === 'dark' || obj.theme === 'light' ? obj.theme : base.theme;
  const textScale: TextScale =
    obj.textScale === 'large' || obj.textScale === 'xlarge' || obj.textScale === 'normal'
      ? obj.textScale
      : 'normal';
  const cellTextScale: TextScale =
    obj.cellTextScale === 'large' ||
    obj.cellTextScale === 'xlarge' ||
    obj.cellTextScale === 'normal'
      ? obj.cellTextScale
      : 'normal';

  const notifRaw =
    obj.notifications && typeof obj.notifications === 'object'
      ? (obj.notifications as Record<string, unknown>)
      : {};

  const time =
    typeof notifRaw.time === 'string' && /^\d{2}:\d{2}$/.test(notifRaw.time)
      ? notifRaw.time
      : '21:00';

  return {
    version: 1,
    budget,
    peopleCount,
    days,
    trips,
    theme,
    textScale,
    cellTextScale,
    notifications: {
      enabled: Boolean(notifRaw.enabled),
      time,
      lastNotifiedDate:
        typeof notifRaw.lastNotifiedDate === 'string' ? notifRaw.lastNotifiedDate : null,
    },
  };
}

export function loadCalendarState(): CalendarState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed: unknown = JSON.parse(raw);
    return validateAndMigrateState(parsed);
  } catch {
    return getDefaultState();
  }
}

export function saveCalendarState(state: CalendarState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors silently
  }
}
