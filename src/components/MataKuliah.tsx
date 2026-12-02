import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Edit2,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Course, CourseSchedule, Task } from '../types';
import { COLOR_PRESETS, DAYS_OF_WEEK } from '../data/initialData';
import { getCourseSchedules } from '../utils/academic';

const compressImage = (dataUrl: string, maxWidth = 1500, maxHeight = 1500): Promise<string> =>
  new Promise((resolve) => {
    const img = new window.Image();
    img.src = dataUrl;
    img.onload = () => {
      let { width, height } = img;
      if (width > height && width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      } else if (height >= width && height > maxHeight) {
        width = Math.round((width * maxHeight) / height);
        height = maxHeight;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      } else {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
  });

interface MataKuliahProps {
  courses: Course[];
  tasks: Task[];
  onAddCourse: (course: Omit<Course, 'id'>) => void;
  onEditCourse: (id: string, updated: Partial<Course>) => void;
  onDeleteCourse: (id: string) => void;
  currentSemester: number;
  openAddTrigger?: boolean;
  onAddTriggerConsumed?: () => void;
  openImportTrigger?: boolean;
  onImportTriggerConsumed?: () => void;
}

export default function MataKuliah({
  courses,
  tasks,
  onAddCourse,
  onEditCourse,
  onDeleteCourse,
  currentSemester,
  openAddTrigger = false,
  onAddTriggerConsumed,
  openImportTrigger = false,
  onImportTriggerConsumed,
}: MataKuliahProps) {
  const [selectedSemFilter, setSelectedSemFilter] = useState<number | 'all'>(currentSemester);
  const [searchQuery, setSearchQuery] = useState('');

  // CRUD Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [courseToDelete, setCourseToDelete] = useState<{ id: string; name: string } | null>(null);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [lecturer, setLecturer] = useState('');
  const [sks, setSks] = useState<number>(3);
  const [courseSemester, setCourseSemester] = useState<number>(currentSemester);
  const [selectedColor, setSelectedColor] = useState('indigo');
  const [schedules, setSchedules] = useState<CourseSchedule[]>([
    { id: '1', day: 'Senin', timeStart: '08:00', timeEnd: '09:40', room: '' },
  ]);
  const [formError, setFormError] = useState('');

  // Screenshot Import Modal states
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzerError, setAnalyzerError] = useState<string | null>(null);
  const [parsedCourses, setParsedCourses] = useState<Omit<Course, 'id'>[]>([]);
  const [selectedParsedIndexes, setSelectedParsedIndexes] = useState<Record<number, boolean>>({});
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    setSelectedSemFilter(currentSemester);
  }, [currentSemester]);

  useEffect(() => {
    if (openAddTrigger) {
      openAddModal();
      onAddTriggerConsumed?.();
    }
  }, [openAddTrigger]);

  useEffect(() => {
    if (openImportTrigger) {
      setIsUploadModalOpen(true);
      onImportTriggerConsumed?.();
    }
  }, [openImportTrigger]);

  const existingSems = courses.map((c) => c.semester ?? currentSemester);
  const maxSemesterInSystem = Math.max(1, currentSemester, ...existingSems);
  const semestersList = Array.from({ length: maxSemesterInSystem }, (_, i) => i + 1);

  const filteredCourses = courses.filter((c) => {
    const matchSem =
      selectedSemFilter === 'all' || (c.semester ?? currentSemester) === selectedSemFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchQuery =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      c.lecturer.toLowerCase().includes(q);
    return matchSem && matchQuery;
  });

  const totalFilteredSks = filteredCourses.reduce((sum, c) => sum + (c.sks ?? 3), 0);

  const openAddModal = () => {
    setEditingCourse(null);
    setCode('');
    setName('');
    setLecturer('');
    setSks(3);
    setCourseSemester(typeof selectedSemFilter === 'number' ? selectedSemFilter : currentSemester);
    setSelectedColor('indigo');
    setSchedules([
      { id: String(Date.now()), day: 'Senin', timeStart: '08:00', timeEnd: '09:40', room: '' },
    ]);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (c: Course) => {
    setEditingCourse(c);
    setCode(c.code);
    setName(c.name);
    setLecturer(c.lecturer);
    setSks(c.sks ?? 3);
    setCourseSemester(c.semester ?? currentSemester);
    setSelectedColor(COLOR_PRESETS[c.color] ? c.color : 'indigo');
    setSchedules(getCourseSchedules(c).map((s) => ({ ...s })));
    setFormError('');
    setIsModalOpen(true);
  };

  const addScheduleRow = () => {
    setSchedules((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        day: 'Senin',
        timeStart: '08:00',
        timeEnd: '09:40',
        room: prev[0]?.room || '',
      },
    ]);
  };

  const removeScheduleRow = (id: string) => {
    if (schedules.length > 1) {
      setSchedules((prev) => prev.filter((s) => s.id !== id));
    }
  };

  const updateScheduleRow = (id: string, field: keyof CourseSchedule, value: string) => {
    setSchedules((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim() || !lecturer.trim()) {
      setFormError('Kode, nama mata kuliah, dan dosen pengampu wajib diisi.');
      return;
    }
    if (schedules.length === 0) {
      setFormError('Minimal satu jadwal kelas harus diisi.');
      return;
    }
    for (let i = 0; i < schedules.length; i++) {
      const s = schedules[i];
      if (!s.timeStart || !s.timeEnd || s.timeStart >= s.timeEnd) {
        setFormError(`Jam mulai harus lebih awal dari jam selesai pada jadwal ke-${i + 1}.`);
        return;
      }
      if (!s.room.trim()) {
        setFormError(`Ruangan pada jadwal ke-${i + 1} wajib diisi.`);
        return;
      }
    }

    const first = schedules[0];
    const payload: Omit<Course, 'id'> = {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      lecturer: lecturer.trim(),
      room: first.room.trim(),
      day: first.day,
      days: schedules.map((s) => s.day),
      timeStart: first.timeStart,
      timeEnd: first.timeEnd,
      color: selectedColor,
      semester: courseSemester,
      sks,
      grade: editingCourse?.grade ?? '-',
      schedules: schedules.map((s) => ({ ...s, room: s.room.trim() })),
    };

    if (editingCourse) {
      onEditCourse(editingCourse.id, payload);
    } else {
      onAddCourse(payload);
    }
    setIsModalOpen(false);
  };

  // Screenshot file handling
  const loadPreviewFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setAnalyzerError('Berkas harus berupa gambar (PNG, JPG, atau WEBP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setUploadPreview(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
    setAnalyzerError(null);
    setParsedCourses([]);
  };

  const handleAnalyzeScreenshot = async () => {
    if (!uploadPreview) return;
    setIsAnalyzing(true);
    setAnalyzerError(null);
    try {
      const compressed = await compressImage(uploadPreview);
      const res = await fetch('/api/parse-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: compressed, mimeType: 'image/jpeg' }),
      });

      const responseText = await res.text();
      if (!res.ok) {
        let message = `Gagal memproses gambar (HTTP ${res.status}).`;
        try {
          const parsedErr = JSON.parse(responseText);
          if (parsedErr.error) message = parsedErr.error;
        } catch {
          if (res.status === 413) message = 'Ukuran gambar terlalu besar.';
        }
        throw new Error(message);
      }

      const data = JSON.parse(responseText);
      if (!Array.isArray(data.courses) || data.courses.length === 0) {
        throw new Error(
          'Tidak ada mata kuliah yang terdeteksi dari gambar tersebut. Pastikan teks jadwal terlihat jelas.',
        );
      }

      // Group duplicate course names into multi-schedule entries
      const grouped = new Map<string, Omit<Course, 'id'>>();
      const colorKeys = Object.keys(COLOR_PRESETS);
      let colorIdx = 0;

      for (const raw of data.courses) {
        const courseName = String(raw.name || 'Mata Kuliah').trim();
        const key = courseName.toLowerCase().replace(/\s+/g, ' ');
        const sched: CourseSchedule = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          day: raw.day || 'Senin',
          timeStart: raw.timeStart || '08:00',
          timeEnd: raw.timeEnd || '09:40',
          room: raw.room || 'Ruang kelas',
        };

        const existing = grouped.get(key);
        if (existing && existing.schedules) {
          const duplicate = existing.schedules.some(
            (s) => s.day === sched.day && s.timeStart === sched.timeStart,
          );
          if (!duplicate) {
            existing.schedules.push(sched);
            existing.days = existing.schedules.map((s) => s.day);
          }
        } else {
          const color = colorKeys[colorIdx % colorKeys.length];
          colorIdx += 1;
          grouped.set(key, {
            code: raw.code || `MK-${100 + colorIdx}`,
            name: courseName,
            lecturer: raw.lecturer || 'Dosen Pengampu',
            room: sched.room,
            day: sched.day,
            days: [sched.day],
            timeStart: sched.timeStart,
            timeEnd: sched.timeEnd,
            color,
            sks: Number(raw.sks) || 3,
            semester:
              typeof selectedSemFilter === 'number'
                ? selectedSemFilter
                : raw.semester || currentSemester,
            grade: '-',
            schedules: [sched],
          });
        }
      }

      const list = Array.from(grouped.values());
      setParsedCourses(list);
      const sel: Record<number, boolean> = {};
      list.forEach((_, idx) => {
        sel[idx] = true;
      });
      setSelectedParsedIndexes(sel);
    } catch (err) {
      setAnalyzerError(err instanceof Error ? err.message : 'Gagal menganalisis jadwal.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleImportSelected = () => {
    const selected = parsedCourses.filter((_, idx) => selectedParsedIndexes[idx]);
    if (selected.length === 0) {
      setAnalyzerError('Pilih minimal satu mata kuliah untuk diimpor.');
      return;
    }
    selected.forEach((c) => onAddCourse(c));
    setIsUploadModalOpen(false);
    setUploadPreview(null);
    setParsedCourses([]);
    setSelectedParsedIndexes({});
    setAnalyzerError(null);
  };

  return (
    <div className="space-y-6" id="courses-manager-panel">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--ef-text)]">
            Mata Kuliah
          </h1>
          <p className="text-sm text-[var(--ef-muted)] num">
            {selectedSemFilter === 'all' ? 'Semua semester' : `Semester ${selectedSemFilter}`} ·{' '}
            {filteredCourses.length} mata kuliah · {totalFilteredSks} SKS
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          id="btn-add-course-main"
          className="h-9 px-4 rounded-md bg-[var(--ef-accent)] hover:bg-[var(--ef-accent-hover)] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah mata kuliah</span>
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <select
          aria-label="Filter semester"
          value={selectedSemFilter}
          onChange={(e) =>
            setSelectedSemFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
          }
          className="h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-3 text-sm font-medium text-[var(--ef-text)] cursor-pointer sm:w-44"
        >
          <option value="all">Semua semester</option>
          {semestersList.map((sem) => (
            <option key={sem} value={sem}>
              Semester {sem}
              {sem === currentSemester ? ' (Aktif)' : ''}
            </option>
          ))}
        </select>

        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-[var(--ef-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, kode, atau dosen"
            className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] pl-9 pr-3 text-sm text-[var(--ef-text)] placeholder:text-[var(--ef-faint)]"
          />
        </div>

        <button
          type="button"
          onClick={() => setIsUploadModalOpen(true)}
          id="btn-add-course-ai"
          className="h-9 px-3.5 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] hover:bg-[var(--ef-hover)] text-sm font-medium text-[var(--ef-text)] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer sm:ml-auto"
        >
          <Upload className="h-4 w-4 text-[var(--ef-muted)]" />
          <span>Impor screenshot</span>
        </button>
      </div>

      {/* Course Table */}
      <div className="rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] overflow-hidden">
        {filteredCourses.length > 0 ? (
          <>
            {/* Desktop header */}
            <div className="hidden md:grid grid-cols-12 gap-4 px-5 py-3 border-b border-[var(--ef-rule)] text-xs font-medium text-[var(--ef-muted)]">
              <div className="col-span-5">Mata kuliah</div>
              <div className="col-span-4">Jadwal & ruangan</div>
              <div className="col-span-1 text-right">SKS</div>
              <div className="col-span-2 text-right">Aksi</div>
            </div>

            <div className="divide-y divide-[var(--ef-rule)]">
              {filteredCourses.map((course) => {
                const preset = COLOR_PRESETS[course.color] ?? COLOR_PRESETS.indigo;
                const courseSchedules = getCourseSchedules(course);
                const activeTaskCount = tasks.filter(
                  (t) => t.courseId === course.id && t.status !== 'Selesai',
                ).length;

                return (
                  <div
                    key={course.id}
                    id={`course-card-${course.id}`}
                    className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 px-5 py-4 items-center hover:bg-[var(--ef-ground)]/60 transition-colors"
                  >
                    {/* Course Identity */}
                    <div className="md:col-span-5 flex items-stretch gap-3 min-w-0">
                      <div
                        className="w-0.5 rounded-full shrink-0"
                        style={{ backgroundColor: preset.rawHex }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 text-xs text-[var(--ef-muted)] num">
                          <span>{course.code}</span>
                          {selectedSemFilter === 'all' && (
                            <span>· Sem {course.semester ?? currentSemester}</span>
                          )}
                          {activeTaskCount > 0 && (
                            <span className="text-[var(--ef-accent-ink)] font-medium">
                              · {activeTaskCount} tugas aktif
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-semibold text-[var(--ef-text)] truncate">
                          {course.name}
                        </h3>
                        <p className="text-xs text-[var(--ef-muted)] truncate">{course.lecturer}</p>
                      </div>
                    </div>

                    {/* Schedules */}
                    <div className="md:col-span-4 space-y-1.5 text-xs">
                      {courseSchedules.map((sch, idx) => (
                        <div key={sch.id || idx}>
                          <p className="font-medium text-[var(--ef-text)] num">
                            {sch.day} · {sch.timeStart.replace(':', '.')}–
                            {sch.timeEnd.replace(':', '.')}
                          </p>
                          <p className="text-[var(--ef-muted)]">{sch.room}</p>
                        </div>
                      ))}
                    </div>

                    {/* SKS */}
                    <div className="md:col-span-1 flex md:block items-center justify-between text-sm font-medium text-[var(--ef-text)] md:text-right num">
                      <span className="md:hidden text-xs text-[var(--ef-muted)]">SKS</span>
                      <span>{course.sks ?? 3}</span>
                    </div>

                    {/* Actions */}
                    <div className="md:col-span-2 flex items-center md:justify-end gap-1 pt-2 md:pt-0 border-t md:border-t-0 border-[var(--ef-rule)]">
                      <button
                        type="button"
                        onClick={() => openEditModal(course)}
                        aria-label={`Ubah ${course.name}`}
                        className="h-8 px-2.5 rounded-md text-xs font-medium text-[var(--ef-muted)] hover:text-[var(--ef-text)] hover:bg-[var(--ef-hover)] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                        <span>Ubah</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCourseToDelete({ id: course.id, name: course.name })}
                        aria-label={`Hapus ${course.name}`}
                        className="h-8 w-8 rounded-md text-[var(--ef-muted)] hover:text-[var(--ef-negative)] hover:bg-[var(--ef-negative-bg)] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-medium text-[var(--ef-text)]">
              {courses.length === 0
                ? 'Belum ada mata kuliah yang tercatat.'
                : 'Tidak ada mata kuliah yang cocok dengan filter saat ini.'}
            </p>
            <p className="text-xs text-[var(--ef-muted)]">
              Tambahkan mata kuliah secara manual atau impor langsung dari screenshot jadwal kampus.
            </p>
            <div className="pt-2 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={openAddModal}
                className="h-9 px-3.5 rounded-md bg-[var(--ef-accent)] hover:bg-[var(--ef-accent-hover)] text-white text-xs font-medium cursor-pointer"
              >
                Tambah mata kuliah
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Import Callout */}
      <div className="rounded-xl bg-[var(--ef-tonal)] border border-[var(--ef-border)] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Upload className="h-4 w-4 text-[var(--ef-muted)] mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-[var(--ef-text)]">
              Sudah punya jadwal dari portal kampus?
            </p>
            <p className="text-xs text-[var(--ef-muted)] mt-0.5">
              Unggah screenshot KRS, periksa hasil pembacaan, lalu pilih mata kuliah untuk
              ditambahkan.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsUploadModalOpen(true)}
          className="text-sm font-medium text-[var(--ef-accent)] hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <span>Impor jadwal</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Add/Edit Course Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
          role="dialog"
          aria-modal="true"
          id="course-modal"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--ef-rule)]">
              <h2 className="text-base font-semibold text-[var(--ef-text)]">
                {editingCourse ? 'Ubah mata kuliah' : 'Tambah mata kuliah'}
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

            <form
              onSubmit={handleSubmit}
              className="p-6 space-y-4 max-h-[80vh] overflow-y-auto"
            >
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

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-4 space-y-1.5">
                  <label className="text-xs font-medium text-[var(--ef-text)] block">
                    Kode mata kuliah
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    placeholder="IF-301"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-3 text-sm text-[var(--ef-text)]"
                  />
                </div>
                <div className="sm:col-span-8 space-y-1.5">
                  <label className="text-xs font-medium text-[var(--ef-text)] block">
                    Nama mata kuliah
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    placeholder="Rekayasa Perangkat Lunak"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-3 text-sm text-[var(--ef-text)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-6 space-y-1.5">
                  <label className="text-xs font-medium text-[var(--ef-text)] block">
                    Dosen pengampu
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    placeholder="Dr. Ir. Hermawan, M.T."
                    value={lecturer}
                    onChange={(e) => setLecturer(e.target.value)}
                    className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-3 text-sm text-[var(--ef-text)]"
                  />
                </div>
                <div className="sm:col-span-3 space-y-1.5">
                  <label className="text-xs font-medium text-[var(--ef-text)] block">Semester</label>
                  <select
                    value={courseSemester}
                    onChange={(e) => setCourseSemester(Number(e.target.value))}
                    className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-2.5 text-sm text-[var(--ef-text)] num"
                  >
                    {Array.from({ length: 14 }, (_, i) => i + 1).map((sem) => (
                      <option key={sem} value={sem}>
                        Sem {sem}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3 space-y-1.5">
                  <label className="text-xs font-medium text-[var(--ef-text)] block">SKS</label>
                  <select
                    value={sks}
                    onChange={(e) => setSks(Number(e.target.value))}
                    className="w-full h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-2.5 text-sm text-[var(--ef-text)] num"
                  >
                    {[1, 2, 3, 4, 5, 6].map((val) => (
                      <option key={val} value={val}>
                        {val} SKS
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Color picker */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--ef-text)] block">
                  Penanda warna
                </label>
                <div className="flex flex-wrap gap-2">
                  {Object.values(COLOR_PRESETS).map((preset) => {
                    const active = selectedColor === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setSelectedColor(preset.id)}
                        className={`h-8 px-2.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                          active
                            ? 'border-[var(--ef-text)] bg-[var(--ef-tonal)] text-[var(--ef-text)]'
                            : 'border-[var(--ef-border)] text-[var(--ef-muted)] hover:bg-[var(--ef-hover)]'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: preset.rawHex }}
                        />
                        <span>{preset.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Multi-schedule editor */}
              <div className="space-y-2.5 pt-2 border-t border-[var(--ef-rule)]">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[var(--ef-text)]">
                    Jadwal perkuliahan
                  </label>
                  <button
                    type="button"
                    onClick={addScheduleRow}
                    className="text-xs font-medium text-[var(--ef-accent)] hover:underline cursor-pointer"
                  >
                    + Tambah sesi
                  </button>
                </div>

                <div className="space-y-2">
                  {schedules.map((sch) => (
                    <div
                      key={sch.id}
                      className="grid grid-cols-12 gap-2 p-3 rounded-lg bg-[var(--ef-tonal)] border border-[var(--ef-border)]"
                    >
                      <select
                        value={sch.day}
                        onChange={(e) => updateScheduleRow(sch.id, 'day', e.target.value)}
                        aria-label="Hari"
                        className="col-span-6 sm:col-span-3 h-8 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-2 text-xs text-[var(--ef-text)]"
                      >
                        {DAYS_OF_WEEK.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                      <input
                        type="time"
                        value={sch.timeStart}
                        onChange={(e) => updateScheduleRow(sch.id, 'timeStart', e.target.value)}
                        aria-label="Jam mulai"
                        className="col-span-3 sm:col-span-2 h-8 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-1.5 text-xs text-[var(--ef-text)] num"
                      />
                      <input
                        type="time"
                        value={sch.timeEnd}
                        onChange={(e) => updateScheduleRow(sch.id, 'timeEnd', e.target.value)}
                        aria-label="Jam selesai"
                        className="col-span-3 sm:col-span-2 h-8 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-1.5 text-xs text-[var(--ef-text)] num"
                      />
                      <input
                        type="text"
                        placeholder="Ruang 402"
                        value={sch.room}
                        onChange={(e) => updateScheduleRow(sch.id, 'room', e.target.value)}
                        aria-label="Ruangan"
                        className="col-span-10 sm:col-span-4 h-8 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-2 text-xs text-[var(--ef-text)]"
                      />
                      <div className="col-span-2 sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => removeScheduleRow(sch.id)}
                          disabled={schedules.length <= 1}
                          aria-label="Hapus sesi"
                          className="h-8 w-8 rounded-md flex items-center justify-center text-[var(--ef-muted)] hover:text-[var(--ef-negative)] disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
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
                  {editingCourse ? 'Simpan perubahan' : 'Simpan mata kuliah'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Screenshot Import Modal */}
      {isUploadModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
          role="dialog"
          aria-modal="true"
          onClick={() => setIsUploadModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--ef-rule)]">
              <div>
                <h2 className="text-base font-semibold text-[var(--ef-text)]">
                  Impor jadwal dari screenshot
                </h2>
                <p className="text-xs text-[var(--ef-muted)] mt-0.5">
                  Unggah gambar jadwal KRS untuk membaca mata kuliah, jam, dan ruangan secara
                  otomatis.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                aria-label="Tutup"
                className="h-8 w-8 rounded-md flex items-center justify-center text-[var(--ef-muted)] hover:bg-[var(--ef-hover)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {analyzerError && (
                <div
                  className="flex items-start gap-2 px-3.5 py-3 rounded-md text-xs"
                  style={{
                    backgroundColor: 'var(--ef-negative-bg)',
                    color: 'var(--ef-negative-ink)',
                  }}
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{analyzerError}</span>
                </div>
              )}

              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) loadPreviewFile(file);
                }}
                className={`rounded-lg border border-dashed p-6 text-center transition-colors ${
                  isDragging
                    ? 'border-[var(--ef-accent)] bg-[var(--ef-accent-soft)]'
                    : 'border-[var(--ef-control)] bg-[var(--ef-tonal)]'
                }`}
              >
                {uploadPreview ? (
                  <div className="space-y-3">
                    <img
                      src={uploadPreview}
                      alt="Pratinjau screenshot jadwal"
                      className="max-h-56 mx-auto rounded-md border border-[var(--ef-border)] object-contain"
                    />
                    <div className="flex items-center justify-center gap-2">
                      <label className="h-8 px-3 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] text-xs font-medium text-[var(--ef-text)] inline-flex items-center cursor-pointer hover:bg-[var(--ef-hover)]">
                        Ganti gambar
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) loadPreviewFile(f);
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={handleAnalyzeScreenshot}
                        disabled={isAnalyzing}
                        className="h-8 px-3.5 rounded-md bg-[var(--ef-accent)] hover:bg-[var(--ef-accent-hover)] text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                      >
                        {isAnalyzing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>{isAnalyzing ? 'Menganalisis...' : 'Baca jadwal'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="block cursor-pointer space-y-2 py-4">
                    <Upload className="h-6 w-6 text-[var(--ef-muted)] mx-auto" />
                    <p className="text-sm font-medium text-[var(--ef-text)]">
                      Pilih gambar atau seret ke sini
                    </p>
                    <p className="text-xs text-[var(--ef-muted)]">
                      Format PNG, JPG, atau WEBP. Memerlukan GEMINI_API_KEY di server.
                    </p>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) loadPreviewFile(f);
                      }}
                    />
                  </label>
                )}
              </div>

              {/* Parsed results */}
              {parsedCourses.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-[var(--ef-text)]">
                      Hasil pembacaan ({parsedCourses.length} mata kuliah)
                    </p>
                  </div>
                  <div className="divide-y divide-[var(--ef-rule)] rounded-lg border border-[var(--ef-border)]">
                    {parsedCourses.map((c, idx) => {
                      const checked = Boolean(selectedParsedIndexes[idx]);
                      return (
                        <label
                          key={`${c.code}-${idx}`}
                          className="flex items-start gap-3 p-3 cursor-pointer hover:bg-[var(--ef-ground)]/50"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedParsedIndexes((prev) => ({
                                ...prev,
                                [idx]: !prev[idx],
                              }))
                            }
                            className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center shrink-0 ${
                              checked
                                ? 'bg-[var(--ef-accent)] border-[var(--ef-accent)] text-white'
                                : 'border-[var(--ef-control)]'
                            }`}
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </button>
                          <div className="min-w-0 flex-1 text-xs">
                            <p className="font-semibold text-[var(--ef-text)]">
                              {c.code} · {c.name}
                            </p>
                            <p className="text-[var(--ef-muted)] mt-0.5 num">
                              {c.day} {c.timeStart}–{c.timeEnd} · {c.room} · {c.sks} SKS
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--ef-rule)]">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="h-9 px-4 rounded-md border border-[var(--ef-control)] text-sm font-medium text-[var(--ef-text)] hover:bg-[var(--ef-hover)] cursor-pointer"
                >
                  Tutup
                </button>
                {parsedCourses.length > 0 && (
                  <button
                    type="button"
                    onClick={handleImportSelected}
                    className="h-9 px-4 rounded-md bg-[var(--ef-accent)] hover:bg-[var(--ef-accent-hover)] text-white text-sm font-medium cursor-pointer"
                  >
                    Tambahkan yang dipilih
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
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
              Hapus <strong className="text-[var(--ef-text)]">{courseToDelete.name}</strong>? Tugas
              yang terhubung dengan mata kuliah ini juga akan dihapus.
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
