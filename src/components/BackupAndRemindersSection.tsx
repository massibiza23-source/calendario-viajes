import React, {useRef, useState} from 'react';
import {Bell, Download, Eye, FileSpreadsheet, Upload} from 'lucide-react';
import type {CalendarState, NotificationSettings} from '../types/calendar';
import {downloadCsvExport, downloadJsonBackup} from '../utils/calendarUtils';
import {validateAndMigrateState} from '../utils/storage';
import {PWAInstallButton} from './PWAInstallButton';

interface BackupAndRemindersSectionProps {
  state: CalendarState;
  onImportState: (imported: CalendarState) => void;
  onUpdateNotifications: (settings: NotificationSettings) => void;
  onTriggerTestReminder: () => void;
  onOpenPdfViewer: () => void;
}

export const BackupAndRemindersSection: React.FC<BackupAndRemindersSectionProps> = ({
  state,
  onImportState,
  onUpdateNotifications,
  onTriggerTestReminder,
  onOpenPdfViewer,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{type: 'ok' | 'error'; text: string} | null>(null);
  const [permissionState, setPermissionState] = useState<string>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const handleExportCsv = () => {
    downloadCsvExport(state);
    setFeedback({type: 'ok', text: 'Archivo CSV descargado con todos los gastos.'});
  };

  const handleExportBackup = () => {
    downloadJsonBackup(state);
    setFeedback({type: 'ok', text: 'Copia de seguridad descargada correctamente.'});
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const migrated = validateAndMigrateState(parsed);
      onImportState(migrated);
      setFeedback({
        type: 'ok',
        text: 'Copia de seguridad restaurada. Todos tus días y viajes están cargados.',
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'El archivo seleccionado no es una copia de seguridad válida (.json).',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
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
              Copia de seguridad y CSV
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-stone-500 dark:text-zinc-400">
              Todo se guarda automáticamente en este dispositivo sin registro. Exporta tus gastos en
              CSV o guarda una copia completa.
            </p>
          </div>
          <PWAInstallButton />
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onOpenPdfViewer}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap"
          >
            <Eye className="h-4 w-4" />
            <span>Visor PDF (agencia)</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-stone-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 whitespace-nowrap"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Exportar gastos en CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 transition-colors hover:bg-stone-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>Exportar copia (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 transition-colors hover:bg-stone-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
          >
            <Upload className="h-4 w-4" />
            <span>Importar copia</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
            aria-label="Seleccionar archivo de copia de seguridad JSON"
          />
        </div>

        {feedback && (
          <p
            role="status"
            className={`mt-4 text-xs font-medium ${
              feedback.type === 'ok'
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-700 dark:text-red-400'
            }`}
          >
            {feedback.text}
          </p>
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
