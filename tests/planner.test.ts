import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateSchedules, overlaps } from '../src/planner/generate';
import { fixOcr, mergePlannerCourses, parseScheduleText } from '../src/planner/parse';
import { defaultPlannerPrefs, toMin, type PlannerCourse } from '../src/planner/types';
import { convertPicksToEduFlowCourses } from '../src/planner/bridge';

const sec = (label: string, ...slots: [number, string, string][]) => ({
  id: label,
  label,
  slots: slots.map(([day, a, b]) => ({
    day,
    start: toMin(+a.slice(0, 2), +a.slice(3)),
    end: toMin(+b.slice(0, 2), +b.slice(3)),
    room: '',
  })),
});
const course = (name: string, ...sections: ReturnType<typeof sec>[]): PlannerCourse => ({
  id: name,
  name,
  sections,
});

test('bentrok: irisan waktu di hari sama, bersambung tidak bentrok', () => {
  const s = (day: number, a: number, b: number) => ({ day, start: a, end: b, room: '' });
  assert.equal(overlaps(s(0, 450, 600), s(0, 590, 700)), true);
  assert.equal(overlaps(s(0, 450, 600), s(0, 600, 700)), false);
  assert.equal(overlaps(s(0, 450, 600), s(1, 450, 600)), false);
});

test('menyusun semua kombinasi tanpa bentrok', () => {
  const courses = [
    course('Basis Data', sec('A', [0, '07:30', '10:00']), sec('B', [2, '13:00', '15:30'])),
    course('Jarkom', sec('A', [0, '08:00', '10:30']), sec('B', [3, '07:30', '10:00'])),
    course('Statistika', sec('A', [2, '13:00', '14:40'])),
  ];
  const r = generateSchedules(courses, defaultPlannerPrefs());
  assert.equal(r.total, 1);
  assert.deepEqual(
    r.ranked[0].picks.map((p) => `${p.course.name}:${p.section.label}`),
    ['Basis Data:A', 'Jarkom:B', 'Statistika:A'],
  );
});

test('menjelaskan pasangan yang pasti bentrok saat hasilnya nol', () => {
  const courses = [
    course('Kalkulus', sec('A', [1, '07:30', '10:00'])),
    course('Fisika', sec('A', [1, '09:00', '11:30']), sec('B', [1, '08:00', '09:00'])),
  ];
  const r = generateSchedules(courses, defaultPlannerPrefs());
  assert.equal(r.total, 0);
  assert.deepEqual(r.clashes, [['Kalkulus', 'Fisika']]);
});

test('preferensi mengubah urutan', () => {
  const courses = [
    course(
      'PBO',
      sec('A', [0, '07:00', '09:30']),
      sec('B', [4, '13:00', '15:30']),
      sec('C', [1, '10:00', '12:30']),
    ),
    course('IMK', sec('A', [1, '13:00', '15:30'])),
  ];
  const p = defaultPlannerPrefs();
  p.morning.on = true;
  p.freeDays.on = true;
  const r = generateSchedules(courses, p);
  assert.equal(r.total, 3);
  assert.equal(r.ranked[0].picks[0].section.label, 'C');
  assert.equal(r.ranked[0].stats.gap, 30);
  assert.equal(r.ranked[0].stats.days, 1);
  assert.ok(r.ranked.at(-1)!.score > r.ranked[0].score);

  const q = defaultPlannerPrefs();
  q.homeEarly = { on: true, after: toMin(15) };
  const r2 = generateSchedules(courses, q);
  assert.notEqual(r2.ranked.at(-1)!.stats.late, 0);
  assert.equal(r2.ranked[0].stats.late, 1);
});

test('kelas yang bentrok dengan dirinya sendiri dilaporkan', () => {
  const r = generateSchedules(
    [
      course(
        'X',
        sec('A', [0, '07:00', '09:00'], [0, '08:00', '10:00']),
        sec('B', [1, '07:00', '09:00']),
      ),
    ],
    defaultPlannerPrefs(),
  );
  assert.deepEqual(r.broken, ['X (A)']);
  assert.equal(r.total, 1);
});

test('membaca format garis tegak, kode, dan pertemuan ganda', () => {
  const { courses, issues } = parseScheduleText(`
No | Kode | Mata Kuliah | Kelas | Hari | Jam | Ruang
1 | IF2201 | Basis Data | A | Senin | 07:30-10:00 | R.301
2 | IF2201 | Basis Data | A | Rabu | 07:30 - 09:10 | R.302
IF2202 Jaringan Komputer B Kamis, 13.00 s/d 15.30 Lab 2
Kalkulus II   Kelas C   Jum'at 08.00–09.40   Gedung F
`);
  assert.deepEqual(issues, []);
  assert.equal(courses.length, 3);
  const bd = courses[0];
  assert.equal(bd.name, 'Basis Data');
  assert.equal(bd.code, 'IF2201');
  assert.equal(bd.sections.length, 1);
  assert.deepEqual(
    bd.sections[0].slots.map((s) => [s.day, s.start, s.end, s.room]),
    [
      [0, 450, 600, 'R.301'],
      [2, 450, 550, 'R.302'],
    ],
  );
});

