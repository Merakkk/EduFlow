import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Image as ImageIcon,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { Course } from '../types';
import { COLOR_PRESETS } from '../data/initialData';
import {
  defaultPlannerPrefs,
  fmtMin,
  PLANNER_DAYS,
  toMin,
  uid,
  type PlannerCourse,
  type PlannerPrefs,
  type PlannerSlot,
} from '../planner/types';
import { generateSchedules } from '../planner/generate';
import { mergePlannerCourses, nextLabel, parseScheduleText } from '../planner/parse';
import { SAMPLE_PLANNER_TEXT } from '../planner/sample';
import { readScheduleImage } from '../planner/ocr';
import { convertPicksToEduFlowCourses } from '../planner/bridge';

const STORAGE_COURSES = 'eduflow_planner_courses';
const STORAGE_PREFS = 'eduflow_planner_prefs';
const SHORT_DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;

interface SusunJadwalProps {
  currentSemester: number;
  onApplyCourses: (courses: Omit<Course, 'id'>[], mode: 'append' | 'replace') => void;
}

function formatDuration(minutes: number): string {
  if (minutes <= 0) return '0 mnt';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} mnt`;
  if (m === 0) return `${h} jam`;
  return `${h} j ${m} m`;
}

function parseTimeToMin(val: string): number {
  const [h, m] = val.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 480;
  return toMin(h, m);
}

export default function SusunJadwal({ currentSemester, onApplyCourses }: SusunJadwalProps) {
  const [plannerCourses, setPlannerCourses] = useState<PlannerCourse[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_COURSES);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // fallback to sample
    }
    return parseScheduleText(SAMPLE_PLANNER_TEXT).courses;
  });

  const [prefs, setPrefs] = useState<PlannerPrefs>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PREFS);
      if (raw) return { ...defaultPlannerPrefs(), ...JSON.parse(raw) };
    } catch {
      // fallback
    }
    return defaultPlannerPrefs();
  });

  const [inputMode, setInputMode] = useState<'manual' | 'paste' | 'ocr'>('manual');
  const [activeIndex, setActiveIndex] = useState(0);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applySuccessMsg, setApplySuccessMsg] = useState<string | null>(null);

  // Manual form states
  const [mName, setMName] = useState('');
  const [mCode, setMCode] = useState('');
  const [mSection, setMSection] = useState('A');
  const [mSlots, setMSlots] = useState<{ day: number; start: string; end: string; room: string }[]>(
    [{ day: 0, start: '08:00', end: '09:40', room: '' }],
  );
  const [mError, setMError] = useState('');

  // Paste & OCR states
  const [pasteText, setPasteText] = useState('');
  const [ocrStatus, setOcrStatus] = useState<{ progress: number; label: string } | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_COURSES, JSON.stringify(plannerCourses));
    } catch {
      // ignore
    }
  }, [plannerCourses]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PREFS, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  const result = useMemo(
    () => generateSchedules(plannerCourses, prefs),
    [plannerCourses, prefs],
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [plannerCourses, prefs]);

  const safeIndex = result.ranked.length > 0 ? Math.min(activeIndex, result.ranked.length - 1) : 0;
  const currentOption = result.ranked[safeIndex] ?? null;

  const pastePreview = useMemo(() => {
    if (!pasteText.trim()) return null;
    return parseScheduleText(pasteText);
  }, [pasteText]);

  const totalSections = plannerCourses.reduce((sum, c) => sum + c.sections.length, 0);

  // Manual add handler
  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = mName.trim();
    if (!cleanName) {
      setMError('Nama mata kuliah wajib diisi.');
      return;
    }

    const parsedSlots: PlannerSlot[] = [];
    for (let i = 0; i < mSlots.length; i++) {
      const s = mSlots[i];
      const start = parseTimeToMin(s.start);
      const end = parseTimeToMin(s.end);
      if (end <= start) {
        setMError(`Jam mulai harus lebih awal dari jam selesai pada pertemuan ke-${i + 1}.`);
        return;
      }
      parsedSlots.push({
        day: s.day,
        start,
        end,
        room: s.room.trim(),
      });
    }

    const existingCourse = plannerCourses.find(
      (c) => c.name.toLowerCase() === cleanName.toLowerCase(),
    );
    const label =
      mSection.trim() || nextLabel(existingCourse?.sections.map((s) => s.label) ?? []);

    const incoming: PlannerCourse = {
      id: uid('pc'),
      name: cleanName,
      code: mCode.trim().toUpperCase() || undefined,
      sections: [{ id: uid('ps'), label, slots: parsedSlots }],
    };

    setPlannerCourses((prev) => mergePlannerCourses(prev, [incoming]));
    setMError('');
    setMSection(nextLabel([...(existingCourse?.sections.map((s) => s.label) ?? []), label]));
  };

  const handlePasteMerge = () => {
    if (!pastePreview || pastePreview.courses.length === 0) return;
    setPlannerCourses((prev) => mergePlannerCourses(prev, pastePreview.courses));
    setPasteText('');
  };

  const handleOcrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrError(null);
    setOcrStatus({ progress: 0.05, label: 'Menyiapkan gambar' });
    try {
      const text = await readScheduleImage(file, (progress, label) => {
        setOcrStatus({ progress, label });
      });
      setPasteText(text);
      setInputMode('paste');
    } catch (err) {
      setOcrError(err instanceof Error ? err.message : 'Gagal membaca gambar jadwal.');
    } finally {
      setOcrStatus(null);
      e.target.value = '';
    }
  };

  const handleRemoveSection = (courseId: string, sectionId: string) => {
    setPlannerCourses((prev) =>
      prev
        .map((c) =>
          c.id === courseId
            ? { ...c, sections: c.sections.filter((s) => s.id !== sectionId) }
            : c,
        )
        .filter((c) => c.sections.length > 0),
    );
  };

  const handleRemoveCourse = (courseId: string) => {
    setPlannerCourses((prev) => prev.filter((c) => c.id !== courseId));
  };

  const handleLoadSample = () => {
    setPlannerCourses(parseScheduleText(SAMPLE_PLANNER_TEXT).courses);
    setPrefs(defaultPlannerPrefs());
    setApplySuccessMsg(null);
  };

  const handleClearAll = () => {
    setPlannerCourses([]);
    setApplySuccessMsg(null);
  };

  const toggleFreeDay = (dayIdx: number) => {
    setPrefs((prev) => {
      const exists = prev.freeDays.days.includes(dayIdx);
      const nextDays = exists
        ? prev.freeDays.days.filter((d) => d !== dayIdx)
        : [...prev.freeDays.days, dayIdx].sort((a, b) => a - b);
      return { ...prev, freeDays: { on: true, days: nextDays } };
    });
  };

  const handleConfirmApply = (mode: 'append' | 'replace') => {
    if (!currentOption) return;
    const converted = convertPicksToEduFlowCourses(currentOption.picks, currentSemester);
    onApplyCourses(converted, mode);
    setShowApplyModal(false);
    setApplySuccessMsg(
      `${converted.length} mata kuliah diterapkan ke Semester ${currentSemester}.`,
    );
  };

  // Determine days & hour range for weekly grid
  const activeDays = useMemo(() => {
    const usedDays = new Set<number>([0, 1, 2, 3, 4]);
    if (currentOption) {
      currentOption.picks.forEach((p) =>
        p.section.slots.forEach((s) => usedDays.add(s.day)),
      );
    }
    return Array.from(usedDays).sort((a, b) => a - b);
  }, [currentOption]);

  const gridRange = useMemo(() => {
    if (!currentOption) return { startHour: 7, endHour: 18 };
    const startHour = Math.min(7, Math.floor(currentOption.stats.firstStart / 60));
    const endHour = Math.max(17, Math.ceil(currentOption.stats.lastEnd / 60));
    return { startHour, endHour };
  }, [currentOption]);

  const hours = Array.from(
    { length: gridRange.endHour - gridRange.startHour + 1 },
    (_, i) => gridRange.startHour + i,
  );
  const pxPerHour = 48;
  const totalGridHeight = (gridRange.endHour - gridRange.startHour) * pxPerHour;
  const colorKeys = Object.keys(COLOR_PRESETS);

  return (
    <div className="space-y-6" id="schedule-planner-view">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--ef-text)]">
            Susun Jadwal
          </h1>
          <p className="text-sm text-[var(--ef-muted)]">
            Cari kombinasi kelas KRS tanpa bentrok, urutkan menurut preferensi, lalu terapkan ke
            Semester {currentSemester}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {plannerCourses.length > 0 ? (
            <button
              type="button"
              onClick={handleClearAll}
              className="h-9 px-3 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] hover:bg-[var(--ef-hover)] text-[13px] font-medium text-[var(--ef-text)] cursor-pointer"
            >
              Kosongkan
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLoadSample}
              className="h-9 px-3 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] hover:bg-[var(--ef-hover)] text-[13px] font-medium text-[var(--ef-text)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Muat contoh</span>
            </button>
          )}

          <button
            type="button"
            disabled={!currentOption}
            onClick={() => setShowApplyModal(true)}
            id="btn-apply-planner"
            className="h-9 px-4 rounded-md bg-[var(--ef-accent)] hover:bg-[var(--ef-accent-hover)] text-white text-sm font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <Check className="h-4 w-4" />
            <span>Terapkan ke Semester {currentSemester}</span>
          </button>
        </div>
      </div>

      {applySuccessMsg && (
        <div
          className="rounded-lg px-4 py-3 text-[13px] font-medium flex items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--ef-positive-bg)',
            color: 'var(--ef-positive-ink)',
          }}
        >
          <span>{applySuccessMsg}</span>
          <button
            type="button"
            onClick={() => setApplySuccessMsg(null)}
            className="text-xs underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Main 2-column split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left column (4 cols): Input + Course/Section List */}
        <div className="lg:col-span-4 space-y-4">
          {/* Input Panel */}
          <section className="rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] overflow-hidden">
            {/* Mode tabs */}
            <div className="grid grid-cols-3 border-b border-[var(--ef-rule)] text-[13px] font-medium">
              <button
                type="button"
                onClick={() => setInputMode('manual')}
                className={`py-2.5 text-center border-b-2 transition-colors cursor-pointer ${
                  inputMode === 'manual'
                    ? 'border-[var(--ef-accent)] text-[var(--ef-text)]'
                    : 'border-transparent text-[var(--ef-muted)] hover:text-[var(--ef-text)]'
                }`}
              >
                Manual
              </button>
              <button
                type="button"
                onClick={() => setInputMode('paste')}
                className={`py-2.5 text-center border-b-2 transition-colors cursor-pointer ${
                  inputMode === 'paste'
                    ? 'border-[var(--ef-accent)] text-[var(--ef-text)]'
                    : 'border-transparent text-[var(--ef-muted)] hover:text-[var(--ef-text)]'
                }`}
              >
                Tempel teks
              </button>
              <button
                type="button"
                onClick={() => setInputMode('ocr')}
                className={`py-2.5 text-center border-b-2 transition-colors cursor-pointer ${
                  inputMode === 'ocr'
                    ? 'border-[var(--ef-accent)] text-[var(--ef-text)]'
                    : 'border-transparent text-[var(--ef-muted)] hover:text-[var(--ef-text)]'
                }`}
              >
                OCR foto
              </button>
            </div>

            <div className="p-4">
              {inputMode === 'manual' && (
                <form onSubmit={handleManualAdd} className="space-y-3">
                  {mError && (
                    <p
                      className="text-xs px-3 py-2 rounded-md"
                      style={{
                        backgroundColor: 'var(--ef-negative-bg)',
                        color: 'var(--ef-negative-ink)',
                      }}
                    >
                      {mError}
                    </p>
                  )}

                  <div className="space-y-1">
                    <label className="text-[13px] font-medium text-[var(--ef-text)] block">
                      Nama mata kuliah
                    </label>
                    <input
                      type="text"
                      placeholder="Basis Data"
                      value={mName}
                      onChange={(e) => setMName(e.target.value)}
                      className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-3 text-sm text-[var(--ef-text)]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-[13px] font-medium text-[var(--ef-text)] block">
                        Kelas
                      </label>
                      <input
                        type="text"
                        placeholder="A"
                        maxLength={8}
                        value={mSection}
                        onChange={(e) => setMSection(e.target.value)}
                        className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-3 text-sm text-[var(--ef-text)]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[13px] font-medium text-[var(--ef-text)] block">
                        Kode (opsional)
                      </label>
                      <input
                        type="text"
                        placeholder="IF-301"
                        maxLength={14}
                        value={mCode}
                        onChange={(e) => setMCode(e.target.value)}
                        className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-3 text-sm text-[var(--ef-text)]"
                      />
                    </div>
                  </div>

                  {/* Slots */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-medium text-[var(--ef-text)]">
                        Jadwal pertemuan
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setMSlots((prev) => [
                            ...prev,
                            { day: 0, start: '08:00', end: '09:40', room: '' },
                          ])
                        }
                        className="text-xs font-medium text-[var(--ef-accent-ink)] hover:underline cursor-pointer"
                      >
                        + Pertemuan
                      </button>
                    </div>

                    {mSlots.map((slot, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-[var(--ef-tonal)] border border-[var(--ef-border)] space-y-2"
                      >
                        <div className="grid grid-cols-12 gap-1.5">
                          <select
                            aria-label="Hari"
                            value={slot.day}
                            onChange={(e) =>
                              setMSlots((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, day: Number(e.target.value) } : s,
                                ),
                              )
                            }
                            className="col-span-5 h-8 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-2 text-xs text-[var(--ef-text)]"
                          >
                            {PLANNER_DAYS.map((d, dIdx) => (
                              <option key={d} value={dIdx}>
                                {d}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            placeholder="Ruangan (R.301)"
                            value={slot.room}
                            onChange={(e) =>
                              setMSlots((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, room: e.target.value } : s,
                                ),
                              )
                            }
                            className={`${mSlots.length > 1 ? 'col-span-6' : 'col-span-7'} h-8 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-2 text-xs text-[var(--ef-text)]`}
                          />
                          {mSlots.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setMSlots((prev) => prev.filter((_, i) => i !== idx))
                              }
                              aria-label="Hapus pertemuan"
                              className="col-span-1 h-8 rounded-md flex items-center justify-center text-[var(--ef-muted)] hover:text-[var(--ef-negative)] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            type="time"
                            aria-label="Jam mulai"
                            value={slot.start}
                            onChange={(e) =>
                              setMSlots((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, start: e.target.value } : s,
                                ),
                              )
                            }
                            className="h-8 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-2 text-xs text-[var(--ef-text)] num"
                          />
                          <input
                            type="time"
                            aria-label="Jam selesai"
                            value={slot.end}
                            onChange={(e) =>
                              setMSlots((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, end: e.target.value } : s,
                                ),
                              )
                            }
                            className="h-8 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-2 text-xs text-[var(--ef-text)] num"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="submit"
                    className="w-full h-9 rounded-md bg-[var(--ef-accent)] hover:bg-[var(--ef-accent-hover)] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Tambah kelas</span>
                  </button>
                </form>
              )}

              {inputMode === 'paste' && (
                <div className="space-y-3">
                  <p className="text-[13px] text-[var(--ef-muted)]">
                    Tempel daftar jadwal dari KRS/SIAM. Format bebas, misal:{' '}
                    <span className="text-[var(--ef-text)] font-medium">
                      Basis Data | A | Senin 07:30-10:00 | R.301
                    </span>
                  </p>
                  <textarea
                    rows={6}
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    placeholder={'Basis Data | A | Senin 07:30-10:00 | R.301\nBasis Data | B | Selasa 13:00-15:30 | R.302'}
                    className="w-full rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] p-2.5 text-xs text-[var(--ef-text)] resize-y"
                  />

                  {pastePreview && (
                    <div className="space-y-2 text-xs">
                      <p className="font-medium text-[var(--ef-text)] num">
                        Terbaca: {pastePreview.courses.length} mata kuliah (
                        {pastePreview.courses.reduce((s, c) => s + c.sections.length, 0)} kelas)
                      </p>
                      {pastePreview.issues.length > 0 && (
                        <div
                          className="p-2.5 rounded-md space-y-1"
                          style={{
                            backgroundColor: 'var(--ef-warning-bg)',
                            color: 'var(--ef-warning-ink)',
                          }}
                        >
                          {pastePreview.issues.slice(0, 3).map((iss, idx) => (
                            <p key={idx}>
                              Baris {iss.line}: {iss.reason}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={!pastePreview || pastePreview.courses.length === 0}
                    onClick={handlePasteMerge}
                    className="w-full h-9 rounded-md bg-[var(--ef-accent)] hover:bg-[var(--ef-accent-hover)] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <FileText className="h-4 w-4" />
                    <span>Gabungkan ke daftar</span>
                  </button>
                </div>
              )}

              {inputMode === 'ocr' && (
                <div className="space-y-3">
                  <p className="text-[13px] text-[var(--ef-muted)]">
                    Unggah foto atau screenshot tabel jadwal KRS. Pembacaan berjalan lokal di
                    peramban tanpa mengirim gambar ke server.
                  </p>

                  {ocrError && (
                    <p
                      className="text-xs px-3 py-2 rounded-md"
                      style={{
                        backgroundColor: 'var(--ef-negative-bg)',
                        color: 'var(--ef-negative-ink)',
                      }}
                    >
                      {ocrError}
                    </p>
                  )}

                  {ocrStatus ? (
                    <div className="p-4 rounded-lg bg-[var(--ef-tonal)] border border-[var(--ef-border)] space-y-2 text-center">
                      <Loader2 className="h-5 w-5 animate-spin text-[var(--ef-accent)] mx-auto" />
                      <p className="text-[13px] font-medium text-[var(--ef-text)]">
                        {ocrStatus.label} ({Math.round(ocrStatus.progress * 100)}%)
                      </p>
                    </div>
                  ) : (
                    <label className="block rounded-lg border border-dashed border-[var(--ef-control)] bg-[var(--ef-tonal)] p-5 text-center cursor-pointer hover:bg-[var(--ef-hover)] transition-colors space-y-1.5">
                      <ImageIcon className="h-5 w-5 text-[var(--ef-muted)] mx-auto" />
                      <p className="text-sm font-medium text-[var(--ef-text)]">
                        Pilih gambar jadwal KRS
                      </p>
                      <p className="text-xs text-[var(--ef-muted)]">
                        Hasil teks akan dibuka di tab Tempel teks untuk dikoreksi.
                      </p>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleOcrUpload}
                      />
                    </label>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* List of Courses & Sections */}
          <section className="rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--ef-text)]">
                Pilihan mata kuliah
              </h2>
              <span className="text-xs text-[var(--ef-muted)] num">
                {plannerCourses.length} matkul · {totalSections} kelas
              </span>
            </div>

            {plannerCourses.length > 0 ? (
              <div className="divide-y divide-[var(--ef-rule)] max-h-[420px] overflow-y-auto pr-1">
                {plannerCourses.map((c, cIdx) => {
                  const preset = COLOR_PRESETS[colorKeys[cIdx % colorKeys.length]];
                  return (
                    <div key={c.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: preset.rawHex }}
                          />
                          <p className="text-sm font-medium text-[var(--ef-text)] truncate">
                            {c.name}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveCourse(c.id)}
                          aria-label={`Hapus ${c.name}`}
                          className="text-[var(--ef-muted)] hover:text-[var(--ef-negative)] p-1 cursor-pointer shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="space-y-1 pl-4">
                        {c.sections.map((sec) => (
                          <div
                            key={sec.id}
                            className="flex items-center justify-between gap-2 text-xs text-[var(--ef-muted)] bg-[var(--ef-tonal)] rounded-md px-2.5 py-1.5"
                          >
                            <div className="min-w-0 truncate num">
                              <span className="font-semibold text-[var(--ef-text)]">
                                {sec.label}
                              </span>{' '}
                              ·{' '}
                              {sec.slots
                                .map(
                                  (s) =>
                                    `${SHORT_DAYS[s.day]} ${fmtMin(s.start)}–${fmtMin(s.end)}`,
                                )
                                .join(', ')}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveSection(c.id, sec.id)}
                              aria-label={`Hapus kelas ${sec.label}`}
                              className="text-[var(--ef-faint)] hover:text-[var(--ef-negative)] cursor-pointer shrink-0"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-[13px] text-[var(--ef-muted)] py-3">
                Belum ada mata kuliah. Tambahkan secara manual, tempel teks, atau klik{' '}
                <strong className="text-[var(--ef-text)]">Muat contoh</strong>.
              </p>
            )}
          </section>
        </div>

        {/* Right column (8 cols): Preferences + Ranked Weekly Grid */}
        <div className="lg:col-span-8 space-y-4">
          {/* Preferences Bar */}
          <section className="rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] p-4 space-y-3">
            <h2 className="text-sm font-semibold text-[var(--ef-text)]">Preferensi urutan</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
              {/* Morning */}
              <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--ef-tonal)] px-3 py-2">
                <label className="flex items-center gap-2 cursor-pointer text-[var(--ef-text)]">
                  <input
                    type="checkbox"
                    checked={prefs.morning.on}
                    onChange={(e) =>
                      setPrefs((p) => ({
                        ...p,
                        morning: { ...p.morning, on: e.target.checked },
                      }))
                    }
                    className="accent-[var(--ef-accent)]"
                  />
                  <span>Hindari kelas pagi</span>
                </label>
                <select
                  aria-label="Batas jam pagi"
                  value={prefs.morning.before}
                  onChange={(e) =>
                    setPrefs((p) => ({
                      ...p,
                      morning: { on: true, before: Number(e.target.value) },
                    }))
                  }
                  className="h-7 rounded border border-[var(--ef-control)] bg-[var(--ef-surface)] px-2 text-xs num text-[var(--ef-text)]"
                >
                  {[7, 8, 9, 10].map((h) => (
                    <option key={h} value={toMin(h)}>
                      &lt; {String(h).padStart(2, '0')}:00
                    </option>
                  ))}
                </select>
              </div>

              {/* Home early */}
              <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--ef-tonal)] px-3 py-2">
                <label className="flex items-center gap-2 cursor-pointer text-[var(--ef-text)]">
                  <input
                    type="checkbox"
                    checked={prefs.homeEarly.on}
                    onChange={(e) =>
                      setPrefs((p) => ({
                        ...p,
                        homeEarly: { ...p.homeEarly, on: e.target.checked },
                      }))
                    }
                    className="accent-[var(--ef-accent)]"
                  />
                  <span>Pulang cepat</span>
                </label>
                <select
                  aria-label="Batas jam pulang"
                  value={prefs.homeEarly.after}
                  onChange={(e) =>
                    setPrefs((p) => ({
                      ...p,
                      homeEarly: { on: true, after: Number(e.target.value) },
                    }))
                  }
                  className="h-7 rounded border border-[var(--ef-control)] bg-[var(--ef-surface)] px-2 text-xs num text-[var(--ef-text)]"
                >
                  {[14, 15, 16, 17].map((h) => (
                    <option key={h} value={toMin(h)}>
                      &le; {String(h).padStart(2, '0')}:00
                    </option>
                  ))}
                </select>
              </div>

              {/* Free days */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--ef-tonal)] px-3 py-2">
                <label className="flex items-center gap-2 cursor-pointer text-[var(--ef-text)]">
                  <input
                    type="checkbox"
                    checked={prefs.freeDays.on}
                    onChange={(e) =>
                      setPrefs((p) => ({
                        ...p,
                        freeDays: { ...p.freeDays, on: e.target.checked },
                      }))
                    }
                    className="accent-[var(--ef-accent)]"
                  />
                  <span>Hari kosong</span>
                </label>
                <div className="flex items-center gap-1">
                  {[0, 1, 2, 3, 4].map((dIdx) => {
                    const active = prefs.freeDays.on && prefs.freeDays.days.includes(dIdx);
                    return (
                      <button
                        key={dIdx}
                        type="button"
                        onClick={() => toggleFreeDay(dIdx)}
                        className={`h-6 px-1.5 rounded text-xs font-medium cursor-pointer transition-colors ${
                          active
                            ? 'bg-[var(--ef-accent)] text-white'
                            : 'bg-[var(--ef-surface)] border border-[var(--ef-border)] text-[var(--ef-muted)]'
                        }`}
                      >
                        {SHORT_DAYS[dIdx]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Short gaps */}
              <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--ef-tonal)] px-3 py-2">
                <label className="flex items-center gap-2 cursor-pointer text-[var(--ef-text)]">
                  <input
                    type="checkbox"
                    checked={prefs.gaps.on}
                    onChange={(e) =>
                      setPrefs((p) => ({ ...p, gaps: { on: e.target.checked } }))
                    }
                    className="accent-[var(--ef-accent)]"
                  />
                  <span>Jeda antarkelas sependek mungkin</span>
                </label>
              </div>
            </div>
          </section>

          {/* Combination Result + Weekly Grid */}
          <section className="rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] p-5 space-y-4">
            {currentOption ? (
              <>
                {/* Result navigator */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--ef-rule)]">
                  <div>
                    <p className="text-sm font-semibold text-[var(--ef-text)] num">
                      Pilihan {safeIndex + 1} dari {result.ranked.length}
                      {result.total > result.ranked.length
                        ? ` (${result.total.toLocaleString('id-ID')} total)`
                        : ''}
                    </p>
                    <p className="text-[13px] text-[var(--ef-muted)] num mt-0.5">
                      {currentOption.stats.days} hari kuliah · jeda{' '}
                      {formatDuration(currentOption.stats.gap)} ·{' '}
                      {fmtMin(currentOption.stats.firstStart)}–
                      {fmtMin(currentOption.stats.lastEnd)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safeIndex <= 0}
                      onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                      aria-label="Kombinasi sebelumnya"
                      className="h-8 w-8 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] hover:bg-[var(--ef-hover)] flex items-center justify-center text-[var(--ef-text)] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={safeIndex >= result.ranked.length - 1}
                      onClick={() =>
                        setActiveIndex((i) => Math.min(result.ranked.length - 1, i + 1))
                      }
                      aria-label="Kombinasi berikutnya"
                      className="h-8 w-8 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] hover:bg-[var(--ef-hover)] flex items-center justify-center text-[var(--ef-text)] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Weekly Grid */}
                <div className="overflow-x-auto">
                  <div className="min-w-[540px]">
                    {/* Day headers */}
                    <div
                      className="grid border-b border-[var(--ef-rule)] pb-2 text-xs font-medium text-[var(--ef-muted)]"
                      style={{
                        gridTemplateColumns: `48px repeat(${activeDays.length}, minmax(0, 1fr))`,
                      }}
                    >
                      <div />
                      {activeDays.map((d) => (
                        <div key={d} className="px-2">
                          {PLANNER_DAYS[d]}
                        </div>
                      ))}
                    </div>

                    {/* Grid body */}
                    <div
                      className="grid relative mt-2"
                      style={{
                        gridTemplateColumns: `48px repeat(${activeDays.length}, minmax(0, 1fr))`,
                        height: `${totalGridHeight}px`,
                      }}
                    >
                      {/* Time labels */}
                      <div className="relative">
                        {hours.slice(0, -1).map((h, i) => (
                          <div
                            key={h}
                            className="absolute right-2 text-xs text-[var(--ef-faint)] num leading-none"
                            style={{ top: `${i * pxPerHour - 5}px` }}
                          >
                            {String(h).padStart(2, '0')}.00
                          </div>
                        ))}
                      </div>

                      {/* Day columns */}
                      {activeDays.map((dayIdx) => {
                        const dayBlocks = currentOption.picks.flatMap((pick, pIdx) =>
                          pick.section.slots
                            .filter((s) => s.day === dayIdx)
                            .map((slot, sIdx) => ({
                              key: `${pick.course.id}-${pick.section.id}-${sIdx}`,
                              pick,
                              slot,
                              colorIdx: pIdx,
                            })),
                        );

                        return (
                          <div
                            key={dayIdx}
                            className="relative border-l border-[var(--ef-rule)]"
                          >
                            {/* Hour grid lines */}
                            {hours.slice(0, -1).map((h, i) => (
                              <div
                                key={h}
                                className="absolute left-0 right-0 border-t border-[var(--ef-rule)]"
                                style={{ top: `${i * pxPerHour}px` }}
                              />
                            ))}

                            {/* Course blocks */}
                            {dayBlocks.map(({ key, pick, slot, colorIdx }) => {
                              const preset =
                                COLOR_PRESETS[colorKeys[colorIdx % colorKeys.length]];
                              const top =
                                ((slot.start - gridRange.startHour * 60) / 60) * pxPerHour;
                              const height = Math.max(
                                36,
                                ((slot.end - slot.start) / 60) * pxPerHour - 2,
                              );
                              return (
                                <div
                                  key={key}
                                  className="absolute left-1 right-1 rounded-md px-2 py-1 overflow-hidden border border-[var(--ef-border)] bg-[var(--ef-tonal)]"
                                  style={{
                                    top: `${top}px`,
                                    height: `${height}px`,
                                    borderLeftWidth: '3px',
                                    borderLeftColor: preset.rawHex,
                                  }}
                                  title={`${pick.course.name} (${pick.section.label}) · ${fmtMin(slot.start)}–${fmtMin(slot.end)} · ${slot.room}`}
                                >
                                  <p className="text-xs font-semibold text-[var(--ef-text)] truncate leading-tight">
                                    {pick.course.name}
                                  </p>
                                  <p className="text-[11px] text-[var(--ef-muted)] truncate num leading-tight mt-0.5">
                                    Kls {pick.section.label} · {fmtMin(slot.start)}–
                                    {fmtMin(slot.end)}
                                  </p>
                                  {height >= 56 && slot.room && (
                                    <p className="text-[11px] text-[var(--ef-faint)] truncate leading-tight mt-0.5">
                                      {slot.room}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Picked sections summary */}
                <div className="pt-3 border-t border-[var(--ef-rule)] space-y-2">
                  <p className="text-xs font-medium text-[var(--ef-muted)]">
                    Ringkasan kelas terpilih
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[13px]">
                    {currentOption.picks.map((pick) => (
                      <div
                        key={pick.course.id}
                        className="rounded-lg bg-[var(--ef-tonal)] px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <span className="font-medium text-[var(--ef-text)] truncate">
                          {pick.course.name}
                        </span>
                        <span className="text-xs font-semibold text-[var(--ef-accent-ink)] bg-[var(--ef-accent-soft)] px-2 py-0.5 rounded shrink-0">
                          Kelas {pick.section.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="py-10 text-center space-y-3">
                <AlertCircle className="h-6 w-6 text-[var(--ef-warning)] mx-auto" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[var(--ef-text)]">
                    {plannerCourses.length === 0
                      ? 'Belum ada mata kuliah untuk disusun'
                      : 'Tidak ditemukan kombinasi tanpa bentrok'}
                  </p>
                  <p className="text-[13px] text-[var(--ef-muted)] max-w-md mx-auto">
                    {plannerCourses.length === 0
                      ? 'Masukkan pilihan kelas di panel kiri atau klik Muat contoh untuk melihat cara kerjanya.'
                      : 'Beberapa mata kuliah memiliki jadwal yang saling bertabrakan di semua kelasnya.'}
                  </p>
                </div>

                {result.clashes.length > 0 && (
                  <div
                    className="inline-block text-left rounded-lg px-4 py-3 text-xs space-y-1"
                    style={{
                      backgroundColor: 'var(--ef-negative-bg)',
                      color: 'var(--ef-negative-ink)',
                    }}
                  >
                    <p className="font-semibold">Pasangan yang selalu bentrok:</p>
                    {result.clashes.map(([a, b], i) => (
                      <p key={i}>
                        • {a} × {b}
                      </p>
                    ))}
                  </div>
                )}

                {result.broken.length > 0 && (
                  <p className="text-xs text-[var(--ef-negative)]">
                    Kelas bentrok dengan dirinya sendiri: {result.broken.join(', ')}
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Apply to Active Semester Modal */}
      {showApplyModal && currentOption && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowApplyModal(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-[var(--ef-text)]">
              Terapkan ke Semester {currentSemester}
            </h3>
            <p className="text-sm text-[var(--ef-muted)] leading-relaxed">
              Pilih cara memasukkan{' '}
              <strong className="text-[var(--ef-text)]">
                {currentOption.picks.length} mata kuliah
              </strong>{' '}
              dari Pilihan {safeIndex + 1} ke daftar Mata Kuliah Semester {currentSemester}.
            </p>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => handleConfirmApply('replace')}
                className="w-full h-10 px-4 rounded-md bg-[var(--ef-accent)] hover:bg-[var(--ef-accent-hover)] text-white text-sm font-medium cursor-pointer"
              >
                Ganti seluruh jadwal Semester {currentSemester}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmApply('append')}
                className="w-full h-10 px-4 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] hover:bg-[var(--ef-hover)] text-sm font-medium text-[var(--ef-text)] cursor-pointer"
              >
                Tambahkan ke jadwal yang sudah ada
              </button>
              <button
                type="button"
                onClick={() => setShowApplyModal(false)}
                className="w-full h-9 text-xs font-medium text-[var(--ef-muted)] hover:text-[var(--ef-text)] cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
