import type { User } from 'firebase/auth';

export type Priority = 'Tinggi' | 'Sedang' | 'Rendah';
export type TaskStatus = 'Belum Mulai' | 'Proses' | 'Selesai';
export type DayOfWeek =
  | 'Senin'
  | 'Selasa'
  | 'Rabu'
  | 'Kamis'
  | 'Jumat'
  | 'Sabtu'
  | 'Minggu';

export interface CourseSchedule {
  id: string;
  day: string;
  timeStart: string; // HH:MM
  timeEnd: string;   // HH:MM
  room: string;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  lecturer: string;
  room: string;
  day: string;
  days?: string[];
  timeStart: string;
  timeEnd: string;
  color: string;
  sks?: number;
  semester?: number;
  grade?: string;
  schedules?: CourseSchedule[];
}

export interface Task {
  id: string;
  courseId: string;
  title: string;
  description: string;
  deadline: string; // YYYY-MM-DD
  priority: Priority;
  status: TaskStatus;
}

export type ActiveTab = 'dashboard' | 'courses' | 'tasks' | 'calendar' | 'semester' | 'planner';

export interface LocalGuestUser {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string | null;
  isAnonymous: true;
  isLocalGuest: true;
}

export type AppUser = User | LocalGuestUser;

export function isLocalGuestUser(user: AppUser | null | undefined): user is LocalGuestUser {
  return Boolean(user && 'isLocalGuest' in user && user.isLocalGuest === true);
}

export interface WorkspaceBackup {
  version: number;
  exportedAt: string;
  currentSemester: number;
  semesterGPAs: Record<number, number>;
  semesterSks?: Record<number, number>;
  courses: Course[];
  tasks: Task[];
}
