import React, {useMemo, useRef, useState} from 'react';
import {Bell, CheckCircle2, Download, Eye, FileSpreadsheet, RotateCcw, Upload} from 'lucide-react';
import type {CalendarState, NotificationSettings} from '../types/calendar';
import {
  DEFAULT_BRL_PER_EUR,
  downloadCsvExport,
  downloadJsonBackup,
  eurToBrl,
  formatEurosStrict,
  formatReaisStrict,
  importCsvIntoState,
} from '../utils/calendarUtils';
import {
  clearPreImportCheckpoint,
  getBackupManifestStats,
  loadLastBackupExportedAt,
  loadPreImportCheckpoint,
  parseAndValidateBackup,
  savePreImportCheckpoint,
} from '../utils/storage';
import {PWAInstallButton} from './PWAInstallButton';

interface BackupAndRemindersSectionProps {
  state: CalendarState;
  onImportState: (imported: CalendarState) => void;
  onUpdateNotifications: (settings: NotificationSettings) => void;
  onTriggerTestReminder: () => void;
  onOpenPdfViewer: () => void;
}

function formatBackupTimestamp(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(dt);
}

export const BackupAndRemindersSection: React.FC<BackupAndRemindersSectionProps> = ({
  state,
  onImportState,
  onUpdateNotifications,
  onTriggerTestReminder,
  onOpenPdfViewer,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const csvFileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
    canUndoImport?: boolean;
  } | null>(null);
  const [lastExportedAt, setLastExportedAt] = useState<string | null>(() =>
    loadLastBackupExportedAt(),
  );
  const [hasUndoCheckpoint, setHasUndoCheckpoint] = useState<boolean>(() =>
    Boolean(loadPreImportCheckpoint()),
  );
  const [permissionState, setPermissionState] = useState<string>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const backupStats = useMemo(() => getBackupManifestStats(state), [state]);

  const handleExportCsv = () => {
    downloadCsvExport(state);
    setFeedback({
      type: 'ok',
      text: `CSV descargado con ${backupStats.daysCount} días y ${formatEurosStrict(backupStats.totalSpent)} en gastos.`,
    });
  };

  const handleExportBackup = () => {
    const {exportedAt, stats} = downloadJsonBackup(state);
    setLastExportedAt(exportedAt);
    setFeedback({
      type: 'ok',
      text: `Copia completa (.json) guardada: ${stats.daysCount} días, ${stats.hotelStaysCount} estancias de hotel, ${stats.transportsCount} transportes, ${stats.tripsCount} viajes y ${formatEurosStrict(stats.totalSpent)}.`,
    });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const {state: migrated, stats} = parseAndValidateBackup(parsed);
      savePreImportCheckpoint(state);
      setHasUndoCheckpoint(true);
      onImportState(migrated);
      setFeedback({
        type: 'ok',
        text: `Copia restaurada: ${stats.daysCount} días, ${stats.hotelStaysCount} estancias de hotel, ${stats.transportsCount} transportes, ${stats.tripsCount} viajes y ${formatEurosStrict(stats.totalSpent)}.`,
        canUndoImport: true,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error && err.message
            ? err.message
            : 'El archivo seleccionado no es una copia de seguridad válida (.json).',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleImportCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = importCsvIntoState(text, state);
      savePreImportCheckpoint(state);
      setHasUndoCheckpoint(true);
      onImportState(result.nextState);
      const tripsPart =
        result.createdTripsCount > 0
          ? `, ${result.createdTripsCount} ${result.createdTripsCount === 1 ? 'viaje nuevo' : 'viajes nuevos'}`
          : '';
      const skippedPart =
        result.skippedRowsCount > 0
          ? ` (${result.skippedRowsCount} ${result.skippedRowsCount === 1 ? 'fila omitida' : 'filas omitidas'} sin fecha)`
          : '';
      setFeedback({
        type: 'ok',
        text: `CSV importado: ${result.importedDaysCount} ${result.importedDaysCount === 1 ? 'día cargado' : 'días cargados'}${tripsPart} y ${formatEurosStrict(result.totalImportedSpent)} en gastos.${skippedPart}`,
        canUndoImport: true,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error && err.message
            ? err.message
            : 'No se pudo leer el archivo CSV seleccionado.',
      });
    } finally {
      if (csvFileInputRef.current) csvFileInputRef.current.value = '';
    }
  };

  const handleUndoImport = () => {
    const checkpoint = loadPreImportCheckpoint();
    if (!checkpoint) return;
    onImportState(checkpoint.state);
    clearPreImportCheckpoint();
    setHasUndoCheckpoint(false);
    setFeedback({
      type: 'ok',
      text: 'Se han restaurado tus datos anteriores a la importación.',
    });
  };

  const handleToggleNotifications = async () => {
    const nextEnabled = !state.notifications.enabled;
    if (nextEnabled && typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        try {
          const result = await Notification.requestPermission();
          setPermissionState(result);
        } catch {
          // Ignore permission request failure
        }
      } else {
        setPermissionState(Notification.permission);
      }
    }
    onUpdateNotifications({
      ...state.notifications,
      enabled: nextEnabled,
    });
  };

  return (
    <section
      id="copia"
      aria-label="Copia de seguridad, exportación CSV y recordatorios diarios"
      className="grid grid-cols-1 gap-6 lg:grid-cols-2"
    >
      {/* Export & Backup Card */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-zinc-100">
              Copia de seguridad completa y CSV
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-stone-500 dark:text-zinc-400">
              Todo se guarda automáticamente en este dispositivo sin registro. La copia (.json)
              guarda el 100&nbsp;% de tus datos: precios de cada día, hoteles (entrada/salida y
              noches), vuelos, enlaces de reserva, rutas, viajantes, viajes, presupuesto y notas.
            </p>
          </div>
          <PWAInstallButton />
        </div>

        {/* Live inventory of what is included in the backup */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-950/60">
            <span className="block text-[11px] font-medium text-stone-500 dark:text-zinc-400">
              Días y notas
            </span>
            <span className="font-mono-num mt-0.5 block text-sm font-bold text-stone-900 dark:text-zinc-100">
              {backupStats.daysCount}
            </span>
            <span className="block text-[10px] text-stone-500 dark:text-zinc-400">
              {backupStats.tripsCount} {backupStats.tripsCount === 1 ? 'viaje' : 'viajes'}
            </span>
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-950/60">
            <span className="block text-[11px] font-medium text-stone-500 dark:text-zinc-400">
              Hoteles
            </span>
            <span className="font-mono-num mt-0.5 block text-sm font-bold text-stone-900 dark:text-zinc-100">
              {backupStats.hotelStaysCount}
            </span>
            <span className="block text-[10px] text-stone-500 dark:text-zinc-400">
              {backupStats.hotelNightsCount}{' '}
              {backupStats.hotelNightsCount === 1 ? 'noche' : 'noches'}
            </span>
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-950/60">
            <span className="block text-[11px] font-medium text-stone-500 dark:text-zinc-400">
              Transportes
            </span>
            <span className="font-mono-num mt-0.5 block text-sm font-bold text-stone-900 dark:text-zinc-100">
              {backupStats.transportsCount}
            </span>
            <span className="block text-[10px] text-stone-500 dark:text-zinc-400">
              {backupStats.linksCount} {backupStats.linksCount === 1 ? 'enlace' : 'enlaces'}
            </span>
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-950/60">
            <span className="block text-[11px] font-medium text-stone-500 dark:text-zinc-400">
              Total precios
            </span>
            <span className="font-mono-num mt-0.5 block text-sm font-bold text-blue-700 dark:text-blue-400">
              {formatEurosStrict(backupStats.totalSpent)}
            </span>
            {(state.showBrl ?? true) && (
              <span className="font-mono-num block text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                {formatReaisStrict(
                  eurToBrl(backupStats.totalSpent, state.brlPerEur ?? DEFAULT_BRL_PER_EUR),
                )}
              </span>
            )}
            <span className="font-mono-num block text-[10px] text-stone-500 dark:text-zinc-400">
              Presup. {formatEurosStrict(backupStats.budget)}
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-stone-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>Guardar copia completa (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 transition-colors hover:bg-stone-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
          >
            <Upload className="h-4 w-4" />
            <span>Restaurar copia (.json)</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 transition-colors hover:bg-stone-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Exportar gastos (CSV)</span>
          </button>

          <button
            type="button"
            onClick={() => csvFileInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 transition-colors hover:bg-stone-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
          >
            <Upload className="h-4 w-4" />
            <span>Importar CSV</span>
          </button>

          <button
            type="button"
            onClick={onOpenPdfViewer}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap"
          >
            <Eye className="h-4 w-4" />
            <span>Visor PDF (agencia)</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
            aria-label="Seleccionar archivo de copia de seguridad JSON"
          />

          <input
            ref={csvFileInputRef}
            type="file"
            accept=".csv,text/csv,application/vnd.ms-excel"
            onChange={handleImportCsvFile}
            className="hidden"
            aria-label="Seleccionar archivo CSV de gastos y viajes"
          />
        </div>

        {lastExportedAt && (
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-zinc-400">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>Última copia descargada: {formatBackupTimestamp(lastExportedAt)}</span>
          </p>
        )}

        {feedback && (
          <div
            role="status"
            className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
              feedback.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300'
                : 'border-red-200 bg-red-50/70 text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300'
            }`}
          >
            <span>{feedback.text}</span>
            {(feedback.canUndoImport || hasUndoCheckpoint) && (
              <button
                type="button"
                onClick={handleUndoImport}
                className="inline-flex items-center gap-1 rounded-lg border border-current/25 bg-white/80 px-2.5 py-1 text-[11px] font-semibold transition-colors hover:bg-white dark:bg-zinc-900/80 dark:hover:bg-zinc-900 whitespace-nowrap"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Deshacer restauración</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Daily Reminders Card */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-zinc-100">
              Recordatorio diario de gastos
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-stone-500 dark:text-zinc-400">
              Recibe un aviso cada día a la hora que elijas para no olvidar apuntar comidas, taxis
              o compras del viaje.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={state.notifications.enabled}
            onClick={handleToggleNotifications}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              state.notifications.enabled
                ? 'bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500'
                : 'border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            <span>{state.notifications.enabled ? 'Activado' : 'Activar'}</span>
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label
              htmlFor="reminder-time"
              className="text-xs font-medium text-stone-700 dark:text-zinc-300"
            >
              Hora del recordatorio:
            </label>
            <input
              id="reminder-time"
              type="time"
              value={state.notifications.time}
              onChange={(e) =>
                onUpdateNotifications({
                  ...state.notifications,
                  time: e.target.value || '21:00',
                })
              }
              className="font-mono-num min-h-[40px] rounded-xl border border-stone-300 bg-stone-50 px-3 py-1.5 text-sm font-medium text-stone-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <button
            type="button"
            onClick={onTriggerTestReminder}
            className="inline-flex min-h-[40px] items-center rounded-xl border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Probar recordatorio ahora
          </button>
        </div>

        <p className="mt-3 text-xs text-stone-500 dark:text-zinc-400">
          {permissionState === 'granted'
            ? 'Notificaciones del navegador permitidas. También verás un aviso directo al abrir la app tras la hora elegida.'
            : permissionState === 'denied'
              ? 'Las notificaciones del navegador están bloqueadas; mostraremos un recordatorio visual dentro de la aplicación.'
              : 'Al activarlo, el navegador pedirá permiso para mostrarte el aviso diario.'}
        </p>
      </div>
    </section>
  );
};
