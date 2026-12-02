import type { Course } from '../types';
import { COLOR_PRESETS } from '../data/initialData';
import { fmtMin, PLANNER_DAYS, type PlannerPick } from './types';

function makeCourseCode(name: string, index: number): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0 && !/^(dan|yang|di|ke|dari)$/i.test(w));
  if (words.length >= 2) {
    const abbr = words
      .slice(0, 3)
      .map((w) => w[0].toUpperCase())
      .join('');
    return `${abbr}-${101 + index}`;
  }
  const prefix = (words[0] || 'MK').slice(0, 3).toUpperCase();
  return `${prefix}-${101 + index}`;
}

export function convertPicksToEduFlowCourses(
  picks: PlannerPick[],
  targetSemester: number,
): Omit<Course, 'id'>[] {
  const colorKeys = Object.keys(COLOR_PRESETS);

  return picks.map((pick, idx) => {
    const schedules = pick.section.slots.map((slot, sIdx) => ({
      id: `sch-plan-${Date.now()}-${idx}-${sIdx}`,
      day: PLANNER_DAYS[slot.day] ?? 'Senin',
      timeStart: fmtMin(slot.start),
      timeEnd: fmtMin(slot.end),
      room: slot.room || `Kelas ${pick.section.label}`,
    }));

    const first = schedules[0] ?? {
      day: 'Senin',
      timeStart: '08:00',
      timeEnd: '09:40',
      room: `Kelas ${pick.section.label}`,
    };

    return {
      code: (pick.course.code || makeCourseCode(pick.course.name, idx)).toUpperCase(),
      name: pick.course.name,
      lecturer: `Kelas ${pick.section.label}`,
      room: first.room,
      day: first.day,
      days: schedules.map((s) => s.day),
      timeStart: first.timeStart,
      timeEnd: first.timeEnd,
      color: colorKeys[idx % colorKeys.length],
      sks: 3,
      semester: targetSemester,
      grade: '-',
      schedules,
    };
  });
}