test('baris judul matkul berlaku untuk baris kelas di bawahnya', () => {
  const { courses, issues } = parseScheduleText(`Struktur Data
A  Selasa 07:30-10:00  R.201
B  Kamis 10:00-12:30  R.202
Sistem Operasi
Senin 13:00-15:30 Lab 1
Senin 15:30-18:00 Lab 1`);
  assert.deepEqual(issues, []);
  assert.deepEqual(
    courses.map((c) => [c.name, c.sections.map((s) => s.label)]),
    [
      ['Struktur Data', ['A', 'B']],
      ['Sistem Operasi', ['A', 'B']],
    ],
  );
});

test('salah baca OCR di jam dibetulkan dan baris rusak dilaporkan', () => {
  assert.equal(fixOcr('Senin O7:3O-1O.0O'), 'Senin 07:30-10.00');
  assert.equal(fixOcr('R.301'), 'R.301');
  const { courses, issues } = parseScheduleText(
    'Basis Data A Senin O7.3O-l0.00 R.301\nJarkom B Selasa jam ilang\nPBO C 07:30-09:00',
  );
  assert.equal(courses.length, 1);
  assert.equal(courses[0].sections[0].slots[0].end, 600);
  assert.deepEqual(
    issues.map((i) => i.line),
    [2, 3],
  );
});

test('menggabungkan hasil tempel ke data yang ada', () => {
  const a = [course('Basis Data', sec('A', [0, '07:30', '10:00']))];
  const b = [
    course('basis data', sec('A', [1, '07:30', '10:00']), sec('B', [2, '07:30', '10:00'])),
    course('IMK', sec('A', [3, '07:30', '10:00'])),
  ];
  const m = mergePlannerCourses(a, b);
  assert.equal(m.length, 2);
  assert.deepEqual(
    m[0].sections.map((s) => [s.label, s.slots[0].day]),
    [
      ['A', 1],
      ['B', 2],
    ],
  );
  assert.equal(a[0].sections[0].slots[0].day, 0);
});

test('hasil OCR tabel dengan spasi acak dan tanda kutip nyasar', () => {
  const { courses, issues } = parseScheduleText(`No Kode MataKuliah Kelas Hari          Jam        Ruang
1 IF2201 “Basis Data      A         Senin 07:30 - 10:00 R.301
2 IF2201 “Basis Data      B         Rabu 13:00 -15:30 R.302
4     IF2205 Struktur Data B         Kamis 07:30-10:00 Lab2
IF3104 Rekayasa Perangkat Lunak      Cc     Jumat, 08.00 - 10.30      Lab RPL`);
  assert.deepEqual(issues, []);
  assert.deepEqual(
    courses.map((c) => [c.code, c.name, c.sections.map((s) => s.label)]),
    [
      ['IF2201', 'Basis Data', ['A', 'B']],
      ['IF2205', 'Struktur Data', ['B']],
      ['IF3104', 'Rekayasa Perangkat Lunak', ['C']],
    ],
  );
});

test('konversi kombinasi jadwal terpilih ke format Mata Kuliah EduFlow', () => {
  const courses = [
    {
      id: 'pc1',
      code: 'IF2201',
      name: 'Basis Data',
      sections: [
        {
          id: 'ps1',
          label: 'A',
          slots: [
            { day: 0, start: toMin(7, 30), end: toMin(10, 0), room: 'R.301' },
            { day: 2, start: toMin(13, 0), end: toMin(14, 40), room: 'Lab 2' },
          ],
        },
      ],
    },
  ];
  const r = generateSchedules(courses, defaultPlannerPrefs());
  const converted = convertPicksToEduFlowCourses(r.ranked[0].picks, 5);
  assert.equal(converted.length, 1);
  assert.equal(converted[0].code, 'IF2201');
  assert.equal(converted[0].semester, 5);
  assert.equal(converted[0].schedules?.length, 2);
  assert.equal(converted[0].schedules?.[0].day, 'Senin');
  assert.equal(converted[0].schedules?.[0].timeStart, '07:30');
  assert.equal(converted[0].schedules?.[1].day, 'Rabu');
});
