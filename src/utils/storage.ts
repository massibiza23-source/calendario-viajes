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
const SECONDARY_BACKUP_KEY = 'calendario_viajes_2026_2027_v1_backup';
const LAST_BACKUP_META_KEY = 'calendario_viajes_last_backup_at_v1';
const PRE_IMPORT_CHECKPOINT_KEY = 'calendario_viajes_pre_import_v1';

export interface BackupManifestStats {
  daysCount: number;
  tripsCount: number;
  hotelStaysCount: number;
  hotelNightsCount: number;
  transportsCount: number;
  linksCount: number;
  totalSpent: number;
  budget: number;
}

export function getDefaultState(): CalendarState {
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;

  return {
    version: 1,
    budget: 3000,
    peopleCount: 1,
    brlPerEur: 6.0,
    showBrl: true,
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
  const num =
    typeof value === 'string'
      ? Number(value.trim().replace(/\s+/g, '').replace(',', '.'))
      : Number(value);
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

  const rawBrl = Number(obj.brlPerEur);
  const brlPerEur =
    Number.isFinite(rawBrl) && rawBrl > 0 && rawBrl <= 1000
      ? Math.round(rawBrl * 10000) / 10000
      : (base.brlPerEur ?? 6.0);
  const showBrl = typeof obj.showBrl === 'boolean' ? obj.showBrl : true;

  return {
    version: 1,
    budget,
    peopleCount,
    brlPerEur,
    showBrl,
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

export function getBackupManifestStats(state: CalendarState): BackupManifestStats {
  const entries = Object.values(state.days);
  const hotelGroupsSeen = new Set<string>();
  let daysCount = 0;
  let hotelStaysCount = 0;
  let hotelNightsCount = 0;
  let transportsCount = 0;
  let linksCount = 0;
  let totalSpent = 0;

  for (const e of entries) {
    const extraTotal = (e.extraTransports ?? []).reduce(
      (acc, leg) => acc + (leg.price ?? 0),
      0,
    );
    const dayPriceSum =
      (e.flightPrice ?? 0) +
      (e.carPrice ?? 0) +
      (e.publicTransportPrice ?? 0) +
      (e.transportPrice ?? 0) +
      extraTotal +
      (e.hotelPrice ?? 0) +
      (e.foodPrice ?? 0) +
      (e.activitiesPrice ?? 0) +
      (e.excursionsPrice ?? 0) +
      (e.otherPrice ?? 0);

    totalSpent += dayPriceSum;

    const hasContent =
      Boolean(
        e.quickNote.trim() ||
          e.from.trim() ||
          e.to.trim() ||
          (e.extraRoutes && e.extraRoutes.length > 0) ||
          (e.extraTransports && e.extraTransports.length > 0) ||
          (e.travelers && e.travelers.length > 0) ||
          e.flightDesc.trim() ||
          e.flightLink?.trim() ||
          e.carDesc.trim() ||
          e.carLink?.trim() ||
          e.publicTransportDesc.trim() ||
          e.publicTransportLink?.trim() ||
          e.transportDesc.trim() ||
          e.transportLink?.trim() ||
          e.hotelDesc.trim() ||
          e.hotelFrom?.trim() ||
          e.hotelTo?.trim() ||
          e.hotelLink?.trim() ||
          e.foodDesc.trim() ||
          e.foodLink?.trim() ||
          e.activitiesDesc.trim() ||
          e.activitiesLink?.trim() ||
          e.excursionsDesc.trim() ||
          e.excursionsLink?.trim() ||
          e.otherDesc.trim() ||
          e.otherLink?.trim() ||
          e.notes.trim(),
      ) || dayPriceSum > 0;

    if (hasContent) {
      daysCount += 1;
    }

    const hasHotel = Boolean(
      e.hotelDesc.trim() ||
        e.hotelFrom?.trim() ||
        e.hotelTo?.trim() ||
        e.hotelLink?.trim() ||
        (e.hotelPrice !== null && e.hotelPrice > 0),
    );
    if (hasHotel) {
      hotelNightsCount += 1;
      if (e.hotelGroupId) {
        if (!hotelGroupsSeen.has(e.hotelGroupId)) {
          hotelGroupsSeen.add(e.hotelGroupId);
          hotelStaysCount += 1;
        }
      } else {
        hotelStaysCount += 1;
      }
    }

    if (
      e.flightDesc.trim() ||
      e.flightFrom?.trim() ||
      e.flightTo?.trim() ||
      e.flightLink?.trim() ||
      e.flightDepartureTime ||
      (e.flightPrice !== null && e.flightPrice > 0)
    ) {
      transportsCount += 1;
    }
    if (
      e.carDesc.trim() ||
      e.carFrom?.trim() ||
      e.carTo?.trim() ||
      e.carLink?.trim() ||
      e.carDepartureTime ||
      (e.carPrice !== null && e.carPrice > 0)
    ) {
      transportsCount += 1;
    }
    if (
      e.publicTransportDesc.trim() ||
      e.publicTransportFrom?.trim() ||
      e.publicTransportTo?.trim() ||
      e.publicTransportLink?.trim() ||
      e.publicTransportDepartureTime ||
      (e.publicTransportPrice !== null && e.publicTransportPrice > 0)
    ) {
      transportsCount += 1;
    }
    if (
      e.transportDesc.trim() ||
      e.transportFrom?.trim() ||
      e.transportTo?.trim() ||
      e.transportLink?.trim() ||
      e.transportDepartureTime ||
      (e.transportPrice !== null && e.transportPrice > 0)
    ) {
      transportsCount += 1;
    }
    if (e.extraTransports) {
      transportsCount += e.extraTransports.length;
    }

    const dayLinks = [
      e.flightLink,
      e.carLink,
      e.publicTransportLink,
      e.transportLink,
      e.hotelLink,
      e.foodLink,
      e.activitiesLink,
      e.excursionsLink,
      e.otherLink,
      ...(e.extraTransports ?? []).map((leg) => leg.link),
    ];
    for (const l of dayLinks) {
      if (l && l.trim()) linksCount += 1;
    }
  }

  return {
    daysCount,
    tripsCount: state.trips.length,
    hotelStaysCount,
    hotelNightsCount,
    transportsCount,
    linksCount,
    totalSpent: Math.round(totalSpent * 100) / 100,
    budget: state.budget,
  };
}

export interface ParsedBackupPayload {
  state: CalendarState;
  exportedAt: string | null;
  stats: BackupManifestStats;
}

export function parseAndValidateBackup(raw: unknown): ParsedBackupPayload {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Formato de copia no válido.');
  }

  const obj = raw as Record<string, unknown>;
  const candidateState: unknown =
    obj.state && typeof obj.state === 'object' && !Array.isArray(obj.state) ? obj.state : obj;

  if (!candidateState || typeof candidateState !== 'object' || Array.isArray(candidateState)) {
    throw new Error('La copia no contiene datos de calendario.');
  }

  const stateObj = candidateState as Record<string, unknown>;
  const hasDays =
    Boolean(stateObj.days) && typeof stateObj.days === 'object' && !Array.isArray(stateObj.days);
  const hasTrips = Array.isArray(stateObj.trips);
  const hasBudget = typeof stateObj.budget === 'number' && Number.isFinite(stateObj.budget);

  if (!hasDays && !hasTrips && !hasBudget) {
    throw new Error('El archivo no corresponde a una copia del Calendario de Viajes.');
  }

  const migrated = validateAndMigrateState(candidateState);
  const exportedAt =
    typeof obj.exportedAt === 'string' && obj.exportedAt.trim() ? obj.exportedAt : null;

  return {
    state: migrated,
    exportedAt,
    stats: getBackupManifestStats(migrated),
  };
}

export function loadLastBackupExportedAt(): string | null {
  try {
    return window.localStorage.getItem(LAST_BACKUP_META_KEY);
  } catch {
    return null;
  }
}

export function saveLastBackupExportedAt(iso: string): void {
  try {
    window.localStorage.setItem(LAST_BACKUP_META_KEY, iso);
  } catch {
    // Ignore storage errors
  }
}

export function savePreImportCheckpoint(state: CalendarState): void {
  try {
    window.localStorage.setItem(
      PRE_IMPORT_CHECKPOINT_KEY,
      JSON.stringify({
        savedAt: new Date().toISOString(),
        state,
      }),
    );
  } catch {
    // Ignore storage errors
  }
}

export function loadPreImportCheckpoint(): {savedAt: string; state: CalendarState} | null {
  try {
    const raw = window.localStorage.getItem(PRE_IMPORT_CHECKPOINT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {savedAt?: unknown; state?: unknown};
    if (!parsed || typeof parsed !== 'object' || !parsed.state) return null;
    return {
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
      state: validateAndMigrateState(parsed.state),
    };
  } catch {
    return null;
  }
}

export function clearPreImportCheckpoint(): void {
  try {
    window.localStorage.removeItem(PRE_IMPORT_CHECKPOINT_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadCalendarState(): CalendarState {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(SECONDARY_BACKUP_KEY);
    if (!raw) return getDefaultState();
    const parsed: unknown = JSON.parse(raw);
    return validateAndMigrateState(parsed);
  } catch {
    try {
      const backupRaw = window.localStorage.getItem(SECONDARY_BACKUP_KEY);
      if (backupRaw) {
        return validateAndMigrateState(JSON.parse(backupRaw));
      }
    } catch {
      // Ignore fallback failure
    }
    return getDefaultState();
  }
}

export function saveCalendarState(state: CalendarState): void {
  const serialized = JSON.stringify(state);
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota errors silently
  }
  try {
    window.localStorage.setItem(SECONDARY_BACKUP_KEY, serialized);
  } catch {
    // Ignore secondary snapshot quota errors silently
  }
}
