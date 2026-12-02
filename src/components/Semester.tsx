import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { Course } from '../types';
import {
  DEFAULT_MANUAL_SEMESTER_SKS,
  DEFAULT_TARGET_TOTAL_SKS,
  GRADE_LIST,
  GRADE_VALUES,
  estimateGraduationTarget,
  formatGpa,
  type AcademicOverview,
} from '../utils/academic';

interface SemesterProps {
  courses: Course[];
  onAddCourse: (course: Omit<Course, 'id'>) => void;
  onEditCourse: (id: string, updated: Partial<Course>) => void;
  onDeleteCourse: (id: string) => void;
  currentSemester: number;
  setCurrentSemester: (sem: number) => void;
  semesterGPAs: Record<number, number>;
  setSemesterGPAs: (
    next: Record<number, number> | ((prev: Record<number, number>) => Record<number, number>),
  ) => void;
  semesterSks: Record<number, number>;
  setSemesterSks: (
    next: Record<number, number> | ((prev: Record<number, number>) => Record<number, number>),
  ) => void;
  academicOverview: AcademicOverview;
}

export default function Semester({
  courses,
  onAddCourse,
  onEditCourse,
  onDeleteCourse,
  currentSemester,
  setCurrentSemester,
  semesterGPAs,
  setSemesterGPAs,
  semesterSks,
  setSemesterSks,
  academicOverview,
}: SemesterProps) {
  const [selectedSemTab, setSelectedSemTab] = useState<number>(currentSemester);
  const [targetIpkInput, setTargetIpkInput] = useState<string>('3.90');
  const [targetTotalSksInput, setTargetTotalSksInput] = useState<string>(
    String(DEFAULT_TARGET_TOTAL_SKS),
  );

  // Inline quick add course form
  const [isAddingCourse, setIsAddingCourse] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newSks, setNewSks] = useState(3);
  const [formError, setFormError] = useState('');

  // Delete dialogs
  const [semesterToDelete, setSemesterToDelete] = useState<number | null>(null);
  const [courseToDelete, setCourseToDelete] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    setSelectedSemTab(currentSemester);
  }, [currentSemester]);

  const {
    semestersList,
    semesterSummaries,
    cumulativeIPK,
    totalMutu,
    totalCompletedSks,
    completedSemesterCount,
    currentSemesterSks,
    currentSemesterCourseCount,
  } = academicOverview;

  const selectedSummary =
    semesterSummaries.find((s) => s.semester === selectedSemTab) ?? semesterSummaries[0];
  const selectedCourses = courses.filter(
    (c) => (c.semester ?? currentSemester) === selectedSemTab,
  );

  const parsedTargetIpk = Math.min(4.0, Math.max(1.0, parseFloat(targetIpkInput) || 3.5));
  const parsedTargetSks = Math.min(200, Math.max(18, parseInt(targetTotalSksInput, 10) || 144));
  const targetEstimate = estimateGraduationTarget(
    totalMutu,
    totalCompletedSks,
    parsedTargetIpk,
    parsedTargetSks,
  );

  const sksProgressPct = Math.min(100, Math.round((totalCompletedSks / parsedTargetSks) * 100));

  const handleAddSemester = () => {
    const nextSem = Math.max(...semestersList, currentSemester) + 1;
    if (nextSem > 14) return;
    setSemesterGPAs((prev) => ({ ...prev, [nextSem]: 0 }));
    setSelectedSemTab(nextSem);
  };

  const handleConfirmDeleteSemester = () => {
    if (semesterToDelete === null) return;
    const sem = semesterToDelete;
    setSemesterGPAs((prev) => {
      const next = { ...prev };
      delete next[sem];
      return next;
    });
    setSemesterSks((prev) => {
      const next = { ...prev };
      delete next[sem];
      return next;
    });
    courses
      .filter((c) => (c.semester ?? currentSemester) === sem)
      .forEach((c) => onDeleteCourse(c.id));
    if (currentSemester === sem) {
      setCurrentSemester(Math.max(1, sem - 1));
    }
    setSelectedSemTab(Math.max(1, sem - 1));
    setSemesterToDelete(null);
  };

  const handleQuickAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim() || !newName.trim()) {
      setFormError('Kode dan nama mata kuliah wajib diisi.');
      return;
    }
    onAddCourse({
      code: newCode.trim().toUpperCase(),
      name: newName.trim(),
      lecturer: 'Dosen Pengampu',
      room: 'Ruang kelas',
      day: 'Senin',
      days: ['Senin'],
      timeStart: '08:00',
      timeEnd: '09:40',
      color: 'indigo',
      semester: selectedSemTab,
      sks: newSks,
      grade: '-',
      schedules: [
        {
          id: `sch-${Date.now()}`,
          day: 'Senin',
          timeStart: '08:00',
          timeEnd: '09:40',
          room: 'Ruang kelas',
        },
      ],
    });
    setNewCode('');
    setNewName('');
    setNewSks(3);
    setFormError('');
    setIsAddingCourse(false);
  };

  const handleManualIpsChange = (sem: number, raw: string) => {
    if (raw.trim() === '') {
      setSemesterGPAs((prev) => {
        const next = { ...prev };
        delete next[sem];
        return next;
      });
      return;
    }
    const parsed = parseFloat(raw);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.min(4.0, Math.max(0, parsed));
    setSemesterGPAs((prev) => ({ ...prev, [sem]: clamped }));
  };

  const handleManualSksChange = (sem: number, raw: string) => {
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.min(30, Math.max(1, parsed));
    setSemesterSks((prev) => ({ ...prev, [sem]: clamped }));
  };

  const historicalSummaries = semesterSummaries.filter((s) => s.ips !== null);

  return (
    <div className="space-y-6" id="semester-view-container">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--ef-text)]">
            Semester dan Nilai
          </h1>
          <p className="text-sm text-[var(--ef-muted)]">
            Semester {currentSemester} · Kelola nilai, SKS, dan target kelulusan
          </p>
        </div>

        <button
          type="button"
          onClick={handleAddSemester}
          className="h-9 px-4 rounded-md bg-[var(--ef-accent)] hover:bg-[var(--ef-accent-hover)] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah semester</span>
        </button>
      </div>

      {/* Top 3-Column KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" id="semester-bento-stats">
        <div className="rounded-xl bg-[var(--ef-tonal)] border border-[var(--ef-border)] p-5 space-y-1.5">
          <p className="text-xs font-medium text-[var(--ef-muted)]">IPK kumulatif</p>
          <p className="text-3xl font-semibold text-[var(--ef-text)] num">
            {formatGpa(cumulativeIPK)}
          </p>
          <p className="text-xs text-[var(--ef-muted)] num">
            Dari {completedSemesterCount} semester dinilai (berbobot SKS)
          </p>
        </div>

        <div className="rounded-xl bg-[var(--ef-tonal)] border border-[var(--ef-border)] p-5 space-y-1.5">
          <p className="text-xs font-medium text-[var(--ef-muted)]">SKS selesai</p>
          <p className="text-3xl font-semibold text-[var(--ef-text)] num">{totalCompletedSks}</p>
          <div className="space-y-1">
            <p className="text-xs text-[var(--ef-muted)] num">
              Dari target {parsedTargetSks} SKS ({sksProgressPct}%)
            </p>
            <div className="h-1.5 w-full rounded-full bg-[var(--ef-border)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--ef-accent)]"
                style={{ width: `${sksProgressPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-[var(--ef-tonal)] border border-[var(--ef-border)] p-5 space-y-1.5">
          <p className="text-xs font-medium text-[var(--ef-muted)]">SKS berjalan</p>
          <p className="text-3xl font-semibold text-[var(--ef-text)] num">{currentSemesterSks}</p>
          <p className="text-xs text-[var(--ef-muted)] num">
            {currentSemesterCourseCount} mata kuliah pada Semester {currentSemester}
          </p>
        </div>
      </div>

      {/* Semester Underline Tabs */}
      <div className="border-b border-[var(--ef-border)] flex items-center justify-between gap-4 overflow-x-auto">
        <div className="flex items-center gap-6">
          {semestersList.map((sem) => {
            const active = selectedSemTab === sem;
            return (
              <button
                key={sem}
                type="button"
                onClick={() => setSelectedSemTab(sem)}
                className={`pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[var(--ef-accent)] text-[var(--ef-text)]'
                    : 'border-transparent text-[var(--ef-muted)] hover:text-[var(--ef-text)]'
                }`}
              >
                Semester {sem}
              </button>
            );
          })}
        </div>

        {selectedSemTab !== currentSemester && (
          <button
            type="button"
            onClick={() => setCurrentSemester(selectedSemTab)}
            className="pb-2 text-xs font-medium text-[var(--ef-accent)] hover:underline whitespace-nowrap cursor-pointer shrink-0"
          >
            Jadikan semester aktif
          </button>
        )}
      </div>

      {/* Main Split: Grades Table (8 cols) + Graduation Target & IPS History (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Nilai mata kuliah */}
        <section className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-base font-semibold text-[var(--ef-text)]">Nilai mata kuliah</h2>
              {selectedSemTab === currentSemester && (
                <span
                  className="text-xs font-medium px-2.5 py-0.5 rounded-md"
                  style={{
                    backgroundColor: 'var(--ef-accent-soft)',
                    color: 'var(--ef-accent-ink)',
                  }}
                >
                  Sedang berjalan
                </span>
              )}
              <span className="text-xs text-[var(--ef-muted)] num">
                Semester {selectedSemTab} · {selectedSummary?.enrolledSks ?? 0} SKS
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsAddingCourse((v) => !v)}
                className="text-xs font-medium text-[var(--ef-accent)] hover:underline cursor-pointer"
              >
                + Mata kuliah
              </button>
              {selectedSemTab > 1 && (
                <button
                  type="button"
                  onClick={() => setSemesterToDelete(selectedSemTab)}
                  className="text-xs font-medium text-[var(--ef-negative)] hover:underline cursor-pointer"
                >
                  Hapus semester
                </button>
              )}
            </div>
          </div>

          {/* Inline quick-add course form */}
          {isAddingCourse && (
            <form
              onSubmit={handleQuickAddCourse}
              className="rounded-xl border border-[var(--ef-border)] bg-[var(--ef-tonal)] p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[var(--ef-text)]">
                  Tambah mata kuliah ke Semester {selectedSemTab}
                </p>
                <button
                  type="button"
                  onClick={() => setIsAddingCourse(false)}
                  aria-label="Tutup form"
                  className="text-[var(--ef-muted)] hover:text-[var(--ef-text)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {formError && <p className="text-xs text-[var(--ef-negative)]">{formError}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  placeholder="Kode (IF-301)"
                  maxLength={20}
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  className="sm:col-span-3 h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-2.5 text-xs text-[var(--ef-text)]"
                />
                <input
                  type="text"
                  placeholder="Nama mata kuliah"
                  maxLength={100}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="sm:col-span-6 h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-2.5 text-xs text-[var(--ef-text)]"
                />
                <select
                  value={newSks}
                  onChange={(e) => setNewSks(Number(e.target.value))}
                  aria-label="Jumlah SKS"
                  className="sm:col-span-3 h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-2.5 text-xs text-[var(--ef-text)] num"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n} SKS
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddingCourse(false)}
                  className="h-8 px-3 rounded-md border border-[var(--ef-control)] text-xs font-medium text-[var(--ef-text)] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="h-8 px-3 rounded-md bg-[var(--ef-accent)] text-white text-xs font-medium cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          )}

          {/* Course Grades Table */}
          <div className="rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] overflow-hidden">
            {selectedCourses.length > 0 ? (
              <>
                <div className="hidden sm:grid grid-cols-12 gap-3 px-5 py-3 border-b border-[var(--ef-rule)] text-xs font-medium text-[var(--ef-muted)]">
                  <div className="col-span-6">Mata kuliah</div>
                  <div className="col-span-2 text-right">SKS</div>
                  <div className="col-span-3">Nilai</div>
                  <div className="col-span-1 text-right">Aksi</div>
                </div>

                <div className="divide-y divide-[var(--ef-rule)]">
                  {selectedCourses.map((course) => (
                    <div
                      key={course.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3 px-5 py-3.5 items-center"
                    >
                      <div className="sm:col-span-6 min-w-0">
                        <p className="text-sm font-medium text-[var(--ef-text)] truncate">
                          {course.name}
                        </p>
                        <p className="text-xs text-[var(--ef-muted)] num">{course.code}</p>
                      </div>

                      <div className="sm:col-span-2 flex sm:justify-end items-center justify-between">
                        <span className="sm:hidden text-xs text-[var(--ef-muted)]">SKS</span>
                        <select
                          aria-label={`SKS ${course.name}`}
                          value={course.sks ?? 3}
                          onChange={(e) =>
                            onEditCourse(course.id, { sks: Number(e.target.value) })
                          }
                          className="h-8 rounded-md border border-[var(--ef-border)] bg-[var(--ef-surface)] px-2 text-xs font-medium text-[var(--ef-text)] num cursor-pointer"
                        >
                          {[1, 2, 3, 4, 5, 6].map((val) => (
                            <option key={val} value={val}>
                              {val}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-3 flex items-center justify-between sm:block">
                        <span className="sm:hidden text-xs text-[var(--ef-muted)]">Nilai</span>
                        <select
                          aria-label={`Nilai ${course.name}`}
                          value={course.grade || '-'}
                          onChange={(e) => onEditCourse(course.id, { grade: e.target.value })}
                          className="w-40 sm:w-full h-8 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-2.5 text-xs font-medium text-[var(--ef-text)] num cursor-pointer"
                        >
                          <option value="-">Belum dinilai</option>
                          {GRADE_LIST.map((letter) => (
                            <option key={letter} value={letter}>
                              {letter} ({GRADE_VALUES[letter].toFixed(1).replace('.', ',')})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setCourseToDelete({ id: course.id, name: course.name })}
                          aria-label={`Hapus ${course.name}`}
                          className="h-8 w-8 rounded-md flex items-center justify-center text-[var(--ef-muted)] hover:text-[var(--ef-negative)] hover:bg-[var(--ef-negative-bg)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="p-6 space-y-4">
                <div>
                  <p className="text-sm font-medium text-[var(--ef-text)]">
                    Belum ada daftar mata kuliah untuk Semester {selectedSemTab}.
                  </p>
                  <p className="text-xs text-[var(--ef-muted)] mt-0.5">
                    Masukkan IPS dan jumlah SKS manual untuk riwayat semester ini, atau tambahkan
                    mata kuliah di atas.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 max-w-sm">
                  <div className="space-y-1">
                    <label
                      htmlFor={`manual-ips-${selectedSemTab}`}
                      className="text-xs font-medium text-[var(--ef-muted)] block"
                    >
                      IPS Semester {selectedSemTab}
                    </label>
                    <input
                      id={`manual-ips-${selectedSemTab}`}
                      type="number"
                      min="0"
                      max="4"
                      step="0.01"
                      placeholder="3.80"
                      value={
                        semesterGPAs[selectedSemTab] !== undefined &&
                        semesterGPAs[selectedSemTab] > 0
                          ? semesterGPAs[selectedSemTab]
                          : ''
                      }
                      onChange={(e) => handleManualIpsChange(selectedSemTab, e.target.value)}
                      className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-3 text-sm text-[var(--ef-text)] num"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor={`manual-sks-${selectedSemTab}`}
                      className="text-xs font-medium text-[var(--ef-muted)] block"
                    >
                      Jumlah SKS
                    </label>
                    <input
                      id={`manual-sks-${selectedSemTab}`}
                      type="number"
                      min="1"
                      max="30"
                      step="1"
                      value={semesterSks[selectedSemTab] ?? DEFAULT_MANUAL_SEMESTER_SKS}
                      onChange={(e) => handleManualSksChange(selectedSemTab, e.target.value)}
                      className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-3 text-sm text-[var(--ef-text)] num"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom IPS Semester Summary Bar */}
          <div className="rounded-xl bg-[var(--ef-tonal)] border border-[var(--ef-border)] px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[var(--ef-text)]">
                IPS Semester {selectedSemTab}
              </p>
              <p className="text-xs text-[var(--ef-muted)] mt-0.5 num">
                {selectedSummary?.source === 'courses'
                  ? `Dihitung otomatis dari ${selectedSummary.gradedCourseCount} mata kuliah (${selectedSummary.gradedSks} SKS).`
                  : selectedSummary?.source === 'manual'
                    ? `Nilai manual berdasarkan ${selectedSummary.gradedSks} SKS.`
                    : 'Akan dihitung otomatis setelah nilai mata kuliah dimasukkan.'}
              </p>
            </div>
            <p className="text-2xl font-semibold text-[var(--ef-text)] num shrink-0">
              {formatGpa(selectedSummary?.ips ?? null)}
            </p>
          </div>
        </section>

        {/* Right rail: Target kelulusan + IPS History */}
        <aside className="lg:col-span-4 space-y-4">
          {/* Target kelulusan */}
          <div
            className="rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] p-5 space-y-4"
            id="ipk-target-calculator"
          >
            <h2 className="text-base font-semibold text-[var(--ef-text)]">Target kelulusan</h2>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="target-ipk-input"
                  className="text-xs font-medium text-[var(--ef-muted)] block"
                >
                  Target IPK
                </label>
                <input
                  id="target-ipk-input"
                  type="number"
                  min="1.0"
                  max="4.0"
                  step="0.05"
                  value={targetIpkInput}
                  onChange={(e) => setTargetIpkInput(e.target.value)}
                  className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-tonal)] px-3 text-sm font-semibold text-[var(--ef-text)] num"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="target-sks-input"
                  className="text-xs font-medium text-[var(--ef-muted)] block"
                >
                  Target SKS
                </label>
                <input
                  id="target-sks-input"
                  type="number"
                  min="18"
                  max="200"
                  step="1"
                  value={targetTotalSksInput}
                  onChange={(e) => setTargetTotalSksInput(e.target.value)}
                  className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-tonal)] px-3 text-sm font-semibold text-[var(--ef-text)] num"
                />
              </div>
            </div>

            <p className="text-xs text-[var(--ef-muted)] num">
              Sisa {targetEstimate.remainingSks} SKS menuju {parsedTargetSks} SKS
            </p>

            <div className="pt-3 border-t border-[var(--ef-rule)] space-y-1">
              <p className="text-xs text-[var(--ef-muted)]">Rata-rata nilai yang dibutuhkan</p>

              {targetEstimate.status === 'achieved' ? (
                <p className="text-sm font-semibold text-[var(--ef-positive)]">
                  Target IPK sudah tercapai
                </p>
              ) : targetEstimate.status === 'no_remaining_sks' ? (
                <p className="text-sm font-medium text-[var(--ef-muted)]">
                  Total SKS selesai sudah mencapai target SKS.
                </p>
              ) : (
                <div className="flex items-baseline gap-2">
                  <span
                    className="text-2xl font-semibold num"
                    style={{
                      color:
                        targetEstimate.status === 'impossible'
                          ? 'var(--ef-negative)'
                          : targetEstimate.status === 'challenging'
                            ? 'var(--ef-warning)'
                            : 'var(--ef-accent-ink)',
                    }}
                  >
                    {formatGpa(targetEstimate.requiredAverage)}
                  </span>
                  <span className="text-xs text-[var(--ef-muted)] num">dari 4,00</span>
                </div>
              )}

              <p className="text-xs text-[var(--ef-muted)] leading-relaxed">
                {targetEstimate.status === 'impossible'
                  ? 'Melampaui batas maksimum 4,00. Sesuaikan target IPK atau perbaiki nilai sebelumnya.'
                  : 'Perkiraan berdasarkan jumlah mutu dan SKS yang telah dinilai.'}
              </p>
            </div>
          </div>

          {/* IPS semester sebelumnya + clean SVG bar chart */}
          <div className="rounded-xl bg-[var(--ef-tonal)] border border-[var(--ef-border)] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[var(--ef-text)]">Riwayat IPS</h2>

            {historicalSummaries.length > 0 ? (
              <>
                {/* Minimal SVG column chart (one hue, round ticks, no chrome clutter) */}
                <svg
                  viewBox="0 0 260 96"
                  className="w-full h-24 overflow-visible"
                  role="img"
                  aria-label="Grafik tren IPS per semester"
                >
                  {[0, 2, 4].map((tick) => {
                    const y = 76 - (tick / 4) * 64;
                    return (
                      <g key={tick}>
                        <line
                          x1="22"
                          y1={y}
                          x2="256"
                          y2={y}
                          stroke="var(--ef-border)"
                          strokeWidth="1"
                        />
                        <text
                          x="16"
                          y={y + 3}
                          textAnchor="end"
                          fontSize="10"
                          fill="var(--ef-faint)"
                        >
                          {tick}
                        </text>
                      </g>
                    );
                  })}
                  {historicalSummaries.map((item, idx) => {
                    const count = historicalSummaries.length;
                    const slotW = (256 - 28) / Math.max(count, 1);
                    const barW = Math.min(28, slotW * 0.55);
                    const x = 28 + idx * slotW + (slotW - barW) / 2;
                    const val = item.ips ?? 0;
                    const barH = Math.max(2, (val / 4) * 64);
                    const y = 76 - barH;
                    const isHighlighted =
                      item.semester === selectedSemTab ||
                      (!historicalSummaries.some((h) => h.semester === selectedSemTab) &&
                        idx === historicalSummaries.length - 1);
                    return (
                      <g key={item.semester}>
                        <rect
                          x={x}
                          y={y}
                          width={barW}
                          height={barH}
                          rx="2"
                          fill={isHighlighted ? 'var(--ef-accent)' : 'var(--ef-control)'}
                        />
                        <text
                          x={x + barW / 2}
                          y="91"
                          textAnchor="middle"
                          fontSize="10"
                          fill="var(--ef-muted)"
                        >
                          S{item.semester}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 pt-1">
                  {historicalSummaries.map((item) => (
                    <div key={item.semester}>
                      <p className="text-xs text-[var(--ef-muted)] num">
                        Sem. {item.semester} ({item.gradedSks} SKS)
                      </p>
                      <p className="text-base font-semibold text-[var(--ef-text)] num mt-0.5">
                        {formatGpa(item.ips)}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-xs text-[var(--ef-muted)]">
                Belum ada semester yang memiliki nilai.
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* Delete Semester Modal */}
      {semesterToDelete !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
          role="dialog"
          aria-modal="true"
          onClick={() => setSemesterToDelete(null)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-[var(--ef-text)]">
              Hapus Semester {semesterToDelete}
            </h3>
            <p className="text-sm text-[var(--ef-muted)] leading-relaxed">
              Seluruh mata kuliah dan nilai pada Semester {semesterToDelete} akan ikut dihapus.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSemesterToDelete(null)}
                className="h-9 px-3.5 rounded-md border border-[var(--ef-control)] text-sm font-medium text-[var(--ef-text)] hover:bg-[var(--ef-hover)] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteSemester}
                className="h-9 px-3.5 rounded-md bg-[var(--ef-negative)] text-white text-sm font-medium hover:opacity-90 cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Course Modal */}
      {courseToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
          role="dialog"
          aria-modal="true"
          onClick={() => setCourseToDelete(null)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-[var(--ef-text)]">Hapus mata kuliah</h3>
            <p className="text-sm text-[var(--ef-muted)] leading-relaxed">
              Hapus <strong className="text-[var(--ef-text)]">{courseToDelete.name}</strong> dari
              Semester {selectedSemTab}?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCourseToDelete(null)}
                className="h-9 px-3.5 rounded-md border border-[var(--ef-control)] text-sm font-medium text-[var(--ef-text)] hover:bg-[var(--ef-hover)] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteCourse(courseToDelete.id);
                  setCourseToDelete(null);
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
