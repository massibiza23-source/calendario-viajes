import React from 'react';
import {BarChart3, CalendarDays, ClipboardList, Luggage, Settings} from 'lucide-react';

export type AppSectionId = 'calendario' | 'resumen' | 'viajes' | 'graficos' | 'ajustes';

interface BottomNavItem {
  id: AppSectionId;
  label: string;
  icon: React.ComponentType<{className?: string; strokeWidth?: number}>;
}

export const APP_SECTIONS: BottomNavItem[] = [
  {id: 'calendario', label: 'Calendario', icon: CalendarDays},
  {id: 'resumen', label: 'Resumen', icon: ClipboardList},
  {id: 'viajes', label: 'Viajes', icon: Luggage},
  {id: 'graficos', label: 'Gráficos', icon: BarChart3},
  {id: 'ajustes', label: 'Ajustes', icon: Settings},
];

interface BottomNavBarProps {
  activeSection: AppSectionId;
  onSelectSection: (section: AppSectionId) => void;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeSection,
  onSelectSection,
}) => {
  return (
    <nav
      aria-label="Navegación principal inferior"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95"
    >
      <div className="mx-auto grid h-14 max-w-3xl grid-cols-5 items-stretch px-1 sm:h-16 sm:px-4">
        {APP_SECTIONS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[44px] flex-col items-center justify-center gap-1 px-1 text-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 ${
                isActive
                  ? 'text-blue-700 dark:text-blue-400'
                  : 'text-stone-500 hover:text-stone-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute top-0 h-0.5 w-8 rounded-full transition-opacity duration-150 ${
                  isActive ? 'bg-blue-700 opacity-100 dark:bg-blue-400' : 'opacity-0'
                }`}
              />
              <Icon
                className="h-5 w-5 shrink-0"
                strokeWidth={isActive ? 2.25 : 1.75}
              />
              <span
                className={`text-[11px] leading-none tracking-tight whitespace-nowrap shrink-0 ${
                  isActive ? 'font-semibold' : 'font-medium'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
