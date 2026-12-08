import React, {useEffect, useMemo, useState} from 'react';
import {
  ArrowRight,
  Bus,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Link2,
  Maximize2,
  Minimize2,
  Minus,
  Plane,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {buildConceptSuggestions, buildPlaceSuggestions, normalizeText} from '../data/placeSuggestions';
import type {DayEntry, RouteStop, TransportCategoryKey, TransportLeg, Trip} from '../types/calendar';
import type {DayStayInfo, HotelStayParams, ScheduledTransportEvent} from '../utils/calendarUtils';
import {
  STAY_COLOR_STYLES,
  TRANSPORT_CATEGORY_LABELS,
  TRIP_COLOR_STYLES,
  DEFAULT_BRL_PER_EUR,
  brlToEur,
  computeTransportTiming,
  createEmptyDayEntry,
  eurToBrl,
  formatDateSpanish,
  formatDayMonthSpanish,
  formatEurosStrict,
  formatReaisStrict,
  formatShortDateSpanish,
  formatTripDuration,
  getAutoDayQuickTitle,
  getDayTotal,
  getEffectiveDayTravelers,
  getEffectivePeopleCount,
  getHotelGroupTotal,
  getNextDateKey,
  getNightKeysInRange,
  getPrevDateKey,
  hasDayContent,
  mergeTravelerNames,
  normalizePlaceKey,
  normalizeSafeExternalUrl,
  parseDateKey,
  parseTravelerNamesInput,
  resolveExpenseSiteLabel,
  toDateKey,
} from '../utils/calendarUtils';
import {AutocompleteInput} from './AutocompleteInput';
import {AutoGrowTextarea} from './AutoGrowTextarea';

interface DayEditorModalProps {
  dateKey: string | null;
  entry: DayEntry | undefined;
  allDays: Record<string, DayEntry>;
  dayTrips: Trip[];
  stayInfo?: DayStayInfo | null;
  incomingArrivals?: ScheduledTransportEvent[];
  inTransitTransports?: ScheduledTransportEvent[];
  globalPeopleCount: number;
  brlPerEur?: number;
  showBrl?: boolean;
  travelerSuggestions: string[];
  previousDestination: {destination: string; fromDate: string} | null;
  onClose: () => void;
  onChangeDay: (newDateKey: string) => void;
  onUpdateEntry: (dateKey: string, updated: DayEntry) => void;
  onApplyHotelStay: (params: HotelStayParams) => void;
  onApplyTravelersToRange: (
    startDate: string,
    endDate: string,
    travelers: string[],
    peopleCount: number,
  ) => void;
  onClearEntry: (dateKey: string) => void;
}

type DescField =
  | 'flightDesc'
  | 'carDesc'
  | 'publicTransportDesc'
  | 'transportDesc'
  | 'hotelDesc'
  | 'foodDesc'
  | 'activitiesDesc'
  | 'excursionsDesc'
  | 'otherDesc';

type PriceField =
  | 'flightPrice'
  | 'carPrice'
  | 'publicTransportPrice'
  | 'transportPrice'
  | 'hotelPrice'
  | 'foodPrice'
  | 'activitiesPrice'
  | 'excursionsPrice'
  | 'otherPrice';

type PlaceField =
  | 'flightFrom'
  | 'flightTo'
  | 'carFrom'
  | 'carTo'
  | 'publicTransportFrom'
  | 'publicTransportTo'
  | 'transportFrom'
  | 'transportTo'
  | 'hotelFrom'
  | 'hotelTo'
  | 'foodFrom'
  | 'foodTo'
  | 'activitiesFrom'
  | 'activitiesTo'
  | 'excursionsFrom'
  | 'excursionsTo'
  | 'otherFrom'
  | 'otherTo';

type LinkField =
  | 'flightLink'
  | 'carLink'
  | 'publicTransportLink'
  | 'transportLink'
  | 'hotelLink'
  | 'foodLink'
  | 'activitiesLink'
  | 'excursionsLink'
  | 'otherLink';

type TimeField =
  | 'flightDepartureTime'
  | 'flightArrivalTime'
  | 'carDepartureTime'
  | 'carArrivalTime'
  | 'publicTransportDepartureTime'
  | 'publicTransportArrivalTime'
  | 'transportDepartureTime'
  | 'transportArrivalTime';

type ArrivalDateField =
  | 'flightArrivalDate'
  | 'carArrivalDate'
  | 'publicTransportArrivalDate'
  | 'transportArrivalDate';

const EXPENSE_ROWS: Array<{
  label: string;
  descKey: DescField;
  priceKey: PriceField;
  fromKey: PlaceField;
  toKey: PlaceField;
  linkKey: LinkField;
  depTimeKey?: TimeField;
  arrDateKey?: ArrivalDateField;
  arrTimeKey?: TimeField;
  placeholder: string;
}> = [
  {
    label: 'Vuelo',
    descKey: 'flightDesc',
    priceKey: 'flightPrice',
    fromKey: 'flightFrom',
    toKey: 'flightTo',
    linkKey: 'flightLink',
    depTimeKey: 'flightDepartureTime',
    arrDateKey: 'flightArrivalDate',
    arrTimeKey: 'flightArrivalTime',
    placeholder: 'Ej. Iberia IB3210, maleta',
  },
  {
    label: 'Coches, alquiler o gasolina',
    descKey: 'carDesc',
    priceKey: 'carPrice',
    fromKey: 'carFrom',
    toKey: 'carTo',
    linkKey: 'carLink',
    depTimeKey: 'carDepartureTime',
    arrDateKey: 'carArrivalDate',
    arrTimeKey: 'carArrivalTime',
    placeholder: 'Ej. Alquiler coche, gasolina, parking, peajes',
  },
  {
    label: 'Transporte público',
    descKey: 'publicTransportDesc',
    priceKey: 'publicTransportPrice',
    fromKey: 'publicTransportFrom',
    toKey: 'publicTransportTo',
    linkKey: 'publicTransportLink',
    depTimeKey: 'publicTransportDepartureTime',
    arrDateKey: 'publicTransportArrivalDate',
    arrTimeKey: 'publicTransportArrivalTime',
    placeholder: 'Ej. Metro, autobús, tren, ferry, abono',
  },
  {
    label: 'Taxi, Uber o VTC',
    descKey: 'transportDesc',
    priceKey: 'transportPrice',
    fromKey: 'transportFrom',
    toKey: 'transportTo',
    linkKey: 'transportLink',
    depTimeKey: 'transportDepartureTime',
    arrDateKey: 'transportArrivalDate',
    arrTimeKey: 'transportArrivalTime',
    placeholder: 'Ej. Uber aeropuerto, taxi, Cabify, Bolt',
  },
  {
    label: 'Hotel o alojamiento',
    descKey: 'hotelDesc',
    priceKey: 'hotelPrice',
    fromKey: 'hotelFrom',
    toKey: 'hotelTo',
    linkKey: 'hotelLink',
    placeholder: 'Ej. Hotel Centro',
  },
  {
    label: 'Comida',
    descKey: 'foodDesc',
    priceKey: 'foodPrice',
    fromKey: 'foodFrom',
    toKey: 'foodTo',
    linkKey: 'foodLink',
    placeholder: 'Ej. Desayuno, menú, cena',
  },
  {
    label: 'Actividades',
    descKey: 'activitiesDesc',
    priceKey: 'activitiesPrice',
    fromKey: 'activitiesFrom',
    toKey: 'activitiesTo',
    linkKey: 'activitiesLink',
    placeholder: 'Ej. Entradas museo, tour guiado, free tour',
  },
  {
    label: 'Excursiones y diversión',
    descKey: 'excursionsDesc',
    priceKey: 'excursionsPrice',
    fromKey: 'excursionsFrom',
    toKey: 'excursionsTo',
    linkKey: 'excursionsLink',
    placeholder: 'Ej. Excursión en barco, parque temático, espectáculo, ocio, etc.',
  },
  {
    label: 'Otros gastos',
    descKey: 'otherDesc',
    priceKey: 'otherPrice',
    fromKey: 'otherFrom',
    toKey: 'otherTo',
    linkKey: 'otherLink',
    placeholder: 'Ej. Tarjeta SIM, recuerdos, seguro, etc.',
  },
];

function shiftDateKey(dateKey: string, deltaDays: number): string | null {
  const {year, month, day} = parseDateKey(dateKey);
  const dt = new Date(Date.UTC(year, month - 1, day + deltaDays));
  const next = toDateKey(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  if (next < '2026-12-01' || next > '2027-12-31') return null;
  return next;
}

function TransportLegIcon({category}: {category: TransportCategoryKey}) {
  if (category === 'flight') return <Plane className="h-3.5 w-3.5 shrink-0 text-blue-700 dark:text-blue-400" />;
  if (category === 'car') return <Car className="h-3.5 w-3.5 shrink-0 text-indigo-700 dark:text-indigo-400" />;
  if (category === 'publicTransport') return <Bus className="h-3.5 w-3.5 shrink-0 text-sky-700 dark:text-sky-400" />;
  return <Clock className="h-3.5 w-3.5 shrink-0 text-violet-700 dark:text-violet-400" />;
}

export const DayEditorModal: React.FC<DayEditorModalProps> = ({
  dateKey,
  entry,
  allDays,
  dayTrips,
  stayInfo,
  incomingArrivals = [],
  inTransitTransports = [],
  globalPeopleCount,
  brlPerEur = DEFAULT_BRL_PER_EUR,
  showBrl = true,
  travelerSuggestions,
  previousDestination,
  onClose,
  onChangeDay,
  onUpdateEntry,
  onApplyHotelStay,
  onApplyTravelersToRange,
  onClearEntry,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);
  const [unlinkedForDay, setUnlinkedForDay] = useState<string | null>(null);
  const [notesExpanded, setNotesExpanded] = useState(false);
  const [newTravelerInput, setNewTravelerInput] = useState('');
  const [appliedRangeFeedback, setAppliedRangeFeedback] = useState(false);
  const [showUnnamedJoinPrompt, setShowUnnamedJoinPrompt] = useState(false);
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<DescField>('flightDesc');
  const [inputCurrencies, setInputCurrencies] = useState<Record<string, 'EUR' | 'BRL'>>({});
  const [brlDrafts, setBrlDrafts] = useState<Record<string, string>>({});

  const placeSuggestions = useMemo(() => buildPlaceSuggestions(allDays), [allDays]);
  const conceptSuggestionsMap = useMemo(
    () => ({
      flightDesc: buildConceptSuggestions(allDays, 'flightDesc'),
      carDesc: buildConceptSuggestions(allDays, 'carDesc'),
      publicTransportDesc: buildConceptSuggestions(allDays, 'publicTransportDesc'),
      transportDesc: buildConceptSuggestions(allDays, 'transportDesc'),
      hotelDesc: buildConceptSuggestions(allDays, 'hotelDesc'),
      foodDesc: buildConceptSuggestions(allDays, 'foodDesc'),
      activitiesDesc: buildConceptSuggestions(allDays, 'activitiesDesc'),
      excursionsDesc: buildConceptSuggestions(allDays, 'excursionsDesc'),
      otherDesc: buildConceptSuggestions(allDays, 'otherDesc'),
    }),
    [allDays],
  );

  useEffect(() => {
    setConfirmClear(false);
    setUnlinkedForDay(null);
    setNewTravelerInput('');
    setAppliedRangeFeedback(false);
    setShowUnnamedJoinPrompt(false);
    setInputCurrencies({});
    setBrlDrafts({});
    const dayEntry = dateKey ? allDays[dateKey] : undefined;
    const firstFilled = EXPENSE_ROWS.find((row) => {
      if (!dayEntry) return false;
      const hasDesc = Boolean(dayEntry[row.descKey]?.trim());
      const hasPrice = dayEntry[row.priceKey] !== null && dayEntry[row.priceKey] !== undefined;
      const hasPlace = Boolean(dayEntry[row.fromKey]?.trim() || dayEntry[row.toKey]?.trim());
      const hasLink = Boolean(dayEntry[row.linkKey]?.trim());
      const hasTime = Boolean(
        (row.depTimeKey && dayEntry[row.depTimeKey]) ||
          (row.arrTimeKey && dayEntry[row.arrTimeKey]),
      );
      return hasDesc || hasPrice || hasPlacesCheck(hasPlace) || hasLink || hasTime;
    });
    setSelectedCategoryKey(firstFilled ? firstFilled.descKey : 'flightDesc');
  }, [dateKey]);

  function hasPlacesCheck(v: boolean): boolean {
    return v;
  }

  useEffect(() => {
    if (!dateKey) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [dateKey, onClose]);

  if (!dateKey) return null;

  const current = entry ?? createEmptyDayEntry(dateKey);
  const autoQuickTitle = getAutoDayQuickTitle(current, stayInfo, incomingArrivals);
  const isAutoLinked =
    !current.from.trim() &&
    previousDestination !== null &&
    unlinkedForDay !== dateKey;
  const displayedFrom = isAutoLinked ? previousDestination.destination : current.from;
  const dayTotal = getDayTotal(current);
  const effectiveTravelers = getEffectiveDayTravelers(current, dayTrips);
  const tripBaseTravelers = mergeTravelerNames(...dayTrips.map((t) => t.travelers));
  const effectivePeople = getEffectivePeopleCount(current, dayTrips, globalPeopleCount);
  const prevKey = shiftDateKey(dateKey, -1);
  const nextKey = shiftDateKey(dateKey, 1);

  const activeTrip = dayTrips[0] ?? null;

  const dayTargetPlaces = [
    current.to.trim(),
    ...(current.extraRoutes ?? []).map((r) => r.to.trim()),
  ].filter(Boolean);
  const dayArrivalPlace =
    dayTargetPlaces[dayTargetPlaces.length - 1] || stayInfo?.place || '';
  const stayOutgoingPlace =
    displayedFrom.trim() ||
    (stayInfo?.isArrivalDay && stayInfo.previousPlace ? stayInfo.previousPlace : '');
  const isTransitionDay = Boolean(
    stayOutgoingPlace &&
      dayArrivalPlace &&
      normalizePlaceKey(stayOutgoingPlace) !== normalizePlaceKey(dayArrivalPlace),
  );
  const defaultDaySite = dayArrivalPlace || stayOutgoingPlace || '';

  let previousDayWithTravelers: {
    dateKey: string;
    travelers: string[];
    peopleCount: number;
  } | null = null;
  if (current.travelers === undefined) {
    const minBound = activeTrip ? activeTrip.startDate : '2026-12-01';
    let cursor = getPrevDateKey(dateKey);
    let guard = 0;
    while (cursor >= minBound && guard < 31) {
      const prevEntry = allDays[cursor];
      if (prevEntry?.travelers && prevEntry.travelers.length > 0) {
        previousDayWithTravelers = {
          dateKey: cursor,
          travelers: prevEntry.travelers,
          peopleCount: getEffectivePeopleCount(prevEntry, dayTrips, globalPeopleCount),
        };
        break;
      }
      cursor = getPrevDateKey(cursor);
      guard += 1;
    }
  }
  const hotelCheckIn = current.hotelCheckIn ?? dateKey;
  const hotelCheckOut =
    current.hotelCheckOut ??
    (activeTrip && activeTrip.endDate > hotelCheckIn
      ? activeTrip.endDate
      : getNextDateKey(hotelCheckIn));
  const hotelPricingMode: 'total' | 'per_night' = current.hotelPricingMode ?? 'total';
  const hotelNightKeys = getNightKeysInRange(hotelCheckIn, hotelCheckOut);
  const hotelNightsCount = Math.max(1, hotelNightKeys.length);
  const hotelGroupTotal = getHotelGroupTotal(allDays, current.hotelGroupId, current.hotelPrice);
  const displayedHotelInputPrice =
    hotelPricingMode === 'total' ? hotelTotalOrNull(hotelGroupTotal) : current.hotelPrice;
  const hotelGroupId = current.hotelGroupId ?? `hotel_${dateKey}`;

  function hotelTotalOrNull(val: number | null): number | null {
    return val;
  }

  const updateFields = (patch: Partial<DayEntry>) => {
    const nextFrom =
      patch.from !== undefined
        ? patch.from
        : current.from.trim()
          ? current.from
          : isAutoLinked
            ? previousDestination.destination
            : '';

    onUpdateEntry(dateKey, {
      ...current,
      ...patch,
      from: nextFrom,
      updatedAt: new Date().toISOString(),
    });
  };

  const updateField = <K extends keyof DayEntry>(field: K, value: DayEntry[K]) => {
    updateFields({[field]: value} as Partial<DayEntry>);
  };

  const handleAddTravelersForDay = (rawInput: string) => {
    const parsed = parseTravelerNamesInput(rawInput);
    if (parsed.length === 0) return;

    const existingNorms = new Set(effectiveTravelers.map((t) => t.toLowerCase()));
    const newlyAdded = parsed.filter((n) => !existingNorms.has(n.toLowerCase()));
    if (newlyAdded.length === 0) {
      setNewTravelerInput('');
      return;
    }

    const nextTravelers = mergeTravelerNames(effectiveTravelers, newlyAdded);
    const hadUnnamedBase = effectiveTravelers.length === 0 && effectivePeople > 1;
    const nextPeople = Math.min(99, Math.max(effectivePeople, nextTravelers.length));

    updateFields({
      travelers: nextTravelers,
      peopleCount: nextPeople,
    });
    setNewTravelerInput('');
    setAppliedRangeFeedback(false);
    if (hadUnnamedBase && nextPeople === effectivePeople) {
      setShowUnnamedJoinPrompt(true);
    }
  };

  const handleRemoveTravelerForDay = (nameToRemove: string) => {
    const nextTravelers = effectiveTravelers.filter(
      (n) => n.toLowerCase() !== nameToRemove.toLowerCase(),
    );
    const shouldDecreasePeople =
      effectivePeople > 1 && effectivePeople === effectiveTravelers.length;
    const nextPeople = shouldDecreasePeople
      ? Math.max(1, nextTravelers.length)
      : Math.max(1, effectivePeople);

    updateFields({
      travelers: nextTravelers,
      peopleCount: nextPeople,
    });
    setAppliedRangeFeedback(false);
    setShowUnnamedJoinPrompt(false);
  };

  const handleResetDayTravelers = () => {
    updateFields({
      travelers: undefined,
      peopleCount: undefined,
    });
    setAppliedRangeFeedback(false);
    setShowUnnamedJoinPrompt(false);
  };

  const handlePriceInput = (field: PriceField, raw: string) => {
    if (raw.trim() === '') {
      updateField(field, null);
      return;
    }
    const normalized = raw.replace(',', '.');
    const parsed = Number(normalized);
    if (Number.isFinite(parsed) && parsed >= 0) {
      updateField(field, Math.round(parsed * 100) / 100);
    }
  };

  const syncHotelStay = (overrides: {
    desc?: string;
    hotelFrom?: string;
    hotelTo?: string;
    hotelLink?: string;
    inputPrice?: number | null;
    pricingMode?: 'total' | 'per_night';
    checkIn?: string;
    checkOut?: string;
  }) => {
    const nextDesc = overrides.desc !== undefined ? overrides.desc : current.hotelDesc;
    const nextHotelFrom =
      overrides.hotelFrom !== undefined ? overrides.hotelFrom : (current.hotelFrom ?? '');
    const nextHotelTo =
      overrides.hotelTo !== undefined ? overrides.hotelTo : (current.hotelTo ?? '');
    const nextHotelLink =
      overrides.hotelLink !== undefined ? overrides.hotelLink : (current.hotelLink ?? '');
    const nextMode = overrides.pricingMode !== undefined ? overrides.pricingMode : hotelPricingMode;
    const nextCheckIn = overrides.checkIn !== undefined ? overrides.checkIn : hotelCheckIn;
    let nextCheckOut = overrides.checkOut !== undefined ? overrides.checkOut : hotelCheckOut;
    if (nextCheckOut < nextCheckIn) {
      nextCheckOut = getNextDateKey(nextCheckIn);
    }
    const nextPrice =
      overrides.inputPrice !== undefined ? overrides.inputPrice : displayedHotelInputPrice;

    onApplyHotelStay({
      groupId: hotelGroupId,
      anchorDateKey: dateKey,
      desc: nextDesc,
      hotelFrom: nextHotelFrom,
      hotelTo: nextHotelTo,
      hotelLink: nextHotelLink,
      inputPrice: nextPrice,
      pricingMode: nextMode,
      checkIn: nextCheckIn,
      checkOut: nextCheckOut,
    });
  };

  const extraRoutes: RouteStop[] = current.extraRoutes ?? [];

  // Prioritize places from the current day (Desde / Hasta / extra stops) in autocomplete
  const dayAwarePlaceSuggestions = (() => {
    const prioritized: string[] = [];
    const seen = new Set<string>();
    const add = (val: string) => {
      const clean = val.trim();
      if (!clean) return;
      const norm = normalizeText(clean);
      if (!seen.has(norm)) {
        seen.add(norm);
        prioritized.push(clean);
      }
    };
    add(displayedFrom);
    add(current.to);
    for (const r of extraRoutes) {
      add(r.from);
      add(r.to);
    }
    for (const p of placeSuggestions) {
      add(p);
    }
    return prioritized;
  })();

  const handleAddExtraRoute = () => {
    const lastStop = extraRoutes[extraRoutes.length - 1];
    const autoFrom = lastStop
      ? lastStop.to.trim() || lastStop.from.trim()
      : current.to.trim() || displayedFrom.trim();
    updateField('extraRoutes', [...extraRoutes, {from: autoFrom, to: ''}]);
  };

  const handleUpdateExtraRoute = (index: number, field: 'from' | 'to', value: string) => {
    const next = extraRoutes.map((stop, idx) =>
      idx === index ? {...stop, [field]: value} : stop,
    );
    updateField('extraRoutes', next);
  };

  const handleRemoveExtraRoute = (index: number) => {
    const next = extraRoutes.filter((_, idx) => idx !== index);
    updateField('extraRoutes', next.length > 0 ? next : undefined);
  };

  const extraTransports: TransportLeg[] = current.extraTransports ?? [];

  const handleScheduleChange = (
    depTimeKey: TimeField,
    arrDateKey: ArrivalDateField,
    arrTimeKey: TimeField,
    part: 'depTime' | 'arrDate' | 'arrTime' | 'toggleNextDay',
    rawValue: string,
  ) => {
    const curDep = current[depTimeKey] ?? '';
    const curArrDate = current[arrDateKey] ?? '';
    const curArrTime = current[arrTimeKey] ?? '';
    const nextDayKey = getNextDateKey(dateKey);

    if (part === 'depTime') {
      const val = rawValue.trim() || undefined;
      const patch: Partial<DayEntry> = {[depTimeKey]: val};
      if (val && curArrTime && !curArrDate && curArrTime < val) {
        patch[arrDateKey] = nextDayKey;
      }
      updateFields(patch);
    } else if (part === 'arrTime') {
      const val = rawValue.trim() || undefined;
      const patch: Partial<DayEntry> = {[arrTimeKey]: val};
      if (val && curDep && !curArrDate && val < curDep) {
        patch[arrDateKey] = nextDayKey;
      }
      updateFields(patch);
    } else if (part === 'arrDate') {
      const val = rawValue.trim();
      updateFields({
        [arrDateKey]: val && val > dateKey ? val : undefined,
      });
    } else if (part === 'toggleNextDay') {
      const isCrossDay = curArrDate > dateKey;
      updateFields({
        [arrDateKey]: isCrossDay ? undefined : nextDayKey,
      });
    }
  };

  const handleAddExtraTransport = () => {
    const newLeg: TransportLeg = {
      id: `leg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      category: 'publicTransport',
      desc: '',
      price: null,
      from: current.to.trim() || displayedFrom.trim() || undefined,
      to: undefined,
    };
    updateField('extraTransports', [...extraTransports, newLeg]);
  };

  const handleUpdateExtraTransport = (
    legId: string,
    patch: Partial<TransportLeg>,
  ) => {
    const next = extraTransports.map((leg) => {
      if (leg.id !== legId) return leg;
      const merged = {...leg, ...patch};
      if (
        patch.departureTime !== undefined &&
        merged.departureTime &&
        merged.arrivalTime &&
        !merged.arrivalDate &&
        merged.arrivalTime < merged.departureTime
      ) {
        merged.arrivalDate = getNextDateKey(dateKey);
      }
      if (
        patch.arrivalTime !== undefined &&
        merged.arrivalTime &&
        merged.departureTime &&
        !merged.arrivalDate &&
        merged.arrivalTime < merged.departureTime
      ) {
        merged.arrivalDate = getNextDateKey(dateKey);
      }
      return merged;
    });
    updateField('extraTransports', next);
  };

  const handleRemoveExtraTransport = (legId: string) => {
    const next = extraTransports.filter((leg) => leg.id !== legId);
    updateField('extraTransports', next.length > 0 ? next : undefined);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-editor-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full flex-col overflow-hidden bg-[#FAF9F5] shadow-2xl sm:max-w-xl sm:border-l sm:border-stone-200 dark:border-zinc-800 dark:bg-zinc-950"
      >
        {/* Sticky Top Header */}
        <div className="border-b border-stone-200 bg-white px-3.5 py-2 sm:px-5 sm:py-3 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-start justify-between gap-2.5 sm:gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={!prevKey}
                  onClick={() => prevKey && onChangeDay(prevKey)}
                  aria-label="Día anterior"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100 disabled:opacity-40 sm:h-8 sm:w-8 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  <ChevronLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
                <button
                  type="button"
                  disabled={!nextKey}
                  onClick={() => nextKey && onChangeDay(nextKey)}
                  aria-label="Día siguiente"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100 disabled:opacity-40 sm:h-8 sm:w-8 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
                <span className="ml-1 text-[11px] font-medium text-stone-500 sm:text-xs dark:text-zinc-400">
                  Agenda del día
                </span>
              </div>

              <h3
                id="day-editor-title"
                className="mt-1 font-display text-base font-semibold leading-tight capitalize text-stone-900 sm:mt-1.5 sm:text-xl dark:text-zinc-100"
              >
                {formatDateSpanish(dateKey)}
              </h3>

              {dayTrips.length > 0 && (
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs">
                  {dayTrips.map((t) => (
                    <span key={t.id} className={`font-semibold ${TRIP_COLOR_STYLES[t.color].text}`}>
                      {t.name} · {formatTripDuration(t.startDate, t.endDate)}
                    </span>
                  ))}
                </div>
              )}

              {stayInfo && (
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] sm:text-xs">
                  <span
                    className={`h-1.5 w-1.5 rounded-full shrink-0 ${STAY_COLOR_STYLES[stayInfo.colorKey].dot}`}
                    aria-hidden="true"
                  />
                  <span className={`font-semibold ${STAY_COLOR_STYLES[stayInfo.colorKey].text}`}>
                    Permanencia en {stayInfo.place} · Día {stayInfo.dayNumberInStay} de{' '}
                    {stayInfo.totalDaysInStay}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0 sm:gap-3">
              <div className="text-right">
                <span className="block text-[10px] font-medium text-stone-500 sm:text-[11px] dark:text-zinc-400">
                  Total del día
                </span>
                <span className="font-mono-num block text-base font-bold text-blue-700 sm:text-lg dark:text-blue-400">
                  {formatEurosStrict(dayTotal)}
                </span>
                {showBrl && (
                  <span className="font-mono-num block text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    {formatReaisStrict(eurToBrl(dayTotal, brlPerEur))}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar detalle del día"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 sm:h-9 sm:w-9 sm:rounded-xl dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Agenda Body */}
        <div className="flex-1 space-y-3.5 overflow-y-auto px-3.5 py-3.5 sm:space-y-4 sm:px-5 sm:py-5">
          {/* Quick Inline Note + Route */}
          <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <div>
              <label
                htmlFor="day-quick-note"
                className="block text-xs font-semibold text-stone-700 dark:text-zinc-300"
              >
                Título o anotación breve en la casilla
              </label>
              <AutoGrowTextarea
                id="day-quick-note"
                rows={1}
                value={current.quickNote}
                onChange={(val) => updateField('quickNote', val)}
                placeholder={autoQuickTitle || 'Ej. Llegada a Roma · Trastevere'}
                className="mt-1.5 w-full resize-y rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm leading-snug text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
              {!current.quickNote.trim() && autoQuickTitle && (
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-zinc-400">
                  <span>
                    En la casilla se muestra automáticamente:{' '}
                    <strong className="font-medium text-stone-700 dark:text-zinc-200">
                      {autoQuickTitle}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => updateField('quickNote', autoQuickTitle)}
                    className="font-semibold text-blue-700 underline underline-offset-2 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-200"
                  >
                    Editar título
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
              <div>
                <label
                  htmlFor="day-from"
                  className="block text-xs font-medium text-stone-600 dark:text-zinc-400"
                >
                  Desde
                </label>
                <div className="mt-1">
                  <AutocompleteInput
                    id="day-from"
                    value={displayedFrom}
                    suggestions={dayAwarePlaceSuggestions}
                    onChange={(val) => {
                      if (val === '') {
                        setUnlinkedForDay(dateKey);
                      }
                      updateField('from', val);
                    }}
                    placeholder="Ciudad o lugar de salida"
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>
              </div>
              <div className="hidden pb-2.5 text-stone-400 sm:block dark:text-zinc-500">
                <ArrowRight className="h-4 w-4" />
              </div>
              <div>
                <label
                  htmlFor="day-to"
                  className="block text-xs font-medium text-stone-600 dark:text-zinc-400"
                >
                  Hasta (siguiente destino)
                </label>
                <div className="mt-1">
                  <AutocompleteInput
                    id="day-to"
                    value={current.to}
                    suggestions={dayAwarePlaceSuggestions}
                    onChange={(val) => updateField('to', val)}
                    placeholder={
                      displayedFrom
                        ? `Siguiente sitio desde ${displayedFrom}`
                        : 'Ciudad o lugar de destino'
                    }
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>
              </div>
            </div>

            {extraRoutes.map((stop, idx) => (
              <div
                key={`extra-stop-${idx}`}
                className="grid grid-cols-1 gap-2 border-t border-stone-100 pt-2.5 sm:grid-cols-[1fr_auto_1fr_auto] sm:items-end dark:border-zinc-800"
              >
                <div>
                  <label
                    htmlFor={`extra-from-${idx}`}
                    className="block text-[11px] font-medium text-stone-500 dark:text-zinc-400"
                  >
                    Sitio {idx + 2} · Desde
                  </label>
                  <div className="mt-1">
                    <AutocompleteInput
                      id={`extra-from-${idx}`}
                      value={stop.from}
                      suggestions={dayAwarePlaceSuggestions}
                      onChange={(val) => handleUpdateExtraRoute(idx, 'from', val)}
                      placeholder="Desde"
                      className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                  </div>
                </div>
                <div className="hidden pb-2 text-stone-400 sm:block dark:text-zinc-500">
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
                <div>
                  <label
                    htmlFor={`extra-to-${idx}`}
                    className="block text-[11px] font-medium text-stone-500 dark:text-zinc-400"
                  >
                    Hasta
                  </label>
                  <div className="mt-1">
                    <AutocompleteInput
                      id={`extra-to-${idx}`}
                      value={stop.to}
                      suggestions={dayAwarePlaceSuggestions}
                      onChange={(val) => handleUpdateExtraRoute(idx, 'to', val)}
                      placeholder="Hasta"
                      className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveExtraRoute(idx)}
                  aria-label="Quitar este sitio"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-500 hover:bg-stone-100 hover:text-stone-800 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                onClick={handleAddExtraRoute}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Añadir otro sitio (desde → hasta)</span>
              </button>
            </div>

            {isAutoLinked && previousDestination && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-blue-700 dark:text-blue-400">
                <span>
                  Enlazado automáticamente desde el{' '}
                  {formatShortDateSpanish(previousDestination.fromDate)} (
                  {previousDestination.destination})
                </span>
                <button
                  type="button"
                  onClick={() => setUnlinkedForDay(dateKey)}
                  className="font-medium underline underline-offset-2 hover:text-blue-900 dark:hover:text-blue-200"
                >
                  Quitar enlace
                </button>
              </div>
            )}
          </div>

          {/* Incoming overnight arrivals or in-transit legs */}
          {(incomingArrivals.length > 0 || inTransitTransports.length > 0) && (
            <div className="space-y-2 rounded-2xl border border-blue-200 bg-blue-50/75 p-4 dark:border-blue-900/70 dark:bg-blue-950/35">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-950 dark:text-blue-100">
                <Clock className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
                <span>Llegadas y trayectos que continúan hoy</span>
              </div>

              {incomingArrivals.map((ev) => (
                <div
                  key={`modal-in-${ev.id}`}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-blue-200/80 bg-white/90 px-3 py-2 text-xs dark:border-blue-900/60 dark:bg-zinc-900/90"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5 font-semibold text-stone-900 dark:text-zinc-100">
                      <TransportLegIcon category={ev.category} />
                      <span>
                        {ev.categoryLabel}
                        {ev.desc && ev.desc !== ev.categoryLabel ? `: ${ev.desc}` : ''}
                      </span>
                      {(ev.from || ev.to) && (
                        <span className="text-blue-700 dark:text-blue-400">
                          · {ev.from || '?'} → {ev.to || '?'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-stone-600 dark:text-zinc-300">
                      Salió el {formatShortDateSpanish(ev.departureDate)}
                      {ev.departureTime ? ` a las ${ev.departureTime}` : ''} →{' '}
                      <strong className="font-semibold text-blue-800 dark:text-blue-300">
                        Llega hoy{ev.arrivalTime ? ` a las ${ev.arrivalTime}` : ''}
                      </strong>
                      {ev.durationLabel ? ` (${ev.durationLabel})` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {ev.to &&
                      current.from.trim().toLowerCase() !== ev.to.trim().toLowerCase() && (
                        <button
                          type="button"
                          onClick={() => updateField('from', ev.to)}
                          className="rounded-lg border border-blue-300 bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200"
                        >
                          Salir hoy desde {ev.to}
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => onChangeDay(ev.departureDate)}
                      className="text-[11px] font-semibold text-blue-700 underline underline-offset-2 hover:text-blue-900 dark:text-blue-400"
                    >
                      Ver {formatDayMonthSpanish(ev.departureDate)}
                    </button>
                  </div>
                </div>
              ))}

              {inTransitTransports.map((ev) => (
                <div
                  key={`modal-tr-${ev.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200/70 bg-white/80 px-3 py-2 text-xs dark:border-blue-900/50 dark:bg-zinc-900/80"
                >
                  <div className="flex items-center gap-1.5 text-stone-800 dark:text-zinc-200">
                    <TransportLegIcon category={ev.category} />
                    <span>
                      En tránsito ({ev.desc}) · Salió {formatDayMonthSpanish(ev.departureDate)} → Llega{' '}
                      {formatShortDateSpanish(ev.arrivalDate)}
                      {ev.arrivalTime ? ` a las ${ev.arrivalTime}` : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeDay(ev.departureDate)}
                    className="text-[11px] font-semibold text-blue-700 underline underline-offset-2 dark:text-blue-400"
                  >
                    Ver salida
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* People, Travelers & Price Entry Mode Bar */}
          <div className="space-y-3 rounded-2xl border border-stone-200 bg-white px-4 py-3.5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-800 dark:text-zinc-200">
                  <Users className="h-3.5 w-3.5 text-stone-500 dark:text-zinc-400" />
                  <span>Personas este día</span>
                </span>
                <div className="flex items-center rounded-lg border border-stone-200 bg-stone-50 dark:border-zinc-700 dark:bg-zinc-950">
                  <button
                    type="button"
                    disabled={effectivePeople <= 1}
                    onClick={() => updateField('peopleCount', Math.max(1, effectivePeople - 1))}
                    aria-label="Restar una persona este día"
                    className="inline-flex h-7 w-7 items-center justify-center text-stone-700 hover:bg-stone-200/70 disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono-num min-w-[24px] text-center text-xs font-bold text-stone-900 dark:text-zinc-100">
                    {effectivePeople}
                  </span>
                  <button
                    type="button"
                    disabled={effectivePeople >= 99}
                    onClick={() => updateField('peopleCount', Math.min(99, effectivePeople + 1))}
                    aria-label="Sumar una persona este día"
                    className="inline-flex h-7 w-7 items-center justify-center text-stone-700 hover:bg-stone-200/70 disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                {(current.peopleCount !== undefined || current.travelers !== undefined) && (
                  <button
                    type="button"
                    onClick={handleResetDayTravelers}
                    className="text-[11px] font-medium text-blue-700 underline underline-offset-2 dark:text-blue-400"
                  >
                    Restaurar del viaje
                  </button>
                )}
              </div>

            </div>

            {/* Traveler names on this day */}
            <div className="space-y-2 border-t border-stone-100 pt-2.5 dark:border-zinc-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-stone-700 dark:text-zinc-300">
                  Viajantes en este día
                  {effectiveTravelers.length > 0 && ` (${effectiveTravelers.length})`}
                </span>
                {previousDayWithTravelers &&
                  previousDayWithTravelers.travelers.join('|') !== effectiveTravelers.join('|') && (
                    <button
                      type="button"
                      onClick={() =>
                        updateFields({
                          travelers: previousDayWithTravelers.travelers,
                          peopleCount: previousDayWithTravelers.peopleCount,
                        })
                      }
                      className="text-[11px] font-semibold text-blue-700 underline underline-offset-2 hover:text-blue-900 dark:text-blue-400"
                    >
                      Repetir del {formatShortDateSpanish(previousDayWithTravelers.dateKey)} (
                      {previousDayWithTravelers.peopleCount} p.)
                    </button>
                  )}
              </div>

              {effectiveTravelers.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {effectiveTravelers.map((name) => {
                    const isBase = tripBaseTravelers.some(
                      (b) => b.toLowerCase() === name.toLowerCase(),
                    );
                    return (
                      <span
                        key={name}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium ${
                          isBase || tripBaseTravelers.length === 0
                            ? 'border-stone-200 bg-stone-50 text-stone-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200'
                        }`}
                      >
                        <span>{name}</span>
                        {!isBase && tripBaseTravelers.length > 0 && (
                          <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                            +
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveTravelerForDay(name)}
                          aria-label={`Quitar a ${name} de este día`}
                          className="ml-0.5 rounded p-0.5 text-stone-400 hover:bg-stone-200/70 hover:text-stone-800 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <AutocompleteInput
                    id="day-add-traveler"
                    value={newTravelerInput}
                    suggestions={travelerSuggestions.filter(
                      (s) => !effectiveTravelers.some((t) => t.toLowerCase() === s.toLowerCase()),
                    )}
                    onChange={setNewTravelerInput}
                    onSubmit={() => handleAddTravelersForDay(newTravelerInput)}
                    placeholder="Añadir viajante este día (ej. Marta)..."
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs text-stone-900 caret-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:bg-white focus:text-stone-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:caret-zinc-100 dark:placeholder:text-zinc-500 dark:focus:bg-zinc-900 dark:focus:text-zinc-100"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleAddTravelersForDay(newTravelerInput)}
                  disabled={!newTravelerInput.trim()}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-40 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Añadir</span>
                </button>
              </div>

              {showUnnamedJoinPrompt && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-[11px] text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                  <span>¿Se apunta como persona nueva además de las {effectivePeople} iniciales?</span>
                  <button
                    type="button"
                    onClick={() => {
                      updateField('peopleCount', Math.min(99, effectivePeople + 1));
                      setShowUnnamedJoinPrompt(false);
                    }}
                    className="font-semibold underline underline-offset-2"
                  >
                    Subir a {effectivePeople + 1} pax
                  </button>
                </div>
              )}

              {activeTrip &&
                dateKey < activeTrip.endDate &&
                (current.travelers !== undefined || current.peopleCount !== undefined) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        onApplyTravelersToRange(
                          dateKey,
                          activeTrip.endDate,
                          effectiveTravelers,
                          effectivePeople,
                        );
                        setAppliedRangeFeedback(true);
                      }}
                      className="font-semibold text-blue-700 underline underline-offset-2 hover:text-blue-900 dark:text-blue-400"
                    >
                      Aplicar estos {effectivePeople} viajantes hasta fin del viaje (
                      {formatShortDateSpanish(activeTrip.endDate)})
                    </button>
                    {appliedRangeFeedback && (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                        <Check className="h-3 w-3" />
                        Aplicado
                      </span>
                    )}
                  </div>
                )}
            </div>
          </div>

          {/* Expense Categories — Clean Dropdown Selector + Active Category Form */}
          {(() => {
            const isRowFilled = (row: (typeof EXPENSE_ROWS)[number]) => {
              const isHotel = row.descKey === 'hotelDesc';
              const hasDesc = Boolean(current[row.descKey]?.trim());
              const price = isHotel ? displayedHotelInputPrice : current[row.priceKey];
              const hasPrice = price !== null && price > 0;
              const hasPlaces = Boolean(
                (current[row.fromKey] ?? '').trim() || (current[row.toKey] ?? '').trim(),
              );
              const hasLink = Boolean((current[row.linkKey] ?? '').trim());
              const hasTime = Boolean(
                (row.depTimeKey && current[row.depTimeKey]) ||
                  (row.arrTimeKey && current[row.arrTimeKey]),
              );
              return hasDesc || hasPrice || hasPlaces || hasLink || hasTime;
            };

            const filledRows = EXPENSE_ROWS.filter(isRowFilled);
            const activeRow =
              EXPENSE_ROWS.find((r) => r.descKey === selectedCategoryKey) ?? EXPENSE_ROWS[0];

            const handleClearSingleCategory = (row: (typeof EXPENSE_ROWS)[number]) => {
              if (row.descKey === 'hotelDesc') {
                syncHotelStay({
                  desc: '',
                  hotelFrom: '',
                  hotelTo: '',
                  hotelLink: '',
                  inputPrice: null,
                });
                return;
              }
              const patch: Partial<DayEntry> = {
                [row.descKey]: '',
                [row.priceKey]: null,
                [row.fromKey]: undefined,
                [row.toKey]: undefined,
                [row.linkKey]: undefined,
              };
              if (row.depTimeKey) patch[row.depTimeKey] = undefined;
              if (row.arrDateKey) patch[row.arrDateKey] = undefined;
              if (row.arrTimeKey) patch[row.arrTimeKey] = undefined;
              updateFields(patch);
            };

            const row = activeRow;
            const isHotelRow = row.descKey === 'hotelDesc';
            const descVal = current[row.descKey];
            const storedPriceVal = isHotelRow ? displayedHotelInputPrice : current[row.priceKey];
            const displayedInputVal = storedPriceVal;
            const fromVal = current[row.fromKey] ?? '';
            const toVal = current[row.toKey] ?? '';
            const linkVal = current[row.linkKey] ?? '';
            const safeLinkHref = normalizeSafeExternalUrl(linkVal);
            const activeIsFilled = isRowFilled(row);

            return (
              <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-3.5 sm:p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="day-category-select"
                      className="block text-xs font-semibold text-stone-800 dark:text-zinc-200"
                    >
                      Elegir categoría de gasto
                    </label>
                    <span className="text-[11px] text-stone-500 dark:text-zinc-400">
                      {filledRows.length === 0
                        ? 'Sin gastos aún'
                        : filledRows.length === 1
                          ? '1 categoría anotada'
                          : `${filledRows.length} categorías anotadas`}
                    </span>
                  </div>

                  <div className="relative mt-1.5">
                    <select
                      id="day-category-select"
                      value={selectedCategoryKey}
                      onChange={(e) => setSelectedCategoryKey(e.target.value as DescField)}
                      aria-label="Seleccionar categoría de gasto"
                      className="w-full appearance-none rounded-xl border border-stone-300 bg-stone-50 px-3 py-2.5 pr-9 text-sm font-semibold text-stone-900 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-900"
                    >
                      {EXPENSE_ROWS.map((opt) => {
                        const isOptHotel = opt.descKey === 'hotelDesc';
                        const optPrice = isOptHotel
                          ? current.hotelPrice
                          : current[opt.priceKey];
                        const optFilled = isRowFilled(opt);
                        const suffix =
                          optPrice !== null && optPrice > 0
                            ? ` · ${formatEurosStrict(optPrice)}${isOptHotel ? '/noche' : ''}`
                            : optFilled
                              ? ' ✓'
                              : '';
                        return (
                          <option key={opt.descKey} value={opt.descKey}>
                            {opt.label}
                            {suffix}
                          </option>
                        );
                      })}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500 dark:text-zinc-400"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                {/* Single Selected Category Form */}
                <div key={row.descKey} className="border-t border-stone-200 pt-3 dark:border-zinc-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor={`desc-${row.descKey}`}
                      className="text-xs font-semibold text-stone-800 dark:text-zinc-200"
                    >
                      {row.label}
                    </label>

                    <div className="flex items-center gap-2.5">
                      {isHotelRow ? (
                        current.hotelPrice !== null &&
                        current.hotelPrice > 0 && (
                          <span className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">
                            {formatEurosStrict(current.hotelPrice)} / noche
                          </span>
                        )
                      ) : (
                        storedPriceVal !== null &&
                        storedPriceVal > 0 && (
                          <span className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">
                            {formatEurosStrict(storedPriceVal)}
                          </span>
                        )
                      )}

                      {activeIsFilled && (
                        <button
                          type="button"
                          onClick={() => handleClearSingleCategory(row)}
                          className="text-[11px] font-medium text-red-700 hover:underline dark:text-red-400"
                        >
                          Limpiar
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_188px] sm:items-start">
                    <AutocompleteInput
                      id={`desc-${row.descKey}`}
                      value={descVal}
                      multiline
                      suggestions={conceptSuggestionsMap[row.descKey]}
                      onChange={(val) => {
                        if (isHotelRow) {
                          syncHotelStay({desc: val});
                        } else {
                          updateField(row.descKey, val);
                        }
                      }}
                      placeholder={row.placeholder}
                      className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                    />
                    {(() => {
                      const activeCurrency = inputCurrencies[row.priceKey] ?? 'EUR';
                      const isBrlMode = activeCurrency === 'BRL';
                      const brlDraftVal =
                        brlDrafts[row.priceKey] ??
                        (displayedInputVal !== null && displayedInputVal > 0
                          ? String(eurToBrl(displayedInputVal, brlPerEur))
                          : '');

                      const switchCurrency = (nextCurr: 'EUR' | 'BRL') => {
                        setInputCurrencies((prev) => ({...prev, [row.priceKey]: nextCurr}));
                        if (nextCurr === 'BRL') {
                          setBrlDrafts((prev) => ({
                            ...prev,
                            [row.priceKey]:
                              displayedInputVal !== null && displayedInputVal > 0
                                ? String(eurToBrl(displayedInputVal, brlPerEur))
                                : '',
                          }));
                        }
                      };

                      return (
                        <div>
                          <div className="flex items-stretch gap-1">
                            <div
                              role="group"
                              aria-label={`Moneda para ${row.label}`}
                              className="inline-flex shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-100 p-0.5 dark:border-zinc-700 dark:bg-zinc-950"
                            >
                              <button
                                type="button"
                                onClick={() => switchCurrency('EUR')}
                                className={`rounded-lg px-2 py-1 text-[11px] font-bold transition-colors ${
                                  !isBrlMode
                                    ? 'bg-white text-stone-900 shadow-2xs dark:bg-zinc-800 dark:text-zinc-100'
                                    : 'text-stone-500 hover:text-stone-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                                }`}
                              >
                                €
                              </button>
                              <button
                                type="button"
                                onClick={() => switchCurrency('BRL')}
                                className={`rounded-lg px-1.5 py-1 text-[11px] font-bold transition-colors ${
                                  isBrlMode
                                    ? 'bg-emerald-700 text-white shadow-2xs dark:bg-emerald-600'
                                    : 'text-stone-500 hover:text-stone-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                                }`}
                              >
                                R$
                              </button>
                            </div>

                            <div className="relative min-w-0 flex-1">
                              <input
                                id={`price-${row.priceKey}`}
                                type="number"
                                min="0"
                                step="0.01"
                                inputMode="decimal"
                                value={
                                  isBrlMode
                                    ? brlDraftVal
                                    : displayedInputVal === null
                                      ? ''
                                      : String(displayedInputVal)
                                }
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  if (isBrlMode) {
                                    setBrlDrafts((prev) => ({...prev, [row.priceKey]: raw}));
                                    if (raw.trim() === '') {
                                      if (isHotelRow) syncHotelStay({inputPrice: null});
                                      else updateField(row.priceKey, null);
                                      return;
                                    }
                                    const parsedBrl = Number(raw.replace(',', '.'));
                                    if (Number.isFinite(parsedBrl) && parsedBrl >= 0) {
                                      const eurVal = brlToEur(parsedBrl, brlPerEur);
                                      if (isHotelRow) syncHotelStay({inputPrice: eurVal});
                                      else updateField(row.priceKey, eurVal);
                                    }
                                  } else if (isHotelRow) {
                                    if (raw.trim() === '') {
                                      syncHotelStay({inputPrice: null});
                                      return;
                                    }
                                    const parsed = Number(raw.replace(',', '.'));
                                    if (Number.isFinite(parsed) && parsed >= 0) {
                                      syncHotelStay({inputPrice: Math.round(parsed * 100) / 100});
                                    }
                                  } else {
                                    handlePriceInput(row.priceKey, raw);
                                  }
                                }}
                                placeholder="0,00"
                                aria-label={`Precio de ${row.label} en ${isBrlMode ? 'reales' : 'euros'}`}
                                className="font-mono-num w-full rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 pr-8 text-right text-sm font-medium text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                              />
                              <span
                                className={`pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-semibold ${
                                  isBrlMode
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-stone-500 dark:text-zinc-400'
                                }`}
                              >
                                {isBrlMode ? 'R$' : '€'}
                              </span>
                            </div>
                          </div>

                          {displayedInputVal !== null && displayedInputVal > 0 && (
                            <p className="font-mono-num mt-1 text-right text-[10px] font-medium text-stone-500 dark:text-zinc-400">
                              {isBrlMode
                                ? `= ${formatEurosStrict(displayedInputVal)} (1 € = ${brlPerEur.toFixed(2).replace('.', ',')} R$)`
                                : showBrl
                                  ? `≈ ${formatReaisStrict(eurToBrl(displayedInputVal, brlPerEur))}`
                                  : null}
                            </p>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Smart Stay / Site Separation Selector + Per-item Desde / Hasta */}
                  {isTransitionDay && (() => {
                    const outNorm = normalizePlaceKey(stayOutgoingPlace);
                    const arrNorm = normalizePlaceKey(dayArrivalPlace);
                    const fromNorm = normalizePlaceKey(fromVal);
                    const toNorm = normalizePlaceKey(toVal);
                    const isOutgoingSelected =
                      fromNorm === outNorm && (!toNorm || toNorm === outNorm);
                    const isTransitSelected = fromNorm === outNorm && toNorm === arrNorm;
                    const isArrivalSelected =
                      (toNorm === arrNorm && (!fromNorm || fromNorm === arrNorm)) ||
                      (fromNorm === arrNorm && !toNorm);
                    const isDefaultArrival = !fromNorm && !toNorm;
                    const isTransportCat = Boolean(row.depTimeKey);

                    const applySiteChoice = (nextFrom: string, nextTo: string) => {
                      if (isHotelRow) {
                        syncHotelStay({hotelFrom: nextFrom, hotelTo: nextTo});
                      } else {
                        updateFields({
                          [row.fromKey]: nextFrom.trim() ? nextFrom : undefined,
                          [row.toKey]: nextTo.trim() ? nextTo : undefined,
                        } as Partial<DayEntry>);
                      }
                    };

                    return (
                      <div className="mt-2.5 rounded-xl border border-blue-200/80 bg-blue-50/50 p-2.5 dark:border-blue-900/60 dark:bg-blue-950/25">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[11px] font-semibold text-blue-950 dark:text-blue-200">
                            ¿A qué sitio va este gasto?
                          </span>
                          {isDefaultArrival && (
                            <span className="text-[10px] text-stone-600 dark:text-zinc-400">
                              Por defecto: {dayArrivalPlace}
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => applySiteChoice(stayOutgoingPlace, '')}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                              isOutgoingSelected
                                ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-600'
                                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800'
                            }`}
                          >
                            En {stayOutgoingPlace}
                          </button>

                          {isTransportCat && (
                            <button
                              type="button"
                              onClick={() => applySiteChoice(stayOutgoingPlace, dayArrivalPlace)}
                              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                isTransitSelected
                                  ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-600'
                                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800'
                              }`}
                            >
                              {stayOutgoingPlace} → {dayArrivalPlace}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => applySiteChoice('', dayArrivalPlace)}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                              isArrivalSelected || isDefaultArrival
                                ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-600'
                                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800'
                            }`}
                          >
                            En {dayArrivalPlace}
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Per-item Desde / Hasta place inputs */}
                  <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
                    <AutocompleteInput
                      id={`from-${row.fromKey}`}
                      value={fromVal}
                      suggestions={dayAwarePlaceSuggestions}
                      onChange={(val) => {
                        if (isHotelRow) {
                          syncHotelStay({hotelFrom: val});
                        } else {
                          updateField(row.fromKey, val);
                        }
                      }}
                      placeholder={
                        !isTransitionDay && defaultDaySite
                          ? `Sitio (auto: ${defaultDaySite})`
                          : 'Desde (sitio)'
                      }
                      className="w-full rounded-lg border border-stone-200/90 bg-stone-50/70 px-2.5 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700/90 dark:bg-zinc-950/70 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                    />
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-stone-400 dark:text-zinc-500" />
                    <AutocompleteInput
                      id={`to-${row.toKey}`}
                      value={toVal}
                      suggestions={dayAwarePlaceSuggestions}
                      onChange={(val) => {
                        if (isHotelRow) {
                          syncHotelStay({hotelTo: val});
                        } else {
                          updateField(row.toKey, val);
                        }
                      }}
                      placeholder="Hasta (sitio)"
                      className="w-full rounded-lg border border-stone-200/90 bg-stone-50/70 px-2.5 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700/90 dark:bg-zinc-950/70 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                    />
                  </div>

                  {/* Booking / Flight / Ticket External Link */}
                  <div className="mt-2">
                    <div className="flex items-center gap-1.5">
                      <div className="relative flex-1">
                        <Link2
                          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400 dark:text-zinc-500"
                          aria-hidden="true"
                        />
                        <input
                          id={`link-${row.linkKey}`}
                          type="url"
                          inputMode="url"
                          value={linkVal}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (isHotelRow) {
                              syncHotelStay({hotelLink: val});
                            } else {
                              updateField(row.linkKey, val.trim() ? val : undefined);
                            }
                          }}
                          placeholder="Enlace de reserva, billete o web (https://...)"
                          aria-label={`Enlace de ${row.label}`}
                          className="w-full rounded-lg border border-stone-200/90 bg-stone-50/70 py-1.5 pl-8 pr-2.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700/90 dark:bg-zinc-950/70 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                        />
                      </div>
                      {safeLinkHref && (
                        <a
                          href={safeLinkHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 transition-colors hover:bg-blue-100 dark:border-blue-900/70 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950/70"
                        >
                          <span>Abrir</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    {linkVal.trim() && !safeLinkHref && (
                      <p className="mt-1 text-[10px] text-amber-700 dark:text-amber-400">
                        Introduce una URL válida (ej. https://... o booking.com/...)
                      </p>
                    )}
                  </div>

                  {/* Departure / Arrival Schedule for Transport Rows */}
                  {row.depTimeKey && row.arrDateKey && row.arrTimeKey && (() => {
                    const depKey = row.depTimeKey;
                    const arrDateKey = row.arrDateKey;
                    const arrTimeKey = row.arrTimeKey;
                    const depTimeVal = current[depKey] ?? '';
                    const arrDateVal = current[arrDateKey] ?? '';
                    const arrTimeVal = current[arrTimeKey] ?? '';
                    const timing = computeTransportTiming(
                      dateKey,
                      depTimeVal || undefined,
                      arrDateVal || undefined,
                      arrTimeVal || undefined,
                    );
                    const crossesDay = timing.crossesDay;

                    return (
                      <div className="mt-2.5 rounded-xl border border-stone-200/80 bg-stone-50/75 px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/60">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600 dark:text-zinc-400">
                            <Clock className="h-3 w-3" />
                            <span>Horario (salida y llegada)</span>
                          </span>
                          {timing.scheduleLabel && (
                            <span
                              className={`text-[11px] font-semibold ${
                                crossesDay
                                  ? 'text-blue-700 dark:text-blue-400'
                                  : 'text-stone-700 dark:text-zinc-300'
                              }`}
                            >
                              {crossesDay ? `Pasa de día: ${timing.scheduleLabel}` : timing.scheduleLabel}
                            </span>
                          )}
                        </div>

                        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1.35fr_1fr]">
                          <div>
                            <label
                              htmlFor={`dep-${depKey}`}
                              className="block text-[10px] font-medium text-stone-500 dark:text-zinc-400"
                            >
                              Hora salida ({formatDayMonthSpanish(dateKey)})
                            </label>
                            <input
                              id={`dep-${depKey}`}
                              type="time"
                              value={depTimeVal}
                              onChange={(e) =>
                                handleScheduleChange(
                                  depKey,
                                  arrDateKey,
                                  arrTimeKey,
                                  'depTime',
                                  e.target.value,
                                )
                              }
                              className="font-mono-num mt-0.5 w-full rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-medium text-stone-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                            />
                          </div>

                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <label
                                htmlFor={`arrdate-${arrDateKey}`}
                                className="block text-[10px] font-medium text-stone-500 dark:text-zinc-400"
                              >
                                Día llegada
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  handleScheduleChange(
                                    depKey,
                                    arrDateKey,
                                    arrTimeKey,
                                    'toggleNextDay',
                                    '',
                                  )
                                }
                                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                                  crossesDay
                                    ? 'bg-blue-700 text-white dark:bg-blue-600'
                                    : 'bg-stone-200/80 text-stone-700 hover:bg-stone-300 dark:bg-zinc-800 dark:text-zinc-300'
                                }`}
                              >
                                {crossesDay ? `+${timing.daysDelta}d` : '+1 día'}
                              </button>
                            </div>
                            <input
                              id={`arrdate-${arrDateKey}`}
                              type="date"
                              min={dateKey}
                              max="2028-01-10"
                              value={timing.effectiveArrivalDate}
                              onChange={(e) =>
                                handleScheduleChange(
                                  depKey,
                                  arrDateKey,
                                  arrTimeKey,
                                  'arrDate',
                                  e.target.value,
                                )
                              }
                              className="font-mono-num mt-0.5 w-full rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-medium text-stone-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                            />
                          </div>

                          <div className="col-span-2 sm:col-span-1">
                            <label
                              htmlFor={`arr-${arrTimeKey}`}
                              className="block text-[10px] font-medium text-stone-500 dark:text-zinc-400"
                            >
                              Hora llegada ({formatDayMonthSpanish(timing.effectiveArrivalDate)})
                            </label>
                            <input
                              id={`arr-${arrTimeKey}`}
                              type="time"
                              value={arrTimeVal}
                              onChange={(e) =>
                                handleScheduleChange(
                                  depKey,
                                  arrDateKey,
                                  arrTimeKey,
                                  'arrTime',
                                  e.target.value,
                                )
                              }
                              className="font-mono-num mt-0.5 w-full rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-medium text-stone-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Hotel automatic Desde / Hasta stay dates */}
                  {isHotelRow && (
                    <div className="mt-3 rounded-xl border border-stone-200/80 bg-stone-50/80 p-3 dark:border-zinc-800 dark:bg-zinc-950/60">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="hotel-checkin"
                            className="block text-[11px] font-medium text-stone-600 dark:text-zinc-400"
                          >
                            Entrada (desde)
                          </label>
                          <input
                            id="hotel-checkin"
                            type="date"
                            min="2026-12-01"
                            max="2027-12-31"
                            value={hotelCheckIn}
                            onChange={(e) => {
                              const nextIn = e.target.value;
                              if (!nextIn) return;
                              const nextOut =
                                hotelCheckOut <= nextIn ? getNextDateKey(nextIn) : hotelCheckOut;
                              syncHotelStay({checkIn: nextIn, checkOut: nextOut});
                            }}
                            className="font-mono-num mt-1 w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="hotel-checkout"
                            className="block text-[11px] font-medium text-stone-600 dark:text-zinc-400"
                          >
                            Salida (hasta)
                          </label>
                          <input
                            id="hotel-checkout"
                            type="date"
                            min={hotelCheckIn}
                            max="2028-01-01"
                            value={hotelCheckOut}
                            onChange={(e) => {
                              const nextOut = e.target.value;
                              if (!nextOut) return;
                              syncHotelStay({checkOut: nextOut});
                            }}
                            className="font-mono-num mt-1 w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                          />
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-[11px] text-stone-600 dark:text-zinc-400">
                          <span className="font-semibold text-stone-800 dark:text-zinc-200">
                            {hotelNightsCount === 1 ? '1 noche' : `${hotelNightsCount} noches`}
                          </span>
                          <span>·</span>
                          <span>
                            {hotelNightsCount > 1
                              ? `${formatShortDateSpanish(hotelCheckIn)} – ${formatShortDateSpanish(getPrevDateKey(hotelCheckOut))}`
                              : formatShortDateSpanish(hotelCheckIn)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (hotelNightsCount <= 1) return;
                              const prevOut = getPrevDateKey(hotelCheckOut);
                              syncHotelStay({checkOut: prevOut});
                            }}
                            disabled={hotelNightsCount <= 1}
                            aria-label="Restar una noche"
                            className="inline-flex h-7 items-center rounded-md border border-stone-200 bg-white px-2 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                          >
                            -1 noche
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const nextOut = getNextDateKey(hotelCheckOut);
                              if (nextOut <= '2028-01-01') {
                                syncHotelStay({checkOut: nextOut});
                              }
                            }}
                            aria-label="Sumar una noche"
                            className="inline-flex h-7 items-center rounded-md border border-stone-200 bg-white px-2 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                          >
                            +1 noche
                          </button>
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/70 pt-2 dark:border-zinc-800">
                        <div className="flex items-center rounded-lg border border-stone-200 bg-white p-0.5 dark:border-zinc-700 dark:bg-zinc-900">
                          <button
                            type="button"
                            onClick={() => syncHotelStay({pricingMode: 'total'})}
                            className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                              hotelPricingMode === 'total'
                                ? 'bg-stone-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                                : 'text-stone-600 dark:text-zinc-400'
                            }`}
                          >
                            Total estancia
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              syncHotelStay({
                                pricingMode: 'per_night',
                                inputPrice: current.hotelPrice,
                              })
                            }
                            className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                              hotelPricingMode === 'per_night'
                                ? 'bg-stone-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                                : 'text-stone-600 dark:text-zinc-400'
                            }`}
                          >
                            Por noche
                          </button>
                        </div>

                        {hotelGroupTotal !== null && hotelGroupTotal > 0 && (
                          <span className="font-mono-num text-[11px] font-semibold text-stone-800 dark:text-zinc-200">
                            Total alojamiento: {formatEurosStrict(hotelGroupTotal)}
                            {showBrl && (
                              <span className="ml-1.5 text-emerald-700 dark:text-emerald-400">
                                ({formatReaisStrict(eurToBrl(hotelGroupTotal, brlPerEur))})
                              </span>
                            )}
                          </span>
                        )}
                      </div>

                      {activeTrip &&
                        activeTrip.endDate > activeTrip.startDate &&
                        (hotelCheckIn !== activeTrip.startDate ||
                          hotelCheckOut !== activeTrip.endDate) && (
                          <button
                            type="button"
                            onClick={() =>
                              syncHotelStay({
                                checkIn: activeTrip.startDate,
                                checkOut: activeTrip.endDate,
                              })
                            }
                            className="mt-2 text-[11px] font-semibold text-blue-700 underline underline-offset-2 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-200"
                          >
                            Aplicar fechas del viaje ({formatShortDateSpanish(activeTrip.startDate)} –{' '}
                            {formatShortDateSpanish(activeTrip.endDate)})
                          </button>
                        )}
                    </div>
                  )}
                </div>

                {/* Compact list of categories already filled on this day */}
                {filledRows.length > 0 && (() => {
                  const siteTotalsMap = new Map<string, {label: string; total: number}>();
                  const addToSiteTotal = (
                    amount: number | null,
                    fromPlace?: string,
                    toPlace?: string,
                  ) => {
                    if (amount === null || amount <= 0) return;
                    const resolved = resolveExpenseSiteLabel(
                      fromPlace,
                      toPlace,
                      defaultDaySite || 'Sin sitio asignado',
                    );
                    const norm = normalizePlaceKey(resolved);
                    const prev = siteTotalsMap.get(norm);
                    if (prev) {
                      prev.total = Math.round((prev.total + amount) * 100) / 100;
                    } else {
                      siteTotalsMap.set(norm, {label: resolved, total: amount});
                    }
                  };

                  for (const item of filledRows) {
                    const price = item.descKey === 'hotelDesc' ? current.hotelPrice : current[item.priceKey];
                    addToSiteTotal(price, current[item.fromKey], current[item.toKey]);
                  }
                  for (const leg of extraTransports) {
                    addToSiteTotal(leg.price, leg.from, leg.to);
                  }
                  const siteBreakdown = Array.from(siteTotalsMap.values());

                  return (
                    <div className="border-t border-stone-200 pt-3 dark:border-zinc-800">
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold text-stone-500 dark:text-zinc-400">
                          Anotado en este día (pulsa para editar)
                        </p>
                        {(siteBreakdown.length > 1 || isTransitionDay) && siteBreakdown.length > 0 && (
                          <p className="font-mono-num text-[11px] font-medium text-blue-700 dark:text-blue-400">
                            {siteBreakdown
                              .map((s) => `${s.label} ${formatEurosStrict(s.total)}`)
                              .join(' · ')}
                          </p>
                        )}
                      </div>
                      <div className="divide-y divide-stone-100 rounded-xl border border-stone-200/90 bg-stone-50/70 dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950/60">
                        {filledRows.map((item) => {
                          const isItemHotel = item.descKey === 'hotelDesc';
                          const itemPrice = isItemHotel
                            ? current.hotelPrice
                            : current[item.priceKey];
                          const itemDesc = current[item.descKey].trim();
                          const itemFrom = (current[item.fromKey] ?? '').trim();
                          const itemTo = (current[item.toKey] ?? '').trim();
                          const resolvedSite = resolveExpenseSiteLabel(
                            itemFrom,
                            itemTo,
                            defaultDaySite,
                          );
                          const routeTxt =
                            itemFrom &&
                            itemTo &&
                            normalizePlaceKey(itemFrom) !== normalizePlaceKey(itemTo)
                              ? `${itemFrom} → ${itemTo}`
                              : isTransitionDay ||
                                  (resolvedSite &&
                                    defaultDaySite &&
                                    normalizePlaceKey(resolvedSite) !==
                                      normalizePlaceKey(defaultDaySite))
                                ? resolvedSite
                                : '';
                          const preview = [itemDesc, routeTxt].filter(Boolean).join(' · ');
                          const isSelected = item.descKey === selectedCategoryKey;
                          const itemSafeLink = normalizeSafeExternalUrl(current[item.linkKey]);

                          return (
                            <div
                              key={`saved-${item.descKey}`}
                              className={`flex items-center gap-1 transition-colors first:rounded-t-xl last:rounded-b-xl ${
                                isSelected
                                  ? 'bg-blue-50/90 text-blue-900 dark:bg-blue-950/50 dark:text-blue-200'
                                  : 'text-stone-800 hover:bg-stone-100/80 dark:text-zinc-200 dark:hover:bg-zinc-900/80'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setSelectedCategoryKey(item.descKey)}
                                className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3 py-2 text-left text-xs"
                              >
                                <div className="min-w-0 flex-1">
                                  <span className="font-semibold">{item.label}</span>
                                  {preview && (
                                    <span className="ml-1.5 truncate text-[11px] text-stone-500 dark:text-zinc-400">
                                      · {preview}
                                    </span>
                                  )}
                                </div>
                                <span className="font-mono-num shrink-0 text-right font-semibold text-stone-900 dark:text-zinc-100">
                                  {itemPrice !== null && itemPrice > 0 ? (
                                    <>
                                      <span>
                                        {formatEurosStrict(itemPrice)}
                                        {isItemHotel ? '/n' : ''}
                                      </span>
                                      {showBrl && (
                                        <span className="block text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                                          {formatReaisStrict(eurToBrl(itemPrice, brlPerEur))}
                                        </span>
                                      )}
                                    </>
                                  ) : itemSafeLink ? (
                                    'Enlace'
                                  ) : (
                                    'Nota'
                                  )}
                                </span>
                              </button>
                              {itemSafeLink && (
                                <a
                                  href={itemSafeLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={`Abrir enlace de ${item.label}`}
                                  aria-label={`Abrir enlace de ${item.label}`}
                                  className="mr-2 inline-flex shrink-0 items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900/70 dark:bg-blue-950/50 dark:text-blue-300"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                  <span>Abrir</span>
                                </a>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            );
          })()}

          {/* Extra Connecting Transport Legs (e.g. bus + train + car after flight) */}
          <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-semibold text-stone-800 dark:text-zinc-200">
                  Otros tramos o conexiones del día
                </h4>
                <p className="text-[11px] text-stone-500 dark:text-zinc-400">
                  Si tras un vuelo o trayecto coges otro bus, tren, coche o vuelo con horario propio
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddExtraTransport}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100 dark:border-blue-900/70 dark:bg-blue-950/40 dark:text-blue-200 dark:hover:bg-blue-950/70"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Añadir tramo</span>
              </button>
            </div>

            {extraTransports.length > 0 && (
              <div className="space-y-3 border-t border-stone-100 pt-3 dark:border-zinc-800">
                {extraTransports.map((leg, idx) => {
                  const displayedLegPrice = leg.price === null ? '' : String(leg.price);
                  const timing = computeTransportTiming(
                    dateKey,
                    leg.departureTime,
                    leg.arrivalDate,
                    leg.arrivalTime,
                  );

                  return (
                    <div
                      key={leg.id}
                      className="space-y-2.5 rounded-xl border border-stone-200 bg-stone-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/50"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <TransportLegIcon category={leg.category} />
                          <select
                            aria-label={`Tipo de transporte del tramo ${idx + 1}`}
                            value={leg.category}
                            onChange={(e) =>
                              handleUpdateExtraTransport(leg.id, {
                                category: e.target.value as TransportCategoryKey,
                              })
                            }
                            className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-semibold text-stone-800 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                          >
                            {(['publicTransport', 'car', 'flight', 'transport'] as TransportCategoryKey[]).map(
                              (cat) => (
                                <option key={cat} value={cat}>
                                  {TRANSPORT_CATEGORY_LABELS[cat]}
                                </option>
                              ),
                            )}
                          </select>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveExtraTransport(leg.id)}
                          aria-label={`Eliminar tramo ${idx + 1}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-500 hover:text-red-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_182px]">
                        <input
                          type="text"
                          value={leg.desc}
                          onChange={(e) =>
                            handleUpdateExtraTransport(leg.id, {desc: e.target.value})
                          }
                          placeholder="Ej. Bus aeropuerto, Tren rápido, Coche alquiler..."
                          aria-label={`Descripción del tramo ${idx + 1}`}
                          className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                        {(() => {
                          const legKey = `leg_${leg.id}`;
                          const legCurr = inputCurrencies[legKey] ?? 'EUR';
                          const isLegBrl = legCurr === 'BRL';
                          const legBrlDraft =
                            brlDrafts[legKey] ??
                            (leg.price !== null && leg.price > 0
                              ? String(eurToBrl(leg.price, brlPerEur))
                              : '');

                          const switchLegCurr = (nextCurr: 'EUR' | 'BRL') => {
                            setInputCurrencies((prev) => ({...prev, [legKey]: nextCurr}));
                            if (nextCurr === 'BRL') {
                              setBrlDrafts((prev) => ({
                                ...prev,
                                [legKey]:
                                  leg.price !== null && leg.price > 0
                                    ? String(eurToBrl(leg.price, brlPerEur))
                                    : '',
                              }));
                            }
                          };

                          return (
                            <div>
                              <div className="flex items-stretch gap-1">
                                <div className="inline-flex shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-100 p-0.5 dark:border-zinc-700 dark:bg-zinc-900">
                                  <button
                                    type="button"
                                    onClick={() => switchLegCurr('EUR')}
                                    className={`rounded-lg px-1.5 py-0.5 text-[10px] font-bold transition-colors ${
                                      !isLegBrl
                                        ? 'bg-white text-stone-900 shadow-2xs dark:bg-zinc-800 dark:text-zinc-100'
                                        : 'text-stone-500 dark:text-zinc-400'
                                    }`}
                                  >
                                    €
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => switchLegCurr('BRL')}
                                    className={`rounded-lg px-1.5 py-0.5 text-[10px] font-bold transition-colors ${
                                      isLegBrl
                                        ? 'bg-emerald-700 text-white shadow-2xs dark:bg-emerald-600'
                                        : 'text-stone-500 dark:text-zinc-400'
                                    }`}
                                  >
                                    R$
                                  </button>
                                </div>
                                <div className="relative min-w-0 flex-1">
                                  <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    inputMode="decimal"
                                    value={isLegBrl ? legBrlDraft : displayedLegPrice}
                                    onChange={(e) => {
                                      const raw = e.target.value;
                                      if (isLegBrl) {
                                        setBrlDrafts((prev) => ({...prev, [legKey]: raw}));
                                        if (!raw.trim()) {
                                          handleUpdateExtraTransport(leg.id, {price: null});
                                          return;
                                        }
                                        const parsedBrl = Number(raw.replace(',', '.'));
                                        if (Number.isFinite(parsedBrl) && parsedBrl >= 0) {
                                          handleUpdateExtraTransport(leg.id, {
                                            price: brlToEur(parsedBrl, brlPerEur),
                                          });
                                        }
                                      } else {
                                        if (!raw.trim()) {
                                          handleUpdateExtraTransport(leg.id, {price: null});
                                          return;
                                        }
                                        const parsed = Number(raw.replace(',', '.'));
                                        if (Number.isFinite(parsed) && parsed >= 0) {
                                          handleUpdateExtraTransport(leg.id, {
                                            price: Math.round(parsed * 100) / 100,
                                          });
                                        }
                                      }
                                    }}
                                    placeholder="0,00"
                                    aria-label={`Precio del tramo ${idx + 1} en ${isLegBrl ? 'reales' : 'euros'}`}
                                    className="font-mono-num w-full rounded-xl border border-stone-200 bg-white px-2 py-1.5 pr-7 text-right text-xs font-medium text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                                  />
                                  <span
                                    className={`pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold ${
                                      isLegBrl
                                        ? 'text-emerald-700 dark:text-emerald-400'
                                        : 'text-stone-500 dark:text-zinc-400'
                                    }`}
                                  >
                                    {isLegBrl ? 'R$' : '€'}
                                  </span>
                                </div>
                              </div>
                              {leg.price !== null && leg.price > 0 && (
                                <p className="font-mono-num mt-0.5 text-right text-[10px] text-stone-500 dark:text-zinc-400">
                                  {isLegBrl
                                    ? `= ${formatEurosStrict(leg.price)}`
                                    : showBrl
                                      ? `≈ ${formatReaisStrict(eurToBrl(leg.price, brlPerEur))}`
                                      : null}
                                </p>
                              )}
                            </div>
                          );
                        })()}
                      </div>

                      {isTransitionDay && (
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateExtraTransport(leg.id, {
                                from: stayOutgoingPlace,
                                to: undefined,
                              })
                            }
                            className={`rounded-lg border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                              normalizePlaceKey(leg.from) === normalizePlaceKey(stayOutgoingPlace) &&
                              !normalizePlaceKey(leg.to)
                                ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-600'
                                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                            }`}
                          >
                            En {stayOutgoingPlace}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateExtraTransport(leg.id, {
                                from: stayOutgoingPlace,
                                to: dayArrivalPlace,
                              })
                            }
                            className={`rounded-lg border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                              normalizePlaceKey(leg.from) === normalizePlaceKey(stayOutgoingPlace) &&
                              normalizePlaceKey(leg.to) === normalizePlaceKey(dayArrivalPlace)
                                ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-600'
                                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                            }`}
                          >
                            {stayOutgoingPlace} → {dayArrivalPlace}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateExtraTransport(leg.id, {
                                from: undefined,
                                to: dayArrivalPlace,
                              })
                            }
                            className={`rounded-lg border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                              (normalizePlaceKey(leg.to) === normalizePlaceKey(dayArrivalPlace) &&
                                (!normalizePlaceKey(leg.from) ||
                                  normalizePlaceKey(leg.from) ===
                                    normalizePlaceKey(dayArrivalPlace))) ||
                              (normalizePlaceKey(leg.from) ===
                                normalizePlaceKey(dayArrivalPlace) &&
                                !normalizePlaceKey(leg.to))
                                ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-600'
                                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                            }`}
                          >
                            En {dayArrivalPlace}
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
                        <AutocompleteInput
                          id={`extra-leg-from-${leg.id}`}
                          value={leg.from ?? ''}
                          suggestions={dayAwarePlaceSuggestions}
                          onChange={(val) =>
                            handleUpdateExtraTransport(leg.id, {
                              from: val.trim() ? val : undefined,
                            })
                          }
                          placeholder="Desde (sitio)"
                          className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                        <AutocompleteInput
                          id={`extra-leg-to-${leg.id}`}
                          value={leg.to ?? ''}
                          suggestions={dayAwarePlaceSuggestions}
                          onChange={(val) =>
                            handleUpdateExtraTransport(leg.id, {
                              to: val.trim() ? val : undefined,
                            })
                          }
                          placeholder="Hasta (sitio)"
                          className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                      </div>

                      {(() => {
                        const legSafeLink = normalizeSafeExternalUrl(leg.link);
                        return (
                          <div className="flex items-center gap-1.5">
                            <div className="relative flex-1">
                              <Link2
                                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400 dark:text-zinc-500"
                                aria-hidden="true"
                              />
                              <input
                                type="url"
                                inputMode="url"
                                value={leg.link ?? ''}
                                onChange={(e) =>
                                  handleUpdateExtraTransport(leg.id, {
                                    link: e.target.value.trim() ? e.target.value : undefined,
                                  })
                                }
                                placeholder="Enlace billete o reserva (https://...)"
                                aria-label={`Enlace del tramo ${idx + 1}`}
                                className="w-full rounded-lg border border-stone-200 bg-white py-1 pl-8 pr-2.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                              />
                            </div>
                            {legSafeLink && (
                              <a
                                href={legSafeLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900/70 dark:bg-blue-950/40 dark:text-blue-300"
                              >
                                <span>Abrir</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        );
                      })()}

                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1.35fr_1fr]">
                        <div>
                          <label className="block text-[10px] font-medium text-stone-500 dark:text-zinc-400">
                            Hora salida
                          </label>
                          <input
                            type="time"
                            value={leg.departureTime ?? ''}
                            onChange={(e) =>
                              handleUpdateExtraTransport(leg.id, {
                                departureTime: e.target.value.trim() || undefined,
                              })
                            }
                            className="font-mono-num mt-0.5 w-full rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-medium text-stone-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <label className="block text-[10px] font-medium text-stone-500 dark:text-zinc-400">
                              Día llegada
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateExtraTransport(leg.id, {
                                  arrivalDate: timing.crossesDay
                                    ? undefined
                                    : getNextDateKey(dateKey),
                                })
                              }
                              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                                timing.crossesDay
                                  ? 'bg-blue-700 text-white dark:bg-blue-600'
                                  : 'bg-stone-200/80 text-stone-700 hover:bg-stone-300 dark:bg-zinc-800 dark:text-zinc-300'
                              }`}
                            >
                              {timing.crossesDay ? `+${timing.daysDelta}d` : '+1 día'}
                            </button>
                          </div>
                          <input
                            type="date"
                            min={dateKey}
                            max="2028-01-10"
                            value={timing.effectiveArrivalDate}
                            onChange={(e) => {
                              const v = e.target.value;
                              handleUpdateExtraTransport(leg.id, {
                                arrivalDate: v && v > dateKey ? v : undefined,
                              });
                            }}
                            className="font-mono-num mt-0.5 w-full rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-medium text-stone-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                          />
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                          <label className="block text-[10px] font-medium text-stone-500 dark:text-zinc-400">
                            Hora llegada
                          </label>
                          <input
                            type="time"
                            value={leg.arrivalTime ?? ''}
                            onChange={(e) =>
                              handleUpdateExtraTransport(leg.id, {
                                arrivalTime: e.target.value.trim() || undefined,
                              })
                            }
                            className="font-mono-num mt-0.5 w-full rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-medium text-stone-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                          />
                        </div>
                      </div>

                      {timing.scheduleLabel && (
                        <p
                          className={`text-[11px] font-semibold ${
                            timing.crossesDay
                              ? 'text-blue-700 dark:text-blue-400'
                              : 'text-stone-600 dark:text-zinc-300'
                          }`}
                        >
                          {timing.crossesDay
                            ? `Pasa de día: ${timing.scheduleLabel}`
                            : timing.scheduleLabel}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Free Notes */}
          <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="day-free-notes"
                className="block text-xs font-semibold text-stone-800 dark:text-zinc-200"
              >
                Notas libres (como en agenda de papel)
              </label>
              <button
                type="button"
                onClick={() => setNotesExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline dark:text-blue-400"
              >
                {notesExpanded ? (
                  <>
                    <Minimize2 className="h-3 w-3" />
                    <span>Reducir</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3 w-3" />
                    <span>Ampliar cuadro</span>
                  </>
                )}
              </button>
            </div>
            <AutoGrowTextarea
              id="day-free-notes"
              rows={notesExpanded ? 10 : 4}
              minHeightPx={notesExpanded ? 240 : 108}
              value={current.notes}
              onChange={(val) => updateField('notes', val)}
              placeholder="Apunta direcciones, horarios de embarque, reservas, recordatorios o cualquier detalle..."
              className="mt-2 w-full resize-y rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm leading-relaxed text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
          </div>
        </div>

        {/* Sticky Bottom Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 bg-white px-3.5 py-2 sm:px-5 sm:py-2.5 dark:border-zinc-800 dark:bg-zinc-900">
          {hasDayContent(current) ? (
            confirmClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearEntry(dateKey);
                    setConfirmClear(false);
                  }}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700 sm:min-h-[36px] sm:text-xs"
                >
                  Sí, borrar este día
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="inline-flex min-h-[34px] items-center rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50 sm:min-h-[36px] sm:text-xs dark:border-zinc-700 dark:text-zinc-300"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50 sm:min-h-[36px] sm:text-xs dark:text-red-400 dark:hover:bg-red-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Borrar anotaciones</span>
              </button>
            )
          ) : (
            <span className="text-[11px] text-stone-500 sm:text-xs dark:text-zinc-400">
              Guardado automático al escribir
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="ml-auto inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-stone-800 sm:min-h-[38px] sm:rounded-xl sm:px-4 sm:text-sm dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>Guardar y cerrar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
