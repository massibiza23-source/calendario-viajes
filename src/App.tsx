import {useCallback, useEffect, useMemo, useState} from 'react';
import {Bell, FileText, Moon, PenLine, Sun, X} from 'lucide-react';
import {BackupAndRemindersSection} from './components/BackupAndRemindersSection';
import {APP_SECTIONS, BottomNavBar, type AppSectionId} from './components/BottomNavBar';
import {DayEditorModal} from './components/DayEditorModal';
import {FloatingTotalBar} from './components/FloatingTotalBar';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PdfPreviewModal} from './components/PdfPreviewModal';
import {SummaryStrip} from './components/SummaryStrip';
import {TripsAndChartsSection} from './components/TripsAndChartsSection';
import {WallCalendar} from './components/WallCalendar';
import type {CalendarState, DayEntry, NotificationSettings, TextScale, Trip} from './types/calendar';
import type {HotelStayParams} from './utils/calendarUtils';
import {
  CALENDAR_MONTHS,
  DEFAULT_BRL_PER_EUR,
  applyHotelStayToDays,
  createEmptyDayEntry,
  findTripsForDate,
  getAllTravelerSuggestions,
  getCalendarTotal,
  getDayStaysMap,
  getEffectiveDayTravelers,
  getEffectivePeopleCount,
  getInTransitTransportsMap,
  getIncomingTransportsMap,
  getInitialMonthId,
  getMonthTotal,
  getNextDateKey,
  getPreviousDestination,
  getTodayKeyInRange,
  hasDayContent,
  isDateKeyInSupportedRange,
  mergeTravelerNames,
  pad2,
} from './utils/calendarUtils';
import {loadCalendarState, saveCalendarState} from './utils/storage';

