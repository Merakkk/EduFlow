import type { Course, CourseSchedule } from '../types';

export const GRADE_VALUES: Record<string, number> = {
  A: 4.0,
  'B+': 3.5,
  B: 3.0,
  'C+': 2.5,
  C: 2.0,
  D: 1.0,
  E: 0.0,
};

export const GRADE_LIST = ['A', 'B+', 'B', 'C+', 'C', 'D', 'E'] as const;

export const DEFAULT_MANUAL_SEMESTER_SKS = 18;
export const DEFAULT_TARGET_TOTAL_SKS = 144;

export function getCourseSchedules(course: Course): CourseSchedule[] {
  if (course.schedules && course.schedules.length > 0) {
    return course.schedules;
  }
  const days = course.days && course.days.length > 0 ? course.days : [course.day || 'Senin'];
  return days.map((day, idx) => ({
    id: `legacy-${course.id}-${idx}`,
    day,
    timeStart: course.timeStart || '08:00',
    timeEnd: course.timeEnd || '09:40',
    room: course.room || 'Ruang kelas',
  }));
}

export interface SemesterSummary {
  semester: number;
  ips: number | null;
  totalMutu: number;
  gradedSks: number;
  enrolledSks: number;
  courseCount: number;
  gradedCourseCount: number;
  source: 'courses' | 'manual' | 'empty';
}

export function calculateSemesterSummary(
  semester: number,
  courses: Course[],
  semesterGPAs: Record<number, number>,
  semesterSksMap: Record<number, number>,
  currentSemester: number,
): SemesterSummary {
  const semCourses = courses.filter((c) => (c.semester ?? currentSemester) === semester);
  const enrolledSks = semCourses.reduce((sum, c) => sum + (c.sks && c.sks > 0 ? c.sks : 3), 0);

  const gradedCourses = semCourses.filter(
    (c) => Boolean(c.grade) && GRADE_VALUES[c.grade as string] !== undefined && (c.sks ?? 3) > 0,
  );

  if (gradedCourses.length > 0) {
    let totalMutu = 0;
    let gradedSks = 0;
    for (const c of gradedCourses) {
      const sks = c.sks && c.sks > 0 ? c.sks : 3;
      const weight = GRADE_VALUES[c.grade as string];
      totalMutu += weight * sks;
      gradedSks += sks;
    }
    return {
      semester,
      ips: gradedSks > 0 ? totalMutu / gradedSks : null,
      totalMutu,
      gradedSks,
      enrolledSks,
      courseCount: semCourses.length,
      gradedCourseCount: gradedCourses.length,
      source: 'courses',
    };
  }

  const manualIps = semesterGPAs[semester];
  if (manualIps !== undefined && Number.isFinite(manualIps) && manualIps > 0) {
    const manualSks =
      semesterSksMap[semester] !== undefined && semesterSksMap[semester] > 0
        ? semesterSksMap[semester]
        : enrolledSks > 0
          ? enrolledSks
          : DEFAULT_MANUAL_SEMESTER_SKS;
    return {
      semester,
      ips: manualIps,
      totalMutu: manualIps * manualSks,
      gradedSks: manualSks,
      enrolledSks: enrolledSks > 0 ? enrolledSks : manualSks,
      courseCount: semCourses.length,
      gradedCourseCount: 0,
      source: 'manual',
    };
  }

  return {
    semester,
    ips: null,
    totalMutu: 0,
    gradedSks: 0,
    enrolledSks,
    courseCount: semCourses.length,
    gradedCourseCount: 0,
    source: 'empty',
  };
}

export interface AcademicOverview {
  semestersList: number[];
  semesterSummaries: SemesterSummary[];
  cumulativeIPK: number | null;
  totalMutu: number;
  totalCompletedSks: number;
  completedSemesterCount: number;
  currentSemesterSks: number;
  currentSemesterCourseCount: number;
}

/**
 * Single Source of Truth for SKS-weighted cumulative IPK across all screens.
 * Uses unrounded total quality points (mutu) divided by total graded SKS.
 */
export function calculateAcademicOverview(
  courses: Course[],
  semesterGPAs: Record<number, number>,
  semesterSksMap: Record<number, number> = {},
  currentSemester: number = 1,
): AcademicOverview {
  const manualSems = Object.keys(semesterGPAs)
    .map(Number)
    .filter((n) => Number.isFinite(n) && n >= 1);
  const courseSems = courses
    .map((c) => c.semester ?? currentSemester)
    .filter((n) => Number.isFinite(n) && n >= 1);

  const maxSemester = Math.max(1, currentSemester, ...manualSems, ...courseSems);
  const semestersList = Array.from({ length: maxSemester }, (_, i) => i + 1);

  const semesterSummaries = semestersList.map((sem) =>
    calculateSemesterSummary(sem, courses, semesterGPAs, semesterSksMap, currentSemester),
  );

  let totalMutu = 0;
  let totalCompletedSks = 0;
  let completedSemesterCount = 0;

  for (const summary of semesterSummaries) {
    if (summary.gradedSks > 0 && summary.ips !== null) {
      totalMutu += summary.totalMutu;
      totalCompletedSks += summary.gradedSks;
      completedSemesterCount += 1;
    }
  }

  const cumulativeIPK = totalCompletedSks > 0 ? totalMutu / totalCompletedSks : null;
  const currentSummary = semesterSummaries.find((s) => s.semester === currentSemester);

  return {
    semestersList,
    semesterSummaries,
    cumulativeIPK,
    totalMutu,
    totalCompletedSks,
    completedSemesterCount,
    currentSemesterSks: currentSummary?.enrolledSks ?? 0,
    currentSemesterCourseCount: currentSummary?.courseCount ?? 0,
  };
}

export type TargetStatus =
  | 'no_remaining_sks'
  | 'achieved'
  | 'reachable'
  | 'challenging'
  | 'impossible';

export interface GraduationTargetEstimate {
  remainingSks: number;
  requiredAverage: number | null;
  status: TargetStatus;
}

export function estimateGraduationTarget(
  currentTotalMutu: number,
  completedSks: number,
  targetIpk: number,
  targetTotalSks: number = DEFAULT_TARGET_TOTAL_SKS,
): GraduationTargetEstimate {
  const remainingSks = targetTotalSks - completedSks;
  if (remainingSks <= 0) {
    const currentIpk = completedSks > 0 ? currentTotalMutu / completedSks : 0;
    return {
      remainingSks: 0,
      requiredAverage: null,
      status: currentIpk >= targetIpk ? 'achieved' : 'no_remaining_sks',
    };
  }

  const neededMutu = targetIpk * targetTotalSks - currentTotalMutu;
  const requiredAverage = neededMutu / remainingSks;

  if (requiredAverage <= 0) {
    return { remainingSks, requiredAverage: 0, status: 'achieved' };
  }
  if (requiredAverage > 4.0) {
    return { remainingSks, requiredAverage, status: 'impossible' };
  }
  if (requiredAverage >= 3.65) {
    return { remainingSks, requiredAverage, status: 'challenging' };
  }
  return { remainingSks, requiredAverage, status: 'reachable' };
}

export function formatGpa(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return rounded.toFixed(2).replace('.', ',');
}
