import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Plus } from 'lucide-react';
import type { ActiveTab, Course, Task } from '../types';
import { COLOR_PRESETS } from '../data/initialData';
import {
  formatGpa,
  getCourseSchedules,
  type AcademicOverview,
} from '../utils/academic';
import {
  formatIndonesianDate,
  formatIndonesianDayMonth,
  formatIndonesianMonthYear,
  getDayDifference,
  getDeadlineAlert,
  getWeekDates,
} from '../utils/dateHelpers';

interface DashboardProps {
  courses: Course[];
  tasks: Task[];
  todayStr: string;
  currentSemester: number;
  academicOverview: AcademicOverview;
  onNavigate: (tab: ActiveTab) => void;
  onAddTaskClick: () => void;
  onQuickToggleTaskStatus: (taskId: string) => void;
}

export default function Dashboard({
  courses,
  tasks,
  todayStr,
  currentSemester,
  academicOverview,
  onNavigate,
  onAddTaskClick,
  onQuickToggleTaskStatus,
}: DashboardProps) {
  const weekDays = getWeekDates(todayStr, todayStr);
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr);

  useEffect(() => {
    setSelectedDateStr(todayStr);
  }, [todayStr]);

  const selectedDayInfo =
    weekDays.find((d) => d.dateStr === selectedDateStr) ??
    weekDays.find((d) => d.isToday) ??
    weekDays[0];

  const currentSemCourses = courses.filter(
    (c) => (c.semester ?? currentSemester) === currentSemester,
  );

  // Schedules for the selected day in the week strip
  const selectedDaySchedules = currentSemCourses
    .flatMap((course) =>
      getCourseSchedules(course)
        .filter((s) => s.day === selectedDayInfo.dayFull)
        .map((schedule) => ({ course, schedule })),
    )
    .sort((a, b) => a.schedule.timeStart.localeCompare(b.schedule.timeStart));

  // Today's class count for the header summary
  const todayInfo = weekDays.find((d) => d.isToday) ?? weekDays[0];
  const todayClassCount = currentSemCourses.reduce(
    (count, course) =>
      count + getCourseSchedules(course).filter((s) => s.day === todayInfo.dayFull).length,
    0,
  );

  // Active tasks sorted by nearest deadline
  const activeTasks = tasks
    .filter((t) => t.status !== 'Selesai')
    .sort((a, b) => a.deadline.localeCompare(b.deadline));

  const upcomingDeadlines = activeTasks.slice(0, 3);
  const priorityTasks = activeTasks.slice(0, 3);

  const weekStartNum = String(weekDays[0].dayNum).padStart(2, '0');
  const weekEndNum = String(weekDays[6].dayNum).padStart(2, '0');

  return (
    <div className="space-y-6" id="dashboard-container">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--ef-text)]">
            Ringkasan
          </h1>
          <p className="text-sm text-[var(--ef-muted)] num">
            {formatIndonesianDate(todayStr)} · {todayClassCount} kelas hari ini ·{' '}
            {activeTasks.length} tugas aktif
          </p>
        </div>
        <button
          type="button"
          onClick={onAddTaskClick}
          id="quick-add-task-btn"
          className="h-9 px-4 rounded-md bg-[var(--ef-accent)] hover:bg-[var(--ef-accent-hover)] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah tugas</span>
        </button>
      </div>

      {/* Week Strip */}
      <section
        aria-label="Pemilih pekan"
        className="rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] px-4 py-3 flex flex-col md:flex-row md:items-center gap-3 md:gap-6"
      >
        <div className="shrink-0 md:w-36">
          <p className="text-sm font-semibold text-[var(--ef-text)]">
            {formatIndonesianMonthYear(todayStr)}
          </p>
          <p className="text-xs text-[var(--ef-muted)] num">
            Pekan {weekStartNum}–{weekEndNum}
          </p>
        </div>

        <div className="grid grid-cols-7 gap-1.5 flex-1">
          {weekDays.map((day) => {
            const isSelected = day.dateStr === selectedDayInfo.dateStr;
            const hasClass = currentSemCourses.some((c) =>
              getCourseSchedules(c).some((s) => s.day === day.dayFull),
            );
            const hasDeadline = activeTasks.some((t) => t.deadline === day.dateStr);

            return (
              <button
                key={day.dateStr}
                type="button"
                onClick={() => setSelectedDateStr(day.dateStr)}
                className={`rounded-lg px-2 py-2 text-left transition-colors cursor-pointer flex flex-col justify-between min-h-[54px] ${
                  isSelected
                    ? 'bg-[var(--ef-accent-soft)] text-[var(--ef-accent-ink)]'
                    : 'hover:bg-[var(--ef-hover)] text-[var(--ef-text)]'
                }`}
              >
                <span
                  className={`text-xs ${
                    isSelected ? 'text-[var(--ef-accent-ink)] font-medium' : 'text-[var(--ef-muted)]'
                  }`}
                >
                  {day.dayShort}
                </span>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-sm font-semibold num">{day.dayNum}</span>
                  <span className="flex items-center gap-1">
                    {hasClass && (
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: isSelected ? 'var(--ef-accent)' : 'var(--ef-control)',
                        }}
                        title="Ada kelas"
                      />
                    )}
                    {hasDeadline && (
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: 'var(--ef-warning)' }}
                        title="Ada deadline tugas"
                      />
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Row 1: Agenda (8 cols) + Deadline terdekat (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Agenda panel */}
        <section className="lg:col-span-8 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--ef-text)]">
              {selectedDayInfo.isToday ? 'Agenda hari ini' : `Agenda ${selectedDayInfo.dayFull}`}
            </h2>
            <span className="text-[13px] font-medium text-[var(--ef-muted)] bg-[var(--ef-tonal)] px-2.5 py-1 rounded-md num">
              {selectedDaySchedules.length} kelas
            </span>
          </div>

          <div
            className="rounded-xl bg-[var(--ef-tonal)] border border-[var(--ef-border)] p-5"
            id="dashboard-schedule-panel"
          >
            {selectedDaySchedules.length > 0 ? (
              <div className="divide-y divide-[var(--ef-border)]">
                {selectedDaySchedules.map(({ course, schedule }) => {
                  const preset = COLOR_PRESETS[course.color] ?? COLOR_PRESETS.indigo;
                  return (
                    <div
                      key={`${course.id}-${schedule.id}`}
                      className="py-4 first:pt-1 last:pb-1 flex items-stretch gap-4"
                    >
                      <div className="w-14 shrink-0 num text-[13px] pt-0.5">
                        <div className="text-sm font-semibold text-[var(--ef-text)]">
                          {schedule.timeStart.replace(':', '.')}
                        </div>
                        <div className="text-[var(--ef-muted)] mt-0.5">
                          {schedule.timeEnd.replace(':', '.')}
                        </div>
                      </div>

                      <div
                        className="w-0.5 rounded-full shrink-0"
                        style={{ backgroundColor: preset.rawHex }}
                        aria-hidden="true"
                      />

                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-[13px] text-[var(--ef-muted)] num">
                          {course.code} · {course.sks ?? 3} SKS
                        </p>
                        <h3 className="text-base font-semibold text-[var(--ef-text)] leading-snug">
                          {course.name}
                        </h3>
                        <p className="text-[13px] text-[var(--ef-muted)]">{course.lecturer}</p>
                        <p className="text-[13px] text-[var(--ef-faint)]">{schedule.room}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="min-h-[140px] flex flex-col items-start justify-center gap-2 py-4">
                <p className="text-sm font-medium text-[var(--ef-text)]">
                  Tidak ada jadwal kuliah pada hari {selectedDayInfo.dayFull}.
                </p>
                <p className="text-[13px] text-[var(--ef-muted)]">
                  Pilih hari lain pada bilah pekan di atas atau tambahkan jadwal di halaman Mata
                  Kuliah.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('courses')}
                  className="mt-1 text-[13px] font-medium text-[var(--ef-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Kelola mata kuliah</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Deadline terdekat */}
        <section className="lg:col-span-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--ef-text)]">Deadline terdekat</h2>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-[13px] font-medium text-[var(--ef-muted)] hover:text-[var(--ef-text)] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Lihat kalender</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div
            className="rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] p-5"
            id="dashboard-deadlines-panel"
          >
            {upcomingDeadlines.length > 0 ? (
              <div className="divide-y divide-[var(--ef-rule)]">
                {upcomingDeadlines.map((task) => {
                  const course = courses.find((c) => c.id === task.courseId);
                  const alert = getDeadlineAlert(task.deadline, todayStr, task.status);
                  const diff = getDayDifference(task.deadline, todayStr);

                  let urgencyColor = 'var(--ef-muted)';
                  if (diff <= 1) urgencyColor = 'var(--ef-negative)';
                  else if (diff <= 3) urgencyColor = 'var(--ef-warning)';

                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => onNavigate('tasks')}
                      className="w-full text-left py-3 first:pt-0 last:pb-0 space-y-1 hover:opacity-80 transition-opacity cursor-pointer"
                    >
                      <p className="text-[13px] font-medium num" style={{ color: urgencyColor }}>
                        {alert ? alert.shortText : `${diff} hari lagi`} ·{' '}
                        {formatIndonesianDayMonth(task.deadline)}
                      </p>
                      <p className="text-sm font-semibold text-[var(--ef-text)] leading-snug">
                        {task.title}
                      </p>
                      <p className="text-[13px] text-[var(--ef-muted)]">
                        {course?.name ?? 'Mata kuliah'}
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="min-h-[140px] flex flex-col justify-center gap-1.5">
                <p className="text-sm font-medium text-[var(--ef-text)]">
                  Tidak ada deadline aktif.
                </p>
                <p className="text-[13px] text-[var(--ef-muted)]">
                  Semua tugas telah selesai atau belum ada tugas yang dicatat.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Main Row 2: Tugas yang perlu perhatian (8 cols) + Semester berjalan (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Active tasks checklist */}
        <section className="lg:col-span-8 rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--ef-text)]">
              Tugas yang perlu perhatian
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="text-[13px] font-medium text-[var(--ef-muted)] hover:text-[var(--ef-text)] cursor-pointer"
            >
              Lihat semua
            </button>
          </div>

          {priorityTasks.length > 0 ? (
            <div className="divide-y divide-[var(--ef-rule)]">
              {priorityTasks.map((task) => {
                const course = courses.find((c) => c.id === task.courseId);
                const isDone = task.status === 'Selesai';
                return (
                  <div
                    key={task.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => onQuickToggleTaskStatus(task.id)}
                        aria-label={`Tandai selesai: ${task.title}`}
                        className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          isDone
                            ? 'bg-[var(--ef-accent)] border-[var(--ef-accent)] text-white'
                            : 'border-[var(--ef-control)] hover:border-[var(--ef-accent)]'
                        }`}
                      >
                        {isDone && <Check className="h-3 w-3" />}
                      </button>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--ef-text)] truncate">
                          {task.title}
                        </p>
                        <p className="text-[13px] text-[var(--ef-muted)] truncate">
                          {course?.name ?? 'Mata kuliah'} · {formatIndonesianDayMonth(task.deadline)}
                        </p>
                      </div>
                    </div>

                    <span
                      className="text-[13px] font-medium px-2.5 py-1 rounded-md shrink-0"
                      style={
                        task.status === 'Proses'
                          ? {
                              backgroundColor: 'var(--ef-accent-soft)',
                              color: 'var(--ef-accent-ink)',
                            }
                          : {
                              backgroundColor: 'var(--ef-tonal)',
                              color: 'var(--ef-muted)',
                            }
                      }
                    >
                      {task.status}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-6 text-sm text-[var(--ef-muted)]">
              Belum ada tugas aktif. Klik <strong className="text-[var(--ef-text)]">Tambah tugas</strong> untuk mencatat tugas baru.
            </div>
          )}
        </section>

        {/* Semester berjalan card */}
        <section className="lg:col-span-4 rounded-xl bg-[var(--ef-tonal)] border border-[var(--ef-border)] p-5 flex flex-col gap-5">
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-[var(--ef-text)]">Semester berjalan</h2>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <p className="text-2xl font-semibold text-[var(--ef-text)] num">
                  {currentSemester}
                </p>
                <p className="text-[13px] text-[var(--ef-muted)] mt-0.5">Semester</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-[var(--ef-text)] num">
                  {academicOverview.currentSemesterSks}
                </p>
                <p className="text-[13px] text-[var(--ef-muted)] mt-0.5">SKS diambil</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-[var(--ef-text)] num">
                  {formatGpa(academicOverview.cumulativeIPK)}
                </p>
                <p className="text-[13px] text-[var(--ef-muted)] mt-0.5">IPK</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('semester')}
            className="pt-3 border-t border-[var(--ef-border)] flex items-center justify-between text-[13px] font-medium text-[var(--ef-muted)] hover:text-[var(--ef-text)] cursor-pointer"
          >
            <span className="num">
              {academicOverview.currentSemesterCourseCount} mata kuliah ·{' '}
              {academicOverview.totalCompletedSks} SKS selesai
            </span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </button>
        </section>
      </div>
    </div>
  );
}
