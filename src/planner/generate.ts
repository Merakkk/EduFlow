import type {
  PlannerCourse,
  PlannerPick,
  PlannerPrefs,
  PlannerSection,
  PlannerSlot,
} from './types';

export const overlaps = (a: PlannerSlot, b: PlannerSlot) =>
  a.day === b.day && a.start < b.end && b.start < a.end;

const sectionsClash = (a: PlannerSection, b: PlannerSection) =>
  a.slots.some((x) => b.slots.some((y) => overlaps(x, y)));

/** Kelas yang jadwalnya bentrok dengan dirinya sendiri (data salah ketik). */
const selfClash = (s: PlannerSection) =>
  s.slots.some((x, i) => s.slots.some((y, j) => i < j && overlaps(x, y)));

export type PlannerStats = {
  early: number;
  busyFreeDays: number[];
  days: number;
  gap: number;
  late: number;
  firstStart: number;
  lastEnd: number;
};

export function computeStats(picks: PlannerPick[], prefs: PlannerPrefs): PlannerStats {
  const slots = picks.flatMap((p) => p.section.slots);
  const byDay = new Map<number, PlannerSlot[]>();
  for (const s of slots) {
    byDay.set(s.day, [...(byDay.get(s.day) ?? []), s]);
  }
  let gap = 0;
  for (const list of byDay.values()) {
    list.sort((a, b) => a.start - b.start);
    for (let i = 1; i < list.length; i++) {
      gap += Math.max(0, list[i].start - list[i - 1].end);
    }
  }
  return {
    early: slots.filter((s) => s.start < prefs.morning.before).length,
    busyFreeDays: prefs.freeDays.days.filter((d) => byDay.has(d)),
    days: byDay.size,
    gap,
    late: slots.filter((s) => s.end > prefs.homeEarly.after).length,
    firstStart: Math.min(...slots.map((s) => s.start)),
    lastEnd: Math.max(...slots.map((s) => s.end)),
  };
}

/**
 * Skor penalti: makin kecil makin cocok.
 * 1 hari yang seharusnya kosong ≈ 3 kelas pagi ≈ 3 kelas pulang sore ≈ 7,5 jam jeda.
 */
export function scoreSchedule(st: PlannerStats, prefs: PlannerPrefs): number {
  let p = 0;
  if (prefs.morning.on) p += st.early * 10;
  if (prefs.freeDays.on) {
    p += prefs.freeDays.days.length ? st.busyFreeDays.length * 30 : st.days * 30;
  }
  if (prefs.gaps.on) p += (st.gap / 60) * 4;
  if (prefs.homeEarly.on) p += st.late * 10;
  return p + st.days * 0.5 + st.gap / 6000;
}

export type RankedSchedule = {
  picks: PlannerPick[];
  stats: PlannerStats;
  score: number;
};

export type GenerateResult = {
  ranked: RankedSchedule[];
  total: number;
  truncated: boolean;
  clashes: [string, string][];
  broken: string[];
  empty: string[];
};

export function generateSchedules(
  courses: PlannerCourse[],
  prefs: PlannerPrefs,
  maxResults = 300,
  maxExplore = 200_000,
): GenerateResult {
  const broken: string[] = [];
  const empty: string[] = [];
  const usable = courses
    .map((c) => {
      const sections = c.sections.filter((s) => {
        if (!s.slots.length) return false;
        if (selfClash(s)) {
          broken.push(`${c.name} (${s.label})`);
          return false;
        }
        return true;
      });
      if (!sections.length) empty.push(c.name);
      return { course: c, sections };
    })
    .filter((x) => x.sections.length);

  const clashes: [string, string][] = [];
  for (let i = 0; i < usable.length; i++) {
    for (let j = i + 1; j < usable.length; j++) {
      if (
        usable[i].sections.every((a) => usable[j].sections.every((b) => sectionsClash(a, b)))
      ) {
        clashes.push([usable[i].course.name, usable[j].course.name]);
      }
    }
  }

  const order = [...usable].sort((a, b) => a.sections.length - b.sections.length);
  const found: RankedSchedule[] = [];
  let total = 0;
  let truncated = false;
  const chosen: PlannerPick[] = [];

  const walk = (k: number) => {
    if (truncated) return;
    if (k === order.length) {
      total++;
      if (total > maxExplore) {
        truncated = true;
        total--;
        return;
      }
      const picks = courses.flatMap((c) => chosen.filter((p) => p.course.id === c.id));
      const st = computeStats(picks, prefs);
      found.push({ picks, stats: st, score: scoreSchedule(st, prefs) });
      return;
    }
    const { course, sections } = order[k];
    for (const section of sections) {
      if (chosen.some((p) => sectionsClash(p.section, section))) continue;
      chosen.push({ course, section });
      walk(k + 1);
      chosen.pop();
    }
  };
  if (order.length) walk(0);

  found.sort((a, b) => a.score - b.score);
  return { ranked: found.slice(0, maxResults), total, truncated, clashes, broken, empty };
}
