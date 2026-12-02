// Hari: 0 = Senin ... 6 = Minggu. Jam disimpan sebagai menit sejak 00:00.
export const PLANNER_DAYS = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
] as const;

export type PlannerSlot = {
  day: number;
  start: number;
  end: number;
  room: string;
};

/** Satu kelas (paralel) dari sebuah mata kuliah, bisa bertemu lebih dari sekali seminggu. */
export type PlannerSection = {
  id: string;
  label: string;
  slots: PlannerSlot[];
};

export type PlannerCourse = {
  id: string;
  name: string;
  code?: string;
  sections: PlannerSection[];
};

export type PlannerPrefs = {
  morning: { on: boolean; before: number };   // hindari kelas yang mulai sebelum jam ini
  freeDays: { on: boolean; days: number[] };  // hari yang ingin kosong; kosong = sesedikit mungkin hari
  gaps: { on: boolean };                      // jeda antarkelas sependek mungkin
  homeEarly: { on: boolean; after: number };  // hindari kelas yang selesai lewat jam ini
};

export const defaultPlannerPrefs = (): PlannerPrefs => ({
  morning: { on: false, before: 8 * 60 },
  freeDays: { on: false, days: [4] },
  gaps: { on: false },
  homeEarly: { on: false, after: 15 * 60 },
});

export type PlannerPick = {
  course: PlannerCourse;
  section: PlannerSection;
};

export const toMin = (h: number, m = 0) => h * 60 + m;

export const fmtMin = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

let seq = 0;
export const uid = (p = 'id') => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`;
