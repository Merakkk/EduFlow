import React, { useState } from 'react';
import { Bell, Check, Menu, Moon, Sun } from 'lucide-react';
import type { ActiveTab, Course, Task } from '../types';
import {
  formatIndonesianDayMonth,
  getDayDifference,
  getDeadlineAlert,
} from '../utils/dateHelpers';

const TAB_LABELS: Record<ActiveTab, string> = {
  dashboard: 'Ringkasan',
  courses: 'Mata Kuliah',
  tasks: 'Tugas',
  calendar: 'Kalender',
  semester: 'Semester dan Nilai',
  planner: 'Susun Jadwal',
};

interface HeaderProps {
  activeTab: ActiveTab;
  courses: Course[];
  tasks: Task[];
  todayStr: string;
  onQuickToggleTaskStatus: (taskId: string) => void;
  onOpenMobileMenu: () => void;
  isCloudSynced: boolean;
  isLocalGuest: boolean;
  syncError: string | null;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export default function Header({
  activeTab,
  courses,
  tasks,
  todayStr,
  onQuickToggleTaskStatus,
  onOpenMobileMenu,
  isCloudSynced,
  isLocalGuest,
  syncError,
  darkMode,
  onToggleDarkMode,
}: HeaderProps) {
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const alertTasks = tasks
    .filter((t) => t.status !== 'Selesai')
    .map((t) => ({
      task: t,
      course: courses.find((c) => c.id === t.courseId),
      alert: getDeadlineAlert(t.deadline, todayStr, t.status),
    }))
    .filter((item) => item.alert !== null)
    .sort(
      (a, b) =>
        getDayDifference(a.task.deadline, todayStr) -
        getDayDifference(b.task.deadline, todayStr),
    );

  const statusText = isLocalGuest
    ? 'Mode lokal'
    : isCloudSynced
      ? 'Tersinkronisasi'
      : syncError
        ? 'Offline'
        : 'Menghubungkan';

  const statusDotColor = isLocalGuest
    ? 'var(--ef-control)'
    : isCloudSynced
      ? 'var(--ef-positive)'
      : syncError
        ? 'var(--ef-warning)'
        : 'var(--ef-control)';

  return (
    <header
      className="sticky top-0 z-30 h-14 px-4 sm:px-8 lg:px-10 bg-[var(--ef-ground)]/95 border-b border-[var(--ef-rule)] md:border-b-0 flex items-center justify-between gap-4"
      id="app-header"
    >
      {/* Left: Mobile menu + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu navigasi"
          className="md:hidden h-9 w-9 rounded-md border border-[var(--ef-border)] bg-[var(--ef-surface)] flex items-center justify-center text-[var(--ef-text)] cursor-pointer shrink-0"
        >
          <Menu className="h-4 w-4" />
        </button>
        <span className="text-xs font-medium text-[var(--ef-muted)] truncate">
          {TAB_LABELS[activeTab]}
        </span>
      </div>

      {/* Right: Utilities */}
      <div className="flex items-center gap-2">
        {/* Sync status */}
        <div
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md text-xs text-[var(--ef-muted)]"
          title={syncError ?? statusText}
        >
          <span
            className="h-1.5 w-1.5 rounded-full shrink-0"
            style={{ backgroundColor: statusDotColor }}
          />
          <span>{statusText}</span>
        </div>

        {/* Dark mode toggle */}
        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
          title={darkMode ? 'Mode terang' : 'Mode gelap'}
          id="dark-mode-toggle"
          className="h-8 w-8 rounded-md flex items-center justify-center text-[var(--ef-muted)] hover:text-[var(--ef-text)] hover:bg-[var(--ef-hover)] transition-colors cursor-pointer"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Notifications bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsNotifOpen((v) => !v)}
            aria-label="Notifikasi deadline"
            aria-expanded={isNotifOpen}
            id="notification-bell-btn"
            className={`relative h-8 w-8 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
              isNotifOpen
                ? 'bg-[var(--ef-active)] text-[var(--ef-text)]'
                : 'text-[var(--ef-muted)] hover:text-[var(--ef-text)] hover:bg-[var(--ef-hover)]'
            }`}
          >
            <Bell className="h-4 w-4" />
            {alertTasks.length > 0 && (
              <span
                className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: 'var(--ef-negative)' }}
              />
            )}
          </button>

          {isNotifOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setIsNotifOpen(false)}
                aria-hidden="true"
              />
              <div
                id="notification-pane"
                className="absolute right-0 mt-2 w-80 rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] shadow-lg z-50 overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-[var(--ef-rule)] flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--ef-text)]">
                    Pengingat deadline
                  </span>
                  <span className="text-xs text-[var(--ef-muted)] num">
                    {alertTasks.length} aktif
                  </span>
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-[var(--ef-rule)]">
                  {alertTasks.length > 0 ? (
                    alertTasks.map(({ task, course, alert }) => (
                      <div key={task.id} className="p-3.5 flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-0.5">
                          <p
                            className="text-xs font-medium num"
                            style={{
                              color:
                                alert?.type === 'danger'
                                  ? 'var(--ef-negative)'
                                  : alert?.type === 'warning'
                                    ? 'var(--ef-warning)'
                                    : 'var(--ef-accent-ink)',
                            }}
                          >
                            {alert?.text} · {formatIndonesianDayMonth(task.deadline)}
                          </p>
                          <p className="text-sm font-medium text-[var(--ef-text)] truncate">
                            {task.title}
                          </p>
                          <p className="text-xs text-[var(--ef-muted)] truncate">
                            {course?.name ?? 'Mata kuliah'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onQuickToggleTaskStatus(task.id)}
                          aria-label={`Selesaikan ${task.title}`}
                          title="Tandai selesai"
                          className="h-7 w-7 rounded-md border border-[var(--ef-control)] hover:bg-[var(--ef-hover)] flex items-center justify-center text-[var(--ef-muted)] hover:text-[var(--ef-text)] shrink-0 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="p-5 text-center text-xs text-[var(--ef-muted)]">
                      Tidak ada deadline dalam 7 hari ke depan.
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