export default function App() {
  const [state, setState] = useState<CalendarState>(() => loadCalendarState());
  const [activeSection, setActiveSection] = useState<AppSectionId>('calendario');
  const [activeMonthId, setActiveMonthId] = useState<string>(() => getInitialMonthId());
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);
  const [inAppReminderVisible, setInAppReminderVisible] = useState(false);
  const [pdfViewerState, setPdfViewerState] = useState<{open: boolean; tripId: string | null}>({
    open: false,
    tripId: null,
  });

  // Sync theme class on <html> and browser theme-color
  useEffect(() => {
    const isDark = state.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#09090B' : '#F6F5F1');
    }
  }, [state.theme]);

  // Sync global text size scale on <html> (scales rem typography across the entire app)
  useEffect(() => {
    const scale: TextScale = state.textScale ?? 'normal';
    const px = scale === 'xlarge' ? '20px' : scale === 'large' ? '18px' : '16px';
    document.documentElement.style.fontSize = px;
  }, [state.textScale]);

  // Auto-save every state change locally
  useEffect(() => {
    saveCalendarState(state);
  }, [state]);

  const fireReminder = useCallback(async (markToday: boolean) => {
    setInAppReminderVisible(true);
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      const title = 'Recordatorio de gastos de viaje';
      const body = '¿Has apuntado los gastos de hoy en tu calendario de viajes?';
      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg) {
            await reg.showNotification(title, {
              body,
              icon: '/pwa-192x192.png',
              tag: 'daily-travel-expense-reminder',
            });
          } else {
            new Notification(title, {body, icon: '/pwa-192x192.png'});
          }
        } else {
          new Notification(title, {body, icon: '/pwa-192x192.png'});
        }
      } catch {
        // Fallback to in-app banner already shown
      }
    }

    if (markToday) {
      const now = new Date();
      const todayIso = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
      setState((prev) => ({
        ...prev,
        notifications: {
          ...prev.notifications,
          lastNotifiedDate: todayIso,
        },
      }));
    }
  }, []);

  // Daily reminder scheduler
  useEffect(() => {
    if (!state.notifications.enabled) return;

    const checkReminder = () => {
      const now = new Date();
      const todayIso = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
      if (state.notifications.lastNotifiedDate === todayIso) return;

      const [targetH, targetM] = state.notifications.time.split(':').map(Number);
      if (!Number.isFinite(targetH) || !Number.isFinite(targetM)) return;

      const nowMinutes = now.getHours() * 60 + now.getMinutes();
      const targetMinutes = targetH * 60 + targetM;
      if (nowMinutes >= targetMinutes) {
        void fireReminder(true);
      }
    };

    checkReminder();
    const interval = window.setInterval(checkReminder, 30000);
    window.addEventListener('focus', checkReminder);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', checkReminder);
    };
  }, [
    state.notifications.enabled,
    state.notifications.time,
    state.notifications.lastNotifiedDate,
    fireReminder,
  ]);

  const activeMonth = useMemo(
    () => CALENDAR_MONTHS.find((m) => m.id === activeMonthId) ?? CALENDAR_MONTHS[0],
    [activeMonthId],
  );

  const totalSpent = useMemo(() => getCalendarTotal(state.days), [state.days]);
  const monthSpent = useMemo(
    () => getMonthTotal(activeMonth.id, state.days),
    [activeMonth.id, state.days],
  );

  const brlPerEur = state.brlPerEur ?? DEFAULT_BRL_PER_EUR;
  const showBrl = state.showBrl ?? true;

  const handleUpdateBudget = (budget: number) => {
    setState((prev) => ({...prev, budget}));
  };

  const handleUpdatePeopleCount = (peopleCount: number) => {
    setState((prev) => ({
      ...prev,
      peopleCount: Math.max(1, Math.min(99, Math.floor(peopleCount))),
    }));
  };

  const handleUpdateBrlPerEur = (newRate: number) => {
    if (!Number.isFinite(newRate) || newRate <= 0) return;
    const clamped = Math.round(Math.min(1000, Math.max(0.01, newRate)) * 10000) / 10000;
    setState((prev) => ({...prev, brlPerEur: clamped}));
  };

  const handleToggleShowBrl = () => {
    setState((prev) => ({...prev, showBrl: !(prev.showBrl ?? true)}));
  };

  const handleUpdateEntry = (dateKey: string, updated: DayEntry) => {
    setState((prev) => {
      const nextDays = {...prev.days};
      if (hasDayContent(updated)) {
        nextDays[dateKey] = updated;
      } else {
        delete nextDays[dateKey];
      }
      return {...prev, days: nextDays};
    });
  };

  const handleQuickNoteChange = (dateKey: string, value: string) => {
    setState((prev) => {
      const existing = prev.days[dateKey] ?? createEmptyDayEntry(dateKey);
      const updated: DayEntry = {
        ...existing,
        quickNote: value,
        updatedAt: new Date().toISOString(),
      };
      const nextDays = {...prev.days};
      if (hasDayContent(updated)) {
        nextDays[dateKey] = updated;
      } else {
        delete nextDays[dateKey];
      }
      return {...prev, days: nextDays};
    });
  };

  const handleClearEntry = (dateKey: string) => {
    setState((prev) => {
      const nextDays = {...prev.days};
      delete nextDays[dateKey];
      return {...prev, days: nextDays};
    });
  };

  const handleApplyHotelStay = (params: HotelStayParams) => {
    setState((prev) => ({
      ...prev,
      days: applyHotelStayToDays(prev.days, params),
    }));
  };

  const handleCreateTrip = (tripInput: Omit<Trip, 'id'>) => {
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `trip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const cleanTravelers = mergeTravelerNames(tripInput.travelers);
    setState((prev) => {
      const tripPeople = Math.max(
        1,
        Math.min(99, Math.max(tripInput.peopleCount ?? prev.peopleCount, cleanTravelers.length)),
      );
      return {
        ...prev,
        trips: [
          ...prev.trips,
          {
            id,
            ...tripInput,
            peopleCount: tripPeople,
            travelers: cleanTravelers.length > 0 ? cleanTravelers : undefined,
          },
        ],
      };
    });
  };

  const handleRenameTrip = (tripId: string, newName: string) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) => (t.id === tripId ? {...t, name: newName} : t)),
    }));
  };

  const handleUpdateTripPeopleCount = (tripId: string, peopleCount: number) => {
    const safeCount = Math.max(1, Math.min(99, Math.floor(peopleCount)));
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) => (t.id === tripId ? {...t, peopleCount: safeCount} : t)),
    }));
  };

  const handleUpdateTripTravelers = (tripId: string, travelersInput: string[]) => {
    const clean = mergeTravelerNames(travelersInput);
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) => {
        if (t.id !== tripId) return t;
        const prevTravelersCount = t.travelers?.length ?? 0;
        const prevPeople = Math.max(1, t.peopleCount ?? prev.peopleCount);
        let nextPeople = prevPeople;
        if (clean.length > prevPeople) {
          nextPeople = clean.length;
        } else if (
          prevTravelersCount > 0 &&
          prevPeople === prevTravelersCount &&
          clean.length > 0
        ) {
          nextPeople = clean.length;
        }
        return {
          ...t,
          travelers: clean.length > 0 ? clean : undefined,
          peopleCount: Math.max(1, Math.min(99, nextPeople)),
        };
      }),
    }));
  };

  const handleApplyTravelersToRange = (
    startDate: string,
    endDate: string,
    travelersInput: string[],
    peopleCountInput: number,
  ) => {
    const clean = mergeTravelerNames(travelersInput);
    const safePeople = Math.max(
      1,
      Math.min(99, Math.max(Math.floor(peopleCountInput), clean.length)),
    );
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const nextDays = {...prev.days};
      let cursor = startDate;
      let guard = 0;
      while (cursor <= endDate && guard < 400) {
        if (isDateKeyInSupportedRange(cursor)) {
          const existing = nextDays[cursor] ?? createEmptyDayEntry(cursor);
          nextDays[cursor] = {
            ...existing,
            travelers: clean.length > 0 ? clean : undefined,
            peopleCount: safePeople,
            updatedAt: nowIso,
          };
        }
        cursor = getNextDateKey(cursor);
        guard += 1;
      }
      return {...prev, days: nextDays};
    });
  };

  const handleAddTravelerToDay = (
    dateKey: string,
    travelerName: string,
    applyUntilDate?: string,
  ) => {
    const cleanName = travelerName.trim();
    if (!cleanName) return;

    setState((prev) => {
      const nowIso = new Date().toISOString();
      const applyToSingleDay = (targetKey: string, currentDays: Record<string, DayEntry>) => {
        const existing = currentDays[targetKey] ?? createEmptyDayEntry(targetKey);
        const dayTrips = findTripsForDate(targetKey, prev.trips);
        const currentTravelers = getEffectiveDayTravelers(existing, dayTrips);
        const alreadyExists = currentTravelers.some(
          (t) => t.toLowerCase() === cleanName.toLowerCase(),
        );
        if (alreadyExists) return currentDays[targetKey];

        const currentPeople = getEffectivePeopleCount(existing, dayTrips, prev.peopleCount);
        const nextTravelers = mergeTravelerNames(currentTravelers, [cleanName]);
        const nextPeople = Math.min(99, Math.max(currentPeople + 1, nextTravelers.length));

        return {
          ...existing,
          travelers: nextTravelers,
          peopleCount: nextPeople,
          updatedAt: nowIso,
        };
      };

      const nextDays = {...prev.days};
      const endTarget = applyUntilDate && applyUntilDate >= dateKey ? applyUntilDate : dateKey;
      let cursor = dateKey;
      let guard = 0;
      while (cursor <= endTarget && guard < 400) {
        if (isDateKeyInSupportedRange(cursor)) {
          const updated = applyToSingleDay(cursor, nextDays);
          if (updated) {
            nextDays[cursor] = updated;
          }
        }
        cursor = getNextDateKey(cursor);
        guard += 1;
      }
      return {...prev, days: nextDays};
    });
  };

  const handleDeleteTrip = (tripId: string) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.filter((t) => t.id !== tripId),
    }));
  };

  const handleToggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const textScale: TextScale = state.textScale ?? 'normal';
  const handleCycleTextScale = (direction: 'up' | 'down') => {
    const order: TextScale[] = ['normal', 'large', 'xlarge'];
    const idx = order.indexOf(textScale);
    const nextIdx =
      direction === 'up'
        ? Math.min(order.length - 1, idx + 1)
        : Math.max(0, idx - 1);
    setState((prev) => ({
      ...prev,
      textScale: order[nextIdx],
    }));
  };

  const cellTextScale: TextScale = state.cellTextScale ?? 'normal';
  const handleChangeCellTextScale = (next: TextScale) => {
    setState((prev) => ({
      ...prev,
      cellTextScale: next,
    }));
  };

  const handleUpdateNotifications = (notifications: NotificationSettings) => {
    setState((prev) => ({...prev, notifications}));
  };

  const handleSelectSection = useCallback((section: AppSectionId) => {
    setActiveSection(section);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const handleJumpToMonth = (monthId: string) => {
    if (CALENDAR_MONTHS.some((m) => m.id === monthId)) {
      setActiveMonthId(monthId);
      setActiveSection('calendario');
      window.setTimeout(() => {
        const monthEl = document.getElementById(`mes-${monthId}`);
        if (monthEl) {
          monthEl.scrollIntoView({behavior: 'smooth', block: 'start'});
        } else {
          document.getElementById('calendario')?.scrollIntoView({behavior: 'smooth', block: 'start'});
        }
      }, 60);
    }
  };

  const handleSelectDay = (dateKey: string) => {
    const monthPrefix = dateKey.slice(0, 7);
    if (monthPrefix !== activeMonthId && CALENDAR_MONTHS.some((m) => m.id === monthPrefix)) {
      setActiveMonthId(monthPrefix);
    }
    setSelectedDayKey(dateKey);
  };

  const selectedDayTrips = useMemo(
    () => (selectedDayKey ? findTripsForDate(selectedDayKey, state.trips) : []),
    [selectedDayKey, state.trips],
  );

  const selectedDayPreviousDestination = useMemo(
    () => (selectedDayKey ? getPreviousDestination(selectedDayKey, state.days) : null),
    [selectedDayKey, state.days],
  );

  const dayStaysMap = useMemo(
    () => getDayStaysMap(state.days, state.trips),
    [state.days, state.trips],
  );

  const incomingTransportsMap = useMemo(
    () => getIncomingTransportsMap(state.days),
    [state.days],
  );

  const inTransitTransportsMap = useMemo(
    () => getInTransitTransportsMap(state.days),
    [state.days],
  );

  const allTravelerSuggestions = useMemo(
    () => getAllTravelerSuggestions(state.days, state.trips),
    [state.days, state.trips],
  );

  const handleOpenPdfViewer = (tripId: string | null = null) => {
    setPdfViewerState({open: true, tripId});
  };

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-stone-900 transition-colors dark:bg-zinc-950 dark:text-zinc-100">
      {/* 3-Zone Top Header Bar */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-[#F6F5F1]/90 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-2 sm:px-6 sm:py-3">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => handleSelectSection('calendario')}
            className="font-display text-left text-lg font-semibold tracking-tight text-stone-900 whitespace-nowrap shrink-0 dark:text-zinc-100"
          >
            Calendario de Viajes
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Secciones principales"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600 dark:text-zinc-400"
          >
            {APP_SECTIONS.map((section) => {
              const isActive = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => handleSelectSection(section.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'font-semibold text-blue-700 underline decoration-2 underline-offset-8 dark:text-blue-400'
                      : 'hover:text-stone-900 dark:hover:text-zinc-100'
                  }`}
                >
                  {section.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Text scale + Dark Mode toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="flex items-center rounded-xl border border-stone-300 bg-white p-0.5 dark:border-zinc-700 dark:bg-zinc-900"
              role="group"
              aria-label="Tamaño de texto"
            >
              <button
                type="button"
                disabled={textScale === 'normal'}
                onClick={() => handleCycleTextScale('down')}
                aria-label="Reducir tamaño de texto"
                title="Reducir texto"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-100 disabled:opacity-35 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                A-
              </button>
              <span className="px-1 text-[11px] font-medium text-stone-500 dark:text-zinc-400">
                {textScale === 'xlarge' ? 'XL' : textScale === 'large' ? 'G' : 'A'}
              </span>
              <button
                type="button"
                disabled={textScale === 'xlarge'}
                onClick={() => handleCycleTextScale('up')}
                aria-label="Ampliar tamaño de texto"
                title="Ampliar texto"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-stone-800 transition-colors hover:bg-stone-100 disabled:opacity-35 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                A+
              </button>
            </div>

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={state.theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 transition-colors hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
            >
              {state.theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400" />
                  <span className="hidden sm:inline">Modo claro</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-stone-700" />
                  <span className="hidden sm:inline">Modo oscuro</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 px-2 py-3 sm:space-y-8 sm:px-6 sm:py-8">
        {/* Daily Reminder Banner (shown when reminder triggers or tested) */}
        {inAppReminderVisible && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-950 dark:border-blue-900/70 dark:bg-blue-950/40 dark:text-blue-100"
          >
            <div className="flex items-center gap-2.5">
              <Bell className="h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
              <p className="font-medium">
                Recordatorio diario: ¿Has apuntado los gastos de hoy en tu calendario?
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const todayKey = getTodayKeyInRange();
                  handleSelectDay(todayKey);
                  setInAppReminderVisible(false);
                }}
                className="inline-flex min-h-[38px] items-center rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                Apuntar gasto de hoy
              </button>
              <button
                type="button"
                onClick={() => setInAppReminderVisible(false)}
                aria-label="Cerrar aviso"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-blue-800 hover:bg-blue-100 dark:text-blue-300 dark:hover:bg-blue-900/50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Section 1: Calendario */}
        {activeSection === 'calendario' && (
          <div className="space-y-3 sm:space-y-6">
            <div className="flex items-center justify-between gap-2 px-0.5 sm:px-0">
              <div className="min-w-0">
                <h1 className="font-display truncate text-lg font-semibold tracking-tight text-stone-900 sm:text-3xl dark:text-zinc-100">
                  Agenda visual de viajes
                </h1>
                <p className="mt-0.5 hidden text-xs text-stone-500 sm:block dark:text-zinc-400">
                  Guardado automático local · Pulsa cualquier casilla para escribir o detallar gastos
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleSelectDay(getTodayKeyInRange())}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 sm:min-h-[40px] sm:px-3.5 sm:py-2 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
              >
                <PenLine className="h-3.5 w-3.5" />
                <span>Apuntar hoy</span>
              </button>
            </div>

            <WallCalendar
              days={state.days}
              trips={state.trips}
              dayStaysMap={dayStaysMap}
              incomingTransportsMap={incomingTransportsMap}
              inTransitTransportsMap={inTransitTransportsMap}
              cellTextScale={cellTextScale}
              onChangeCellTextScale={handleChangeCellTextScale}
              onSelectDay={handleSelectDay}
              onQuickNoteChange={handleQuickNoteChange}
              onCreateTrip={handleCreateTrip}
            />
          </div>
        )}

        {/* Section 2: Resumen financiero y automático */}
        {activeSection === 'resumen' && (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 sm:px-0">
              <div>
                <h1 className="font-display text-lg font-semibold tracking-tight text-stone-900 sm:text-3xl dark:text-zinc-100">
                  Resumen de presupuesto y ruta
                </h1>
                <p className="mt-0.5 hidden text-xs text-stone-500 sm:block dark:text-zinc-400">
                  Balance global del calendario y desglose automático por apartados, sitios y días
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleOpenPdfViewer(null)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 sm:min-h-[40px] sm:px-3.5 sm:py-2 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Visor PDF</span>
              </button>
            </div>

            <SummaryStrip
              budget={state.budget}
              peopleCount={state.peopleCount}
              totalSpent={totalSpent}
              monthSpent={monthSpent}
              activeMonth={activeMonth}
              tripsCount={state.trips.length}
              brlPerEur={brlPerEur}
              showBrl={showBrl}
              onUpdateBudget={handleUpdateBudget}
              onUpdatePeopleCount={handleUpdatePeopleCount}
              onUpdateBrlPerEur={handleUpdateBrlPerEur}
              onToggleShowBrl={handleToggleShowBrl}
            />

            <TripsAndChartsSection
              displayMode="summary"
              activeMonthId={activeMonth.id}
              days={state.days}
              trips={state.trips}
              budget={state.budget}
              peopleCount={state.peopleCount}
              brlPerEur={brlPerEur}
              showBrl={showBrl}
              onJumpToMonth={handleJumpToMonth}
              onSelectDay={handleSelectDay}
              onRenameTrip={handleRenameTrip}
              onUpdateTripPeopleCount={handleUpdateTripPeopleCount}
              onUpdateTripTravelers={handleUpdateTripTravelers}
              onAddTravelerToDay={handleAddTravelerToDay}
              onDeleteTrip={handleDeleteTrip}
              onOpenPdfViewer={handleOpenPdfViewer}
            />
          </div>
        )}

        {/* Section 3: Viajes marcados */}
        {activeSection === 'viajes' && (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 sm:px-0">
              <div>
                <h1 className="font-display text-lg font-semibold tracking-tight text-stone-900 sm:text-3xl dark:text-zinc-100">
                  Viajes planificados
                </h1>
                <p className="mt-0.5 hidden text-xs text-stone-500 sm:block dark:text-zinc-400">
                  Gestiona fechas, viajantes, presupuesto e informes de cada viaje
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSelectSection('calendario')}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 transition-colors hover:bg-stone-100 sm:min-h-[40px] sm:px-3.5 sm:py-2 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
              >
                <span>Ver calendario</span>
              </button>
            </div>

            <TripsAndChartsSection
              displayMode="trips"
              activeMonthId={activeMonth.id}
              days={state.days}
              trips={state.trips}
              budget={state.budget}
              peopleCount={state.peopleCount}
              brlPerEur={brlPerEur}
              showBrl={showBrl}
              onJumpToMonth={handleJumpToMonth}
              onGoToCalendar={() => handleSelectSection('calendario')}
              onSelectDay={handleSelectDay}
              onRenameTrip={handleRenameTrip}
              onUpdateTripPeopleCount={handleUpdateTripPeopleCount}
              onUpdateTripTravelers={handleUpdateTripTravelers}
              onAddTravelerToDay={handleAddTravelerToDay}
              onDeleteTrip={handleDeleteTrip}
              onOpenPdfViewer={handleOpenPdfViewer}
            />
          </div>
        )}

        {/* Section 4: Gráficos interactivos */}
        {activeSection === 'graficos' && (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 sm:px-0">
              <div>
                <h1 className="font-display text-lg font-semibold tracking-tight text-stone-900 sm:text-3xl dark:text-zinc-100">
                  Análisis y gráficos de gastos
                </h1>
                <p className="mt-0.5 hidden text-xs text-stone-500 sm:block dark:text-zinc-400">
                  Evolución mensual 2026–2027 y reparto detallado por categoría de gasto
                </p>
              </div>
            </div>

            <TripsAndChartsSection
              displayMode="charts"
              activeMonthId={activeMonth.id}
              days={state.days}
              trips={state.trips}
              budget={state.budget}
              peopleCount={state.peopleCount}
              brlPerEur={brlPerEur}
              showBrl={showBrl}
              onJumpToMonth={handleJumpToMonth}
              onSelectDay={handleSelectDay}
              onRenameTrip={handleRenameTrip}
              onUpdateTripPeopleCount={handleUpdateTripPeopleCount}
              onUpdateTripTravelers={handleUpdateTripTravelers}
              onAddTravelerToDay={handleAddTravelerToDay}
              onDeleteTrip={handleDeleteTrip}
              onOpenPdfViewer={handleOpenPdfViewer}
            />
          </div>
        )}

        {/* Section 5: Ajustes, copias y recordatorios */}
        {activeSection === 'ajustes' && (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 sm:px-0">
              <div>
                <h1 className="font-display text-lg font-semibold tracking-tight text-stone-900 sm:text-3xl dark:text-zinc-100">
                  Ajustes, copias y avisos
                </h1>
                <p className="mt-0.5 hidden text-xs text-stone-500 sm:block dark:text-zinc-400">
                  Exportación de datos, copias de seguridad locales, instalación sin conexión y recordatorios diarios
                </p>
              </div>
            </div>

            <BackupAndRemindersSection
              state={state}
              onImportState={(imported) => setState(imported)}
              onUpdateNotifications={handleUpdateNotifications}
              onTriggerTestReminder={() => void fireReminder(false)}
              onOpenPdfViewer={() => handleOpenPdfViewer(null)}
            />
          </div>
        )}
      </main>

      <footer className="mx-auto max-w-7xl border-t border-stone-200 px-3 pt-4 pb-20 text-xs text-stone-500 sm:px-6 sm:pt-6 sm:pb-24 dark:border-zinc-800 dark:text-zinc-400">
        Calendario de Viajes 2026–2027 · Guardado local automático en euros (€) y reales (R$) · Funciona sin conexión.
      </footer>

      {/* Persistent 5-Section Bottom Navigation Bar */}
      <BottomNavBar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
      />

      {/* Day Detail Editor Drawer / Bottom Sheet */}
      <DayEditorModal
        dateKey={selectedDayKey}
        entry={selectedDayKey ? state.days[selectedDayKey] : undefined}
        allDays={state.days}
        dayTrips={selectedDayTrips}
        stayInfo={selectedDayKey ? (dayStaysMap[selectedDayKey] ?? null) : null}
        incomingArrivals={selectedDayKey ? (incomingTransportsMap[selectedDayKey] ?? []) : []}
        inTransitTransports={selectedDayKey ? (inTransitTransportsMap[selectedDayKey] ?? []) : []}
        globalPeopleCount={state.peopleCount}
        brlPerEur={brlPerEur}
        showBrl={showBrl}
        travelerSuggestions={allTravelerSuggestions}
        previousDestination={selectedDayPreviousDestination}
        onClose={() => setSelectedDayKey(null)}
        onChangeDay={handleSelectDay}
        onUpdateEntry={handleUpdateEntry}
        onApplyHotelStay={handleApplyHotelStay}
        onApplyTravelersToRange={handleApplyTravelersToRange}
        onClearEntry={handleClearEntry}
      />

      {/* Travel Agency PDF Viewer Modal */}
      <PdfPreviewModal
        isOpen={pdfViewerState.open}
        initialTripId={pdfViewerState.tripId}
        days={state.days}
        trips={state.trips}
        peopleCount={state.peopleCount}
        budget={state.budget}
        brlPerEur={brlPerEur}
        showBrl={showBrl}
        onClose={() => setPdfViewerState((prev) => ({...prev, open: false}))}
      />

      <FloatingTotalBar
        totalSpent={totalSpent}
        budget={state.budget}
        brlPerEur={brlPerEur}
        showBrl={showBrl}
        hidden={selectedDayKey !== null || pdfViewerState.open}
        onOpenSummary={() => handleSelectSection('resumen')}
      />

      <OfflineIndicator />
    </div>
  );
}
