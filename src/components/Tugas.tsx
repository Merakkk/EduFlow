import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Edit2, Plus, Search, Trash2, X } from 'lucide-react';
import type { Course, Priority, Task, TaskStatus } from '../types';
import {
  formatIndonesianDate,
  formatIndonesianDayMonth,
  getDayDifference,
  getDeadlineAlert,
} from '../utils/dateHelpers';

interface TugasProps {
  courses: Course[];
  tasks: Task[];
  todayStr: string;
  onAddTask: (task: Omit<Task, 'id'>) => void;
  onEditTask: (id: string, updated: Partial<Task>) => void;
  onDeleteTask: (id: string) => void;
  onImportQuickTask: boolean;
  onToggleQuickTaskDone: () => void;
}

type StatusTab = 'all' | TaskStatus;

export default function Tugas({
  courses,
  tasks,
  todayStr,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onImportQuickTask,
  onToggleQuickTaskDone,
}: TugasProps) {
  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCourse, setFilterCourse] = useState('all');
  const [filterPriority, setFilterPriority] = useState<'all' | Priority>('all');
  const [sortBy, setSortBy] = useState<'activeFirst' | 'deadlineAsc' | 'priorityHigh'>(
    'activeFirst',
  );
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(tasks[0]?.id ?? null);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<{ id: string; title: string } | null>(null);

  const [courseId, setCourseId] = useState(courses[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState(todayStr);
  const [priority, setPriority] = useState<Priority>('Sedang');
  const [status, setStatus] = useState<TaskStatus>('Belum Mulai');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (onImportQuickTask) {
      openAddModal();
      onToggleQuickTaskDone();
    }
  }, [onImportQuickTask]);

  const counts = {
    all: tasks.length,
    'Belum Mulai': tasks.filter((t) => t.status === 'Belum Mulai').length,
    Proses: tasks.filter((t) => t.status === 'Proses').length,
    Selesai: tasks.filter((t) => t.status === 'Selesai').length,
  };
  const activeCount = counts['Belum Mulai'] + counts.Proses;

  const filteredTasks = tasks
    .filter((t) => {
      const matchTab = statusTab === 'all' || t.status === statusTab;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q || t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
      const matchCourse = filterCourse === 'all' || t.courseId === filterCourse;
      const matchPriority = filterPriority === 'all' || t.priority === filterPriority;
      return matchTab && matchSearch && matchCourse && matchPriority;
    })
    .sort((a, b) => {
      if (sortBy === 'activeFirst') {
        const aDone = a.status === 'Selesai' ? 1 : 0;
        const bDone = b.status === 'Selesai' ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        return a.deadline.localeCompare(b.deadline);
      }
      if (sortBy === 'deadlineAsc') {
        return a.deadline.localeCompare(b.deadline);
      }
      const weight: Record<Priority, number> = { Tinggi: 3, Sedang: 2, Rendah: 1 };
      return weight[b.priority] - weight[a.priority] || a.deadline.localeCompare(b.deadline);
    });

  // Keep selectedTaskId valid
  useEffect(() => {
    if (filteredTasks.length === 0) {
      setSelectedTaskId(null);
    } else if (!selectedTaskId || !filteredTasks.some((t) => t.id === selectedTaskId)) {
      setSelectedTaskId(filteredTasks[0].id);
    }
  }, [filteredTasks, selectedTaskId]);

  const selectedTask = filteredTasks.find((t) => t.id === selectedTaskId) ?? null;
  const selectedCourse = selectedTask
    ? courses.find((c) => c.id === selectedTask.courseId) ?? null
    : null;

  const openAddModal = () => {
    setEditingTask(null);
    setCourseId(courses[0]?.id ?? '');
    setTitle('');
    setDescription('');
    setDeadline(todayStr);
    setPriority('Sedang');
    setStatus('Belum Mulai');
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (t: Task) => {
    setEditingTask(t);
    setCourseId(t.courseId);
    setTitle(t.title);
    setDescription(t.description);
    setDeadline(t.deadline);
    setPriority(t.priority);
    setStatus(t.status);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !courseId || !deadline) {
      setFormError('Judul tugas, mata kuliah, dan tanggal deadline wajib diisi.');
      return;
    }
    const payload = {
      courseId,
      title: title.trim(),
      description: description.trim(),
      deadline,
      priority,
      status,
    };
    if (editingTask) {
      onEditTask(editingTask.id, payload);
    } else {
      onAddTask(payload);
    }
    setIsModalOpen(false);
  };

  const getStatusPillStyle = (s: TaskStatus) => {
    if (s === 'Proses') {
      return { backgroundColor: 'var(--ef-accent-soft)', color: 'var(--ef-accent-ink)' };
    }
    if (s === 'Selesai') {
      return { backgroundColor: 'var(--ef-positive-bg)', color: 'var(--ef-positive-ink)' };
    }
    return { backgroundColor: 'var(--ef-tonal)', color: 'var(--ef-muted)' };
  };

  const getPriorityPillStyle = (p: Priority) => {
    if (p === 'Tinggi') {
      return { backgroundColor: 'var(--ef-warning-bg)', color: 'var(--ef-warning-ink)' };
    }
    return { backgroundColor: 'var(--ef-tonal)', color: 'var(--ef-muted)' };
  };

  const tabs: { key: StatusTab; label: string; count: number }[] = [
    { key: 'all', label: 'Semua', count: counts.all },
    { key: 'Belum Mulai', label: 'Belum mulai', count: counts['Belum Mulai'] },
    { key: 'Proses', label: 'Proses', count: counts.Proses },
    { key: 'Selesai', label: 'Selesai', count: counts.Selesai },
  ];

  return (
    <div className="space-y-6" id="tasks-manager-panel">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--ef-text)]">Tugas</h1>
          <p className="text-sm text-[var(--ef-muted)] num">
            {activeCount} tugas aktif · {counts.Proses} sedang dikerjakan · {counts.Selesai} selesai
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          disabled={courses.length === 0}
          id="btn-add-task-main"
          className="h-9 px-4 rounded-md bg-[var(--ef-accent)] hover:bg-[var(--ef-accent-hover)] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah tugas</span>
        </button>
      </div>

      {courses.length === 0 && (
        <div
          className="rounded-lg px-4 py-3 text-xs font-medium"
          style={{
            backgroundColor: 'var(--ef-warning-bg)',
            color: 'var(--ef-warning-ink)',
          }}
        >
          Tambahkan minimal satu mata kuliah terlebih dahulu sebelum membuat tugas baru.
        </div>
      )}

      {/* Underline Status Tabs */}
      <div className="border-b border-[var(--ef-border)] flex items-center gap-6 overflow-x-auto">
        {tabs.map((tab) => {
          const active = statusTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusTab(tab.key)}
              className={`pb-3 text-sm font-medium inline-flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'border-[var(--ef-accent)] text-[var(--ef-text)]'
                  : 'border-transparent text-[var(--ef-muted)] hover:text-[var(--ef-text)]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className="text-xs px-1.5 py-0.5 rounded num"
                style={
                  active
                    ? { backgroundColor: 'var(--ef-accent-soft)', color: 'var(--ef-accent-ink)' }
                    : { backgroundColor: 'var(--ef-tonal)', color: 'var(--ef-muted)' }
                }
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-[var(--ef-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul tugas"
            className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] pl-9 pr-3 text-sm text-[var(--ef-text)] placeholder:text-[var(--ef-faint)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter mata kuliah"
            value={filterCourse}
            onChange={(e) => setFilterCourse(e.target.value)}
            className="h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-3 text-xs font-medium text-[var(--ef-text)] cursor-pointer"
          >
            <option value="all">Semua mata kuliah</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter prioritas"
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value as 'all' | Priority)}
            className="h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-3 text-xs font-medium text-[var(--ef-text)] cursor-pointer"
          >
            <option value="all">Semua prioritas</option>
            <option value="Tinggi">Prioritas tinggi</option>
            <option value="Sedang">Prioritas sedang</option>
            <option value="Rendah">Prioritas rendah</option>
          </select>

          <select
            aria-label="Urutkan tugas"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'activeFirst' | 'deadlineAsc' | 'priorityHigh')
            }
            className="h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-3 text-xs font-medium text-[var(--ef-text)] cursor-pointer"
          >
            <option value="activeFirst">Aktif dahulu · deadline terdekat</option>
            <option value="deadlineAsc">Deadline terdekat</option>
            <option value="priorityHigh">Prioritas tertinggi</option>
          </select>
        </div>
      </div>

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Task list */}
        <div className="lg:col-span-8 rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] overflow-hidden">
          {filteredTasks.length > 0 ? (
            <>
              <div className="hidden sm:grid grid-cols-12 gap-3 px-4 py-2.5 border-b border-[var(--ef-rule)] text-xs font-medium text-[var(--ef-muted)]">
                <div className="col-span-7">Tugas / mata kuliah</div>
                <div className="col-span-3">Deadline</div>
                <div className="col-span-2 text-right">Status</div>
              </div>

              <div className="divide-y divide-[var(--ef-rule)]">
                {filteredTasks.map((task) => {
                  const course = courses.find((c) => c.id === task.courseId);
                  const isSelected = task.id === selectedTask?.id;
                  const isDone = task.status === 'Selesai';
                  const diff = getDayDifference(task.deadline, todayStr);
                  const deadlineColor =
                    !isDone && diff <= 1
                      ? 'var(--ef-negative)'
                      : !isDone && diff <= 3
                        ? 'var(--ef-warning)'
                        : 'var(--ef-text)';

                  return (
                    <div
                      key={task.id}
                      id={`task-card-${task.id}`}
                      onClick={() => setSelectedTaskId(task.id)}
                      className={`grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 px-4 py-3.5 items-center cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[var(--ef-accent-soft)]/60'
                          : 'hover:bg-[var(--ef-ground)]/60'
                      }`}
                    >
                      <div className="sm:col-span-7 flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditTask(task.id, {
                              status: isDone ? 'Belum Mulai' : 'Selesai',
                            });
                          }}
                          aria-label={isDone ? `Buka kembali ${task.title}` : `Selesaikan ${task.title}`}
                          className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                            isDone
                              ? 'bg-[var(--ef-accent)] border-[var(--ef-accent)] text-white'
                              : 'border-[var(--ef-control)] bg-[var(--ef-surface)] hover:border-[var(--ef-accent)]'
                          }`}
                        >
                          {isDone && <Check className="h-3 w-3" />}
                        </button>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium truncate ${
                              isDone
                                ? 'line-through text-[var(--ef-muted)]'
                                : 'text-[var(--ef-text)]'
                            }`}
                          >
                            {task.title}
                          </p>
                          <p className="text-xs text-[var(--ef-muted)] truncate mt-0.5">
                            {course?.name ?? 'Mata kuliah'}
                          </p>
                        </div>
                      </div>

                      <div className="sm:col-span-3 pl-7 sm:pl-0 text-xs num">
                        <p className="font-medium" style={{ color: deadlineColor }}>
                          {formatIndonesianDayMonth(task.deadline)}
                        </p>
                        <p className="text-[var(--ef-muted)]">Prioritas {task.priority.toLowerCase()}</p>
                      </div>

                      <div className="sm:col-span-2 pl-7 sm:pl-0 flex sm:justify-end">
                        <span
                          className="text-xs font-medium px-2.5 py-1 rounded-md"
                          style={getStatusPillStyle(task.status)}
                        >
                          {task.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="px-4 py-2.5 border-t border-[var(--ef-rule)] text-xs text-[var(--ef-muted)] num">
                Menampilkan {filteredTasks.length} dari {tasks.length} tugas
              </div>
            </>
          ) : (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-medium text-[var(--ef-text)]">
                Tidak ada tugas pada tampilan ini.
              </p>
              <p className="text-xs text-[var(--ef-muted)]">
                Ubah filter di atas atau tambahkan tugas baru untuk mulai mencatat deadline.
              </p>
            </div>
          )}
        </div>

        {/* Right: Detail tugas panel */}
        <aside className="lg:col-span-4 rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] p-5">
          {selectedTask ? (
            <div className="space-y-4">
              <p className="text-xs font-medium text-[var(--ef-muted)]">Detail tugas</p>

              <div className="space-y-2.5">
                <h2 className="text-base font-semibold text-[var(--ef-text)] leading-snug">
                  {selectedTask.title}
                </h2>
                <div className="flex flex-wrap gap-2">
                  <span
                    className="text-xs font-medium px-2.5 py-1 rounded-md"
                    style={getStatusPillStyle(selectedTask.status)}
                  >
                    {selectedTask.status}
                  </span>
                  <span
                    className="text-xs font-medium px-2.5 py-1 rounded-md"
                    style={getPriorityPillStyle(selectedTask.priority)}
                  >
                    Prioritas {selectedTask.priority.toLowerCase()}
                  </span>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-[var(--ef-rule)] text-sm">
                <div>
                  <p className="text-xs text-[var(--ef-muted)]">Mata kuliah</p>
                  <p className="font-medium text-[var(--ef-text)] mt-0.5">
                    {selectedCourse ? `${selectedCourse.code} · ${selectedCourse.name}` : '—'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[var(--ef-muted)]">Deadline</p>
                  <p className="font-medium text-[var(--ef-text)] mt-0.5 num">
                    {formatIndonesianDate(selectedTask.deadline)}
                  </p>
                  {(() => {
                    const alert = getDeadlineAlert(
                      selectedTask.deadline,
                      todayStr,
                      selectedTask.status,
                    );
                    if (!alert) return null;
                    return (
                      <p
                        className="text-xs font-medium mt-0.5"
                        style={{
                          color:
                            alert.type === 'danger'
                              ? 'var(--ef-negative)'
                              : alert.type === 'warning'
                                ? 'var(--ef-warning)'
                                : 'var(--ef-accent-ink)',
                        }}
                      >
                        {alert.text}
                      </p>
                    );
                  })()}
                </div>

                <div>
                  <p className="text-xs text-[var(--ef-muted)]">Deskripsi</p>
                  <p className="text-sm text-[var(--ef-text)] mt-0.5 leading-relaxed">
                    {selectedTask.description || 'Belum ada deskripsi tambahan.'}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-[var(--ef-rule)] space-y-2">
                <button
                  type="button"
                  onClick={() =>
                    onEditTask(selectedTask.id, {
                      status: selectedTask.status === 'Selesai' ? 'Belum Mulai' : 'Selesai',
                    })
                  }
                  className="w-full h-9 px-3 rounded-md bg-[var(--ef-accent)] hover:bg-[var(--ef-accent-hover)] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                  <span>
                    {selectedTask.status === 'Selesai' ? 'Buka kembali tugas' : 'Tandai selesai'}
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(selectedTask)}
                    className="h-9 px-3 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] hover:bg-[var(--ef-hover)] text-sm font-medium text-[var(--ef-text)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    <span>Edit tugas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setTaskToDelete({ id: selectedTask.id, title: selectedTask.title })
                    }
                    className="h-9 px-3 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] hover:bg-[var(--ef-negative-bg)] hover:text-[var(--ef-negative)] text-sm font-medium text-[var(--ef-muted)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-10 text-center space-y-1">
              <p className="text-sm font-medium text-[var(--ef-text)]">Pilih tugas</p>
              <p className="text-xs text-[var(--ef-muted)]">
                Klik salah satu tugas di daftar untuk melihat rincian dan mengubah statusnya.
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* Add/Edit Task Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
          role="dialog"
          aria-modal="true"
          id="task-modal"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--ef-rule)]">
              <h2 className="text-base font-semibold text-[var(--ef-text)]">
                {editingTask ? 'Edit tugas' : 'Tambah tugas'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Tutup"
                className="h-8 w-8 rounded-md flex items-center justify-center text-[var(--ef-muted)] hover:bg-[var(--ef-hover)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div
                  className="flex items-center gap-2 px-3 py-2.5 rounded-md text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--ef-negative-bg)',
                    color: 'var(--ef-negative-ink)',
                  }}
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--ef-text)] block">
                  Mata kuliah
                </label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  required
                  className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-3 text-sm text-[var(--ef-text)]"
                >
                  <option value="" disabled>
                    Pilih mata kuliah
                  </option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} · {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--ef-text)] block">
                  Judul tugas
                </label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  placeholder="Analisis Kebutuhan Sistem CRM"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-3 text-sm text-[var(--ef-text)]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--ef-text)] block">
                  Deskripsi (opsional)
                </label>
                <textarea
                  rows={3}
                  maxLength={600}
                  placeholder="Rincian instruksi, format berkas, atau catatan pengumpulan."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-3 py-2 text-sm text-[var(--ef-text)] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--ef-text)] block">
                    Deadline
                  </label>
                  <input
                    type="date"
                    required
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-2.5 text-sm text-[var(--ef-text)] num"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--ef-text)] block">
                    Prioritas
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as Priority)}
                    className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-2.5 text-sm text-[var(--ef-text)]"
                  >
                    <option value="Tinggi">Tinggi</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Rendah">Rendah</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--ef-text)] block">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-2.5 text-sm text-[var(--ef-text)]"
                  >
                    <option value="Belum Mulai">Belum Mulai</option>
                    <option value="Proses">Proses</option>
                    <option value="Selesai">Selesai</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--ef-rule)]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="h-9 px-4 rounded-md border border-[var(--ef-control)] text-sm font-medium text-[var(--ef-text)] hover:bg-[var(--ef-hover)] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-md bg-[var(--ef-accent)] hover:bg-[var(--ef-accent-hover)] text-white text-sm font-medium cursor-pointer"
                >
                  {editingTask ? 'Simpan perubahan' : 'Simpan tugas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {taskToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
          role="dialog"
          aria-modal="true"
          onClick={() => setTaskToDelete(null)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-[var(--ef-text)]">Hapus tugas</h3>
            <p className="text-sm text-[var(--ef-muted)] leading-relaxed">
              Hapus tugas <strong className="text-[var(--ef-text)]">{taskToDelete.title}</strong>?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTaskToDelete(null)}
                className="h-9 px-3.5 rounded-md border border-[var(--ef-control)] text-sm font-medium text-[var(--ef-text)] hover:bg-[var(--ef-hover)] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteTask(taskToDelete.id);
                  setTaskToDelete(null);
                }}
                className="h-9 px-3.5 rounded-md bg-[var(--ef-negative)] text-white text-sm font-medium hover:opacity-90 cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
