import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAcademicOverview,
  estimateGraduationTarget,
  formatGpa,
  getCourseSchedules,
} from '../src/utils/academic';
import {
  addDays,
  getDayDifference,
  getDeadlineAlert,
  getIndonesianDayName,
  getWeekDates,
} from '../src/utils/dateHelpers';
import type { Course } from '../src/types';

describe('academic SKS-weighted IPS & IPK calculations', () => {
  it('computes SKS-weighted cumulative IPK from manual semesters without premature rounding', () => {
    const overview = calculateAcademicOverview(
      [],
      { 1: 3.75, 2: 3.80, 3: 3.85, 4: 3.90 },
      { 1: 18, 2: 18, 3: 18, 4: 18 },
      5,
    );

    assert.equal(overview.totalCompletedSks, 72);
    assert.equal(overview.completedSemesterCount, 4);
    // (3.75 + 3.80 + 3.85 + 3.90) / 4 = 3.825 -> formatted 3,83
    assert.ok(Math.abs((overview.cumulativeIPK ?? 0) - 3.825) < 1e-9);
    assert.equal(formatGpa(overview.cumulativeIPK), '3,83');
  });

  it('weights semesters by SKS instead of flat averaging', () => {
    const courses: Course[] = [
      {
        id: 'c1',
        code: 'IF-101',
        name: 'Algoritma',
        lecturer: 'Dosen A',
        room: 'R1',
        day: 'Senin',
        timeStart: '08:00',
        timeEnd: '09:40',
        color: 'indigo',
        semester: 1,
        sks: 4,
        grade: 'A', // 4 * 4.0 = 16
      },
      {
        id: 'c2',
        code: 'IF-102',
        name: 'Etika',
        lecturer: 'Dosen B',
        room: 'R2',
        day: 'Selasa',
        timeStart: '10:00',
        timeEnd: '11:40',
        color: 'teal',
        semester: 2,
        sks: 2,
        grade: 'B', // 2 * 3.0 = 6
      },
    ];

    const overview = calculateAcademicOverview(courses, {}, {}, 2);
    // Weighted IPK = (16 + 6) / (4 + 2) = 22 / 6 = 3.666666...
    // (Flat average would have been (4.0 + 3.0) / 2 = 3.50)
    assert.equal(overview.totalCompletedSks, 6);
    assert.ok(Math.abs((overview.cumulativeIPK ?? 0) - 22 / 6) < 1e-9);
    assert.equal(formatGpa(overview.cumulativeIPK), '3,67');
  });

  it('estimates required average GPA for remaining SKS accurately', () => {
    // 72 SKS completed with exact totalMutu = 275.4 (IPK 3.825)
    // Target 3.90 over 144 SKS => needed = 561.6 - 275.4 = 286.2 over 72 SKS = 3.975
    const est = estimateGraduationTarget(275.4, 72, 3.9, 144);
    assert.equal(est.remainingSks, 72);
    assert.equal(est.status, 'challenging');
    assert.ok(Math.abs((est.requiredAverage ?? 0) - 3.975) < 1e-9);

    const impossible = estimateGraduationTarget(216, 72, 3.9, 144);
    assert.equal(impossible.status, 'impossible');
  });

  it('normalizes legacy single-schedule and modern multi-schedule courses', () => {
    const legacy: Course = {
      id: 'legacy1',
      code: 'IF-1',
      name: 'Legacy',
      lecturer: 'D',
      room: 'R101',
      day: 'Rabu',
      timeStart: '09:00',
      timeEnd: '10:40',
      color: 'blue',
    };
    const schedules = getCourseSchedules(legacy);
    assert.equal(schedules.length, 1);
    assert.equal(schedules[0].day, 'Rabu');
    assert.equal(schedules[0].room, 'R101');
  });
});

describe('local Indonesian date helpers', () => {
  it('computes day differences without timezone drift', () => {
    assert.equal(getDayDifference('2026-12-03', '2026-12-02'), 1);
    assert.equal(getDayDifference('2026-12-02', '2026-12-02'), 0);
    assert.equal(getDayDifference('2026-11-30', '2026-12-02'), -2);
    assert.equal(addDays('2026-12-02', 5), '2026-12-07');
  });

  it('returns Monday-Sunday week dates containing anchor date', () => {
    // 2026-12-02 is Wednesday (Rabu)
    assert.equal(getIndonesianDayName('2026-12-02'), 'Rabu');
    const week = getWeekDates('2026-12-02', '2026-12-02');
    assert.equal(week.length, 7);
    assert.equal(week[0].dayFull, 'Senin');
    assert.equal(week[0].dateStr, '2026-11-30');
    assert.equal(week[6].dayFull, 'Minggu');
    assert.equal(week[6].dateStr, '2026-12-06');
    assert.equal(week[2].isToday, true);
  });

  it('generates deadline alerts for overdue, today, H-1, H-3, and H-7', () => {
    assert.equal(getDeadlineAlert('2026-12-01', '2026-12-02', 'Proses')?.type, 'danger');
    assert.equal(getDeadlineAlert('2026-12-03', '2026-12-02', 'Belum Mulai')?.shortText, 'Besok');
    assert.equal(getDeadlineAlert('2026-12-05', '2026-12-02', 'Proses')?.type, 'warning');
    assert.equal(getDeadlineAlert('2026-12-02', '2026-12-02', 'Selesai'), null);
  });
});
