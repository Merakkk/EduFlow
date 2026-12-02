import React, { useState } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { Course, Task } from '../types';
import { getCourseSchedules } from '../utils/academic';
import {
  formatIndonesianDayMonth,
  getDayDifference,
  getDeadlineAlert,
  getIndonesianDayName,
  parseLocalDate,
} from '../utils/dateHelpers';

interface KalenderProps {
  courses: Course[];
  tasks: Task[];
  todayStr: string;
  currentSemester: number;
  onAddTaskClick: () => void;
  onNavigateToTasks: () => void;
  onQuickToggleTaskStatus: (taskId: string) => void;
}

const SHORT_DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;
const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

function abbreviateTitle(text: string, maxLen = 11): string {
  const clean = text.trim();
  if (clean.length <= maxLen) return clean;
  const words = clean.split(/\s+/);
  if (words[0].length <= maxLen) return words[0];
  return `${clean.slice(0, maxLen - 1)}…`;
}

export default function Kalender({
  courses,
  tasks,
  todayStr,
  currentSemester,
  onAddTaskClick,
  onNavigateToTasks,
  onQuickToggleTaskStatus,
}: KalenderProps) {
  const initialDate = parseLocalDate(todayStr);
  const [currentYear, setCurrentYear] = useState(initialDate.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(initialDate.getMonth());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr);

  const currentSemCourses = courses.filter(
    (c) => (c.semester ?? currentSemester) === currentSemester,
  );

  const getSchedulesForDate = (dateStr: string) => {
    const dayName = getIndonesianDayName(dateStr);
    return currentSemCourses
      .flatMap((course) =>
        getCourseSchedules(course)
          .filter((s) => s.day === dayName)
          .map((schedule) => ({ course, schedule })),
      )
      .sort((a, b) => a.schedule.timeStart.localeCompare(b.schedule.timeStart));
  };

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleGoToday = () => {
    const d = parseLocalDate(todayStr);
    setCurrentYear(d.getFullYear());
    setCurrentMonth(d.getMonth());
    setSelectedDateStr(todayStr);
  };

  // Build 42-cell grid starting on Monday
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const rawFirstDay = new Date(currentYear, currentMonth, 1).getDay(); // 0=Sun..6=Sat
  const firstDayOffset = rawFirstDay === 0 ? 6 : rawFirstDay - 1;

  const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
  const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
  const daysInPrevMonth = new Date(prevYear, prevMonth + 1, 0).getDate();

  const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1;
  const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;

  const cells: { day: number; inCurrentMonth: boolean; dateStr: string }[] = [];

  for (let i = firstDayOffset - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i;
    cells.push({
      day,
      inCurrentMonth: false,
      dateStr: `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      day,
      inCurrentMonth: true,
      dateStr: `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    });
  }
  let nextDay = 1;
  while (cells.length < 42) {
    cells.push({
      day: nextDay,
      inCurrentMonth: false,
      dateStr: `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(nextDay).padStart(2, '0')}`,
    });
    nextDay += 1;
  }

  const selectedSchedules = getSchedulesForDate(selectedDateStr);
  const selectedTasks = tasks.filter((t) => t.deadline === selectedDateStr);
  const selectedDateObj = parseLocalDate(selectedDateStr);
  const selectedHeader = `${getIndonesianDayName(selectedDateStr)}, ${selectedDateObj.getDate()} ${MONTH_NAMES[selectedDateObj.getMonth()]}`;

  // Nearest upcoming active deadline
  const nextDeadline = tasks
    .filter((t) => t.status !== 'Selesai')
    .sort((a, b) => a.deadline.localeCompare(b.deadline))[0] ?? null;
  const nextDeadlineCourse = nextDeadline
    ? courses.find((c) => c.id === nextDeadline.courseId) ?? null
    : null;

  return (
    <div className="space-y-6" id="calendar-view">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--ef-text)]">Kalender</h1>
          <p className="text-sm text-[var(--ef-muted)]">
            {MONTH_NAMES[currentMonth]} {currentYear} · Jadwal kuliah dan deadline dalam satu
            kalender
          </p>
        </div>
        <button
          type="button"
          onClick={onAddTaskClick}
          className="h-9 px-4 rounded-md bg-[var(--ef-accent)] hover:bg-[var(--ef-accent-hover)] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah tugas</span>
        </button>
      </div>

      {/* Controls & Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-base font-semibold text-[var(--ef-text)] min-w-[140px]">
            {MONTH_NAMES[currentMonth]} {currentYear}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Bulan sebelumnya"
              className="h-8 w-8 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] hover:bg-[var(--ef-hover)] flex items-center justify-center text-[var(--ef-text)] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Bulan berikutnya"
              className="h-8 w-8 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] hover:bg-[var(--ef-hover)] flex items-center justify-center text-[var(--ef-text)] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleGoToday}
              className="h-8 px-3 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] hover:bg-[var(--ef-hover)] text-xs font-medium text-[var(--ef-text)] cursor-pointer"
            >
              Hari ini
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium"
            style={{
              backgroundColor: 'var(--ef-accent-soft)',
              color: 'var(--ef-accent-ink)',
            }}
          >
            <span className="h-2.5 w-0.5 rounded-full bg-[var(--ef-accent)]" />
            Jadwal kuliah
          </span>
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium"
            style={{
              backgroundColor: 'var(--ef-warning-bg)',
              color: 'var(--ef-warning-ink)',
            }}
          >
            <span className="h-2.5 w-0.5 rounded-full bg-[var(--ef-warning)]" />
            Deadline tugas
          </span>
        </div>
      </div>

      {/* Main Split: Calendar Grid (8 cols) + Selected Date Detail (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Calendar Grid */}
        <div className="lg:col-span-8 space-y-2">
          <div className="grid grid-cols-7 text-xs font-medium text-[var(--ef-muted)] px-1">
            {SHORT_DAYS.map((day) => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
          </div>

          <div
            className="grid grid-cols-7 rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] overflow-hidden"
            id="calendar-grid-card"
          >
            {cells.map((cell, idx) => {
              const cellSchedules = cell.inCurrentMonth ? getSchedulesForDate(cell.dateStr) : [];
              const cellTasks = tasks.filter((t) => t.deadline === cell.dateStr);
              const isSelected = cell.dateStr === selectedDateStr;
              const isToday = cell.dateStr === todayStr;

              return (
                <button
                  key={`${cell.dateStr}-${idx}`}
                  type="button"
                  onClick={() => setSelectedDateStr(cell.dateStr)}
                  className={`min-h-[76px] sm:min-h-[92px] p-2 text-left border-b border-r border-[var(--ef-rule)] flex flex-col justify-between transition-colors cursor-pointer ${
                    idx % 7 === 6 ? 'border-r-0' : ''
                  } ${idx >= 35 ? 'border-b-0' : ''} ${
                    isSelected
                      ? 'bg-[var(--ef-accent-soft)]'
                      : !cell.inCurrentMonth
                        ? 'bg-[var(--ef-ground)]/70 text-[var(--ef-faint)]'
                        : 'bg-[var(--ef-surface)] hover:bg-[var(--ef-ground)]/60'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs num inline-flex items-center justify-center ${
                        isToday
                          ? 'h-5 w-5 rounded-full bg-[var(--ef-accent)] text-white font-semibold'
                          : isSelected
                            ? 'font-semibold text-[var(--ef-accent-ink)]'
                            : cell.inCurrentMonth
                              ? 'font-medium text-[var(--ef-text)]'
                              : 'text-[var(--ef-faint)]'
                      }`}
                    >
                      {cell.day}
                    </span>

                    {/* Mobile dots */}
                    <span className="flex sm:hidden items-center gap-0.5">
                      {cellSchedules.length > 0 && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--ef-accent)]" />
                      )}
                      {cellTasks.length > 0 && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--ef-warning)]" />
                      )}
                    </span>
                  </div>

                  {/* Desktop markers */}
                  <div className="hidden sm:flex flex-col gap-1 w-full mt-1">
                    {cellSchedules.length > 0 && (
                      <div className="flex items-center gap-1.5 text-[11px] leading-tight text-[var(--ef-accent-ink)] truncate">
                        <span className="h-2.5 w-0.5 rounded-full bg-[var(--ef-accent)] shrink-0" />
                        <span className="truncate font-medium">
                          {cellSchedules.length > 1
                            ? `${cellSchedules.length} kelas`
                            : abbreviateTitle(cellSchedules[0].course.name)}
                        </span>
                      </div>
                    )}
                    {cellTasks.slice(0, 1).map((t) => {
                      const done = t.status === 'Selesai';
                      return (
                        <div
                          key={t.id}
                          className="flex items-center gap-1.5 text-[11px] leading-tight truncate"
                          style={{
                            color: done ? 'var(--ef-faint)' : 'var(--ef-warning-ink)',
                          }}
                        >
                          <span
                            className="h-2.5 w-0.5 rounded-full shrink-0"
                            style={{
                              backgroundColor: done ? 'var(--ef-control)' : 'var(--ef-warning)',
                            }}
                          />
                          <span className={`truncate font-medium ${done ? 'line-through' : ''}`}>
                            {abbreviateTitle(t.title)}
                          </span>
                        </div>
                      );
                    })}
                    {cellTasks.length > 1 && (
                      <span className="text-[11px] text-[var(--ef-muted)] num pl-2">
                        +{cellTasks.length - 1} tugas
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <p className="text-xs text-[var(--ef-muted)]">
            Pilih tanggal pada kalender untuk melihat jadwal kelas dan daftar deadline pada hari
            tersebut.
          </p>
        </div>

        {/* Right rail: Selected date detail + Next deadline */}
        <aside className="lg:col-span-4 space-y-4">
          {/* Selected date agenda */}
          <div className="rounded-xl bg-[var(--ef-tonal)] border border-[var(--ef-border)] p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--ef-text)]">{selectedHeader}</h2>
              <p className="text-xs text-[var(--ef-muted)] mt-0.5 num">
                {selectedSchedules.length} kelas ·{' '}
                {selectedTasks.length > 0
                  ? `${selectedTasks.length} deadline`
                  : 'tidak ada deadline'}
              </p>
            </div>

            {selectedSchedules.length > 0 && (
              <div className="divide-y divide-[var(--ef-border)]">
                {selectedSchedules.map(({ course, schedule }) => (
                  <div key={`${course.id}-${schedule.id}`} className="py-3 first:pt-0 last:pb-0">
                    <p className="text-xs font-medium text-[var(--ef-accent-ink)] num">
                      {schedule.timeStart.replace(':', '.')}–{schedule.timeEnd.replace(':', '.')}
                    </p>
                    <p className="text-sm font-semibold text-[var(--ef-text)] mt-0.5">
                      {course.name}
                    </p>
                    <p className="text-xs text-[var(--ef-muted)]">{schedule.room}</p>
                  </div>
                ))}
              </div>
            )}

            {selectedTasks.length > 0 && (
              <div className="pt-3 border-t border-[var(--ef-border)] space-y-2.5">
                <p className="text-xs font-medium text-[var(--ef-muted)]">Deadline pada tanggal ini</p>
                {selectedTasks.map((task) => {
                  const course = courses.find((c) => c.id === task.courseId);
                  const isDone = task.status === 'Selesai';
                  return (
                    <div
                      key={task.id}
                      className="rounded-lg bg-[var(--ef-surface)] border border-[var(--ef-border)] p-3 flex items-start gap-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => onQuickToggleTaskStatus(task.id)}
                        aria-label={`Ubah status ${task.title}`}
                        className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                          isDone
                            ? 'bg-[var(--ef-accent)] border-[var(--ef-accent)] text-white'
                            : 'border-[var(--ef-control)] hover:border-[var(--ef-accent)]'
                        }`}
                      >
                        {isDone && <Check className="h-3 w-3" />}
                      </button>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium leading-snug ${
                            isDone
                              ? 'line-through text-[var(--ef-muted)]'
                              : 'text-[var(--ef-text)]'
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="text-xs text-[var(--ef-muted)] mt-0.5">
                          {course?.name ?? 'Mata kuliah'} · {task.status}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {selectedSchedules.length === 0 && selectedTasks.length === 0 && (
              <p className="text-xs text-[var(--ef-muted)] py-2">
                Tidak ada jadwal kelas maupun deadline tugas pada tanggal ini.
              </p>
            )}
          </div>

          {/* Next upcoming deadline */}
          <div className="rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] p-5 space-y-3">
            <p className="text-xs font-medium text-[var(--ef-muted)]">Deadline berikutnya</p>
            {nextDeadline ? (
              <div className="space-y-1.5">
                <p
                  className="text-xs font-medium num"
                  style={{
                    color:
                      getDayDifference(nextDeadline.deadline, todayStr) <= 1
                        ? 'var(--ef-negative)'
                        : 'var(--ef-warning)',
                  }}
                >
                  {getDeadlineAlert(nextDeadline.deadline, todayStr, nextDeadline.status)
                    ?.shortText ?? `${getDayDifference(nextDeadline.deadline, todayStr)} hari lagi`}{' '}
                  · {formatIndonesianDayMonth(nextDeadline.deadline)}
                </p>
                <p className="text-sm font-semibold text-[var(--ef-text)] leading-snug">
                  {nextDeadline.title}
                </p>
                <p className="text-xs text-[var(--ef-muted)]">
                  {nextDeadlineCourse?.name ?? 'Mata kuliah'}
                </p>
                <button
                  type="button"
                  onClick={onNavigateToTasks}
                  className="pt-2 text-xs font-medium text-[var(--ef-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Buka tugas</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <p className="text-xs text-[var(--ef-muted)]">
                Semua tugas telah selesai.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
