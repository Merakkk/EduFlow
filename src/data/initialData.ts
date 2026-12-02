import type { Course, Task } from '../types';
import { addDays, getIndonesianDayName, getTodayDateString } from '../utils/dateHelpers';

export const DAYS_OF_WEEK = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
] as const;

export const INITIAL_SEMESTER_GPAS: Record<number, number> = {
  1: 3.75,
  2: 3.80,
  3: 3.85,
  4: 3.90,
};

export const INITIAL_SEMESTER_SKS: Record<number, number> = {
  1: 18,
  2: 18,
  3: 18,
  4: 18,
};

export function createInitialCourses(anchorDateStr: string = getTodayDateString()): Course[] {
  const todayDay = getIndonesianDayName(anchorDateStr);
  const weekdayPool = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
  const primaryDay = weekdayPool.includes(todayDay) ? todayDay : 'Senin';
  const otherDays = weekdayPool.filter((d) => d !== primaryDay);

  return [
    {
      id: 'c1',
      code: 'IF-301',
      name: 'Rekayasa Perangkat Lunak',
      lecturer: 'Dr. Ir. Hermawan, M.T.',
      room: 'Ruang 402, Gedung Baru',
      day: primaryDay,
      days: [primaryDay],
      timeStart: '08:00',
      timeEnd: '09:40',
      color: 'indigo',
      sks: 3,
      semester: 5,
      grade: '-',
      schedules: [
        {
          id: 'sch-c1-1',
          day: primaryDay,
          timeStart: '08:00',
          timeEnd: '09:40',
          room: 'Ruang 402, Gedung Baru',
        },
      ],
    },
    {
      id: 'c2',
      code: 'IF-302',
      name: 'Desain & Analisis Algoritma',
      lecturer: 'Prof. Supriadi, Ph.D.',
      room: 'Lab Komputasi A',
      day: otherDays[0],
      days: [otherDays[0]],
      timeStart: '10:00',
      timeEnd: '11:40',
      color: 'teal',
      sks: 3,
      semester: 5,
      grade: '-',
      schedules: [
        {
          id: 'sch-c2-1',
          day: otherDays[0],
          timeStart: '10:00',
          timeEnd: '11:40',
          room: 'Lab Komputasi A',
        },
      ],
    },
    {
      id: 'c3',
      code: 'IF-303',
      name: 'Sistem Basis Data',
      lecturer: 'Amalia Lestari, S.Kom., M.I.T.',
      room: 'Lab Database 2',
      day: primaryDay,
      days: [primaryDay],
      timeStart: '13:00',
      timeEnd: '14:40',
      color: 'emerald',
      sks: 3,
      semester: 5,
      grade: '-',
      schedules: [
        {
          id: 'sch-c3-1',
          day: primaryDay,
          timeStart: '13:00',
          timeEnd: '14:40',
          room: 'Lab Database 2',
        },
      ],
    },
    {
      id: 'c4',
      code: 'IF-304',
      name: 'Pemrograman Web',
      lecturer: 'Riza Fauzi, M.Cs.',
      room: 'Ruang 104, Gedung Teknik',
      day: otherDays[1],
      days: [otherDays[1]],
      timeStart: '08:00',
      timeEnd: '10:30',
      color: 'amber',
      sks: 3,
      semester: 5,
      grade: '-',
      schedules: [
        {
          id: 'sch-c4-1',
          day: otherDays[1],
          timeStart: '08:00',
          timeEnd: '10:30',
          room: 'Ruang 104, Gedung Teknik',
        },
      ],
    },
    {
      id: 'c5',
      code: 'IF-305',
      name: 'Kecerdasan Buatan',
      lecturer: 'Dr. Eng. Yanuardi, S.T.',
      room: 'Ruang Seminar Utama',
      day: otherDays[2],
      days: [otherDays[2]],
      timeStart: '09:00',
      timeEnd: '11:30',
      color: 'rose',
      sks: 3,
      semester: 5,
      grade: '-',
      schedules: [
        {
          id: 'sch-c5-1',
          day: otherDays[2],
          timeStart: '09:00',
          timeEnd: '11:30',
          room: 'Ruang Seminar Utama',
        },
      ],
    },
  ];
}

export function createInitialTasks(anchorDateStr: string = getTodayDateString()): Task[] {
  return [
    {
      id: 't1',
      courseId: 'c1',
      title: 'Analisis Kebutuhan Sistem CRM',
      description:
        'Menyusun dokumen SRS untuk rancangan sistem Customer Relationship Management (CRM) ritel.',
      deadline: addDays(anchorDateStr, 1),
      priority: 'Tinggi',
      status: 'Proses',
    },
    {
      id: 't2',
      courseId: 'c2',
      title: 'Implementasi Algoritma Prim',
      description:
        'Menulis program pencarian Minimum Spanning Tree dengan algoritma Prim dalam Python beserta analisis kompleksitas.',
      deadline: addDays(anchorDateStr, 3),
      priority: 'Tinggi',
      status: 'Belum Mulai',
    },
    {
      id: 't5',
      courseId: 'c5',
      title: 'Logika Fuzzy Mamdani',
      description:
        'Mengerjakan studi kasus perhitungan manual logika fuzzy metode Mamdani untuk penilaian kelayakan kredit.',
      deadline: addDays(anchorDateStr, 5),
      priority: 'Sedang',
      status: 'Proses',
    },
    {
      id: 't3',
      courseId: 'c3',
      title: 'Perancangan ERD Database Toko Online',
      description:
        'Membuat diagram ER lengkap dengan relasi, kardinalitas, dan konversi ke model relasional fisik.',
      deadline: addDays(anchorDateStr, 7),
      priority: 'Sedang',
      status: 'Belum Mulai',
    },
    {
      id: 't4',
      courseId: 'c4',
      title: 'Slicing HTML/CSS Landing Page',
      description:
        'Mengimplementasikan desain antarmuka responsif menggunakan HTML semantik dan Tailwind CSS.',
      deadline: addDays(anchorDateStr, -3),
      priority: 'Rendah',
      status: 'Selesai',
    },
  ];
}

export const INITIAL_COURSES: Course[] = createInitialCourses();
export const INITIAL_TASKS: Task[] = createInitialTasks();

export interface ColorPreset {
  id: string;
  name: string;
  rawHex: string;
  softBg: string;
  softText: string;
}

export const COLOR_PRESETS: Record<string, ColorPreset> = {
  indigo: {
    id: 'indigo',
    name: 'Indigo',
    rawHex: '#2f48a8',
    softBg: '#edf1fb',
    softText: '#233887',
  },
  blue: {
    id: 'blue',
    name: 'Biru',
    rawHex: '#2659b8',
    softBg: '#eff5ff',
    softText: '#1d4796',
  },
  teal: {
    id: 'teal',
    name: 'Teal',
    rawHex: '#0f766e',
    softBg: '#f0fdfa',
    softText: '#115e59',
  },
  emerald: {
    id: 'emerald',
    name: 'Hijau',
    rawHex: '#1f6f4a',
    softBg: '#e7f6ee',
    softText: '#12482f',
  },
  amber: {
    id: 'amber',
    name: 'Amber',
    rawHex: '#b45309',
    softBg: '#fef7e6',
    softText: '#7c350a',
  },
  rose: {
    id: 'rose',
    name: 'Merah',
    rawHex: '#b42318',
    softBg: '#fdeeee',
    softText: '#8a1c14',
  },
  purple: {
    id: 'purple',
    name: 'Plum',
    rawHex: '#6d4c7d',
    softBg: '#f5f0f7',
    softText: '#4f345c',
  },
};
