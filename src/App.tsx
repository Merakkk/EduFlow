import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  ChevronRight,
  ClipboardList,
  Layers,
  LayoutGrid,
  LogOut,
  Settings,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  isLocalGuestUser,
  type ActiveTab,
  type AppUser,
  type Course,
  type LocalGuestUser,
  type Task,
  type WorkspaceBackup,
} from './types';
import {
  INITIAL_SEMESTER_GPAS,
  INITIAL_SEMESTER_SKS,
  createInitialCourses,
  createInitialTasks,
} from './data/initialData';
import { calculateAcademicOverview } from './utils/academic';
import { getTodayDateString } from './utils/dateHelpers';
import { auth, db, handleFirestoreError, isFirebaseConfigured, OperationType } from './firebase';
import BrandMark from './components/BrandMark';
import Header from './components/Header';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import MataKuliah from './components/MataKuliah';
import Tugas from './components/Tugas';
import Kalender from './components/Kalender';
import Semester from './components/Semester';
import SusunJadwal from './components/SusunJadwal';
import SettingsModal from './components/SettingsModal';

const STORAGE_KEYS = {
  courses: 'rancang_belajar_courses',
  tasks: 'rancang_belajar_tasks',
  semesterGPAs: 'rancang_belajar_semester_gpas',
  semesterSks: 'rancang_belajar_semester_sks',
  currentSemester: 'rancang_belajar_current_semester',
  simulationDate: 'rancang_belajar_simulation_date',
  darkMode: 'rancang_belajar_dark_mode',
  localGuest: 'eduflow_local_guest',
} as const;

function readStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const urlParams = useMemo(() => {
    if (typeof window === 'undefined') return new URLSearchParams();
    return new URLSearchParams(window.location.search);
  }, []);

  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    const tabParam = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('tab') : null;
    if (
      tabParam === 'dashboard' ||
      tabParam === 'courses' ||
      tabParam === 'tasks' ||
      tabParam === 'calendar' ||
      tabParam === 'semester' ||
      tabParam === 'planner'
    ) {
      return tabParam;
    }
    return 'dashboard';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const [simulationDate, setSimulationDate] = useState<string>(() => getTodayDateString());
  const [currentSemester, setCurrentSemester] = useState<number>(() => {
    const saved = Number(localStorage.getItem(STORAGE_KEYS.currentSemester));
    return Number.isInteger(saved) && saved >= 1 && saved <= 14 ? saved : 5;
  });
  const [semesterGPAs, setSemesterGPAs] = useState<Record<number, number>>(() =>
    readStorageJson(STORAGE_KEYS.semesterGPAs, INITIAL_SEMESTER_GPAS),
  );
  const [semesterSks, setSemesterSks] = useState<Record<number, number>>(() =>
    readStorageJson(STORAGE_KEYS.semesterSks, INITIAL_SEMESTER_SKS),
  );
  const [courses, setCourses] = useState<Course[]>(() =>
    readStorageJson(STORAGE_KEYS.courses, createInitialCourses()),
  );
  const [tasks, setTasks] = useState<Task[]>(() =>
    readStorageJson(STORAGE_KEYS.tasks, createInitialTasks()),
  );

  // Cross-tab quick action triggers
  const [importQuickTask, setImportQuickTask] = useState(false);
  const [importQuickCourse, setImportQuickCourse] = useState(false);
  const [importScreenshotTrigger, setImportScreenshotTrigger] = useState(false);

  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isCloudSynced, setIsCloudSynced] = useState(false);

  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const themeParam = new URLSearchParams(window.location.search).get('theme');
      if (themeParam === 'dark') return true;
      if (themeParam === 'light') return false;
    }
    try {
      return localStorage.getItem(STORAGE_KEYS.darkMode) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(STORAGE_KEYS.darkMode, String(darkMode));
    } catch {
      // ignore storage quota errors
    }
  }, [darkMode]);

  // Auth listener
  useEffect(() => {
    const loadSavedGuest = () => {
      const savedGuest = readStorageJson<LocalGuestUser | null>(STORAGE_KEYS.localGuest, null);
      if (savedGuest) {
        setCurrentUser(savedGuest);
      } else if (urlParams.get('demo') === '1') {
        setCurrentUser({
          uid: 'guest_local_uid',
          displayName: 'Mahasiswa',
          email: 'Mode lokal',
          isAnonymous: true,
          isLocalGuest: true,
        });
      } else {
        setCurrentUser(null);
      }
      setAuthLoading(false);
    };

    if (!auth || !isFirebaseConfigured) {
      loadSavedGuest();
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (usr) => {
      if (usr) {
        setCurrentUser(usr);
        setAuthLoading(false);
      } else {
        loadSavedGuest();
      }
    });
    return () => unsubscribe();
  }, [urlParams]);

  const isLocalGuest = isLocalGuestUser(currentUser);
  const workspaceId = currentUser?.uid ?? 'default';

  // Data sync (Local or Firestore)
  useEffect(() => {
    if (authLoading) return;

    if (!currentUser) {
      setLoading(false);
      setIsCloudSynced(false);
      return;
    }

    if (isLocalGuest || !db) {
      const today = getTodayDateString();
      const storedCourses = readStorageJson<Course[] | null>(STORAGE_KEYS.courses, null);
      const storedTasks = readStorageJson<Task[] | null>(STORAGE_KEYS.tasks, null);

      if (storedCourses && Array.isArray(storedCourses)) {
        setCourses(storedCourses);
      } else {
        const seededCourses = createInitialCourses(today);
        setCourses(seededCourses);
        try {
          localStorage.setItem(STORAGE_KEYS.courses, JSON.stringify(seededCourses));
        } catch {
          // ignore
        }
      }

      if (storedTasks && Array.isArray(storedTasks)) {
        setTasks(storedTasks);
      } else {
        const seededTasks = createInitialTasks(today);
        setTasks(seededTasks);
        try {
          localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(seededTasks));
        } catch {
          // ignore
        }
      }

      setSemesterGPAs(readStorageJson(STORAGE_KEYS.semesterGPAs, INITIAL_SEMESTER_GPAS));
      setSemesterSks(readStorageJson(STORAGE_KEYS.semesterSks, INITIAL_SEMESTER_SKS));

      const savedSem = Number(localStorage.getItem(STORAGE_KEYS.currentSemester));
      if (Number.isInteger(savedSem) && savedSem >= 1) setCurrentSemester(savedSem);

      const savedDate = localStorage.getItem(STORAGE_KEYS.simulationDate);
      setSimulationDate(savedDate || today);

      setLoading(false);
      setIsCloudSynced(false);
      setSyncError(null);
      return;
    }

    setLoading(true);
    let unsubWorkspace: (() => void) | null = null;
    let unsubCourses: (() => void) | null = null;
    let unsubTasks: (() => void) | null = null;

    const setupFirestoreSync = async () => {
      try {
        const uid = currentUser.uid;
        const workspaceRef = doc(db, 'workspaces', uid);
        const wsSnap = await getDoc(workspaceRef);

        if (!wsSnap.exists()) {
          const today = getTodayDateString();
          const initialCourses = createInitialCourses(today);
          const initialTasks = createInitialTasks(today);

          await setDoc(workspaceRef, {
            currentSemester: 5,
            semesterGPAs: INITIAL_SEMESTER_GPAS,
            semesterSks: INITIAL_SEMESTER_SKS,
            simulationDate: today,
            seeded: true,
            updatedAt: new Date().toISOString(),
          });

          for (const course of initialCourses) {
            await setDoc(doc(db, 'workspaces', uid, 'courses', course.id), {
              code: course.code,
              name: course.name,
              lecturer: course.lecturer,
              room: course.room,
              day: course.day,
              days: course.days ?? [course.day],
              timeStart: course.timeStart,
              timeEnd: course.timeEnd,
              color: course.color,
              sks: course.sks ?? 3,
              semester: course.semester ?? 5,
              grade: course.grade ?? '-',
              schedules: course.schedules ?? [],
              updatedAt: new Date().toISOString(),
            });
          }

          for (const task of initialTasks) {
            await setDoc(doc(db, 'workspaces', uid, 'tasks', task.id), {
              courseId: task.courseId,
              title: task.title,
              description: task.description,
              deadline: task.deadline,
              priority: task.priority,
              status: task.status,
              updatedAt: new Date().toISOString(),
            });
          }
        }

        unsubWorkspace = onSnapshot(
          workspaceRef,
          (snap) => {
            if (snap.exists()) {
              const data = snap.data();
              if (typeof data.currentSemester === 'number') setCurrentSemester(data.currentSemester);
              if (data.semesterGPAs) setSemesterGPAs(data.semesterGPAs);
              if (data.semesterSks) setSemesterSks(data.semesterSks);
              if (typeof data.simulationDate === 'string') setSimulationDate(data.simulationDate);
            }
            setLoading(false);
            setIsCloudSynced(true);
            setSyncError(null);
          },
          (err) => {
            setSyncError(err.message);
            setIsCloudSynced(false);
            setLoading(false);
          },
        );

        unsubCourses = onSnapshot(
          collection(db, 'workspaces', uid, 'courses'),
          (snap) => {
            const list: Course[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                code: data.code,
                name: data.name,
                lecturer: data.lecturer || '',
                room: data.room || '',
                day: data.day || 'Senin',
                days: data.days || [data.day || 'Senin'],
                timeStart: data.timeStart || '08:00',
                timeEnd: data.timeEnd || '09:40',
                color: data.color || 'indigo',
                sks: data.sks ?? 3,
                semester: data.semester ?? 5,
                grade: data.grade ?? '-',
                schedules: data.schedules ?? [],
              };
            });
            setCourses(list);
            try {
              localStorage.setItem(STORAGE_KEYS.courses, JSON.stringify(list));
            } catch {
              // ignore
            }
          },
          (err) => {
            setSyncError(err.message);
            setIsCloudSynced(false);
          },
        );

        unsubTasks = onSnapshot(
          collection(db, 'workspaces', uid, 'tasks'),
          (snap) => {
            const list: Task[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                courseId: data.courseId,
                title: data.title,
                description: data.description || '',
                deadline: data.deadline,
                priority: data.priority,
                status: data.status,
              };
            });
            setTasks(list);
            try {
              localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(list));
            } catch {
              // ignore
            }
          },
          (err) => {
            setSyncError(err.message);
            setIsCloudSynced(false);
          },
        );
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Gagal terhubung ke cloud.');
        setIsCloudSynced(false);
        setLoading(false);
      }
    };

    setupFirestoreSync();

    return () => {
      unsubWorkspace?.();
      unsubCourses?.();
      unsubTasks?.();
    };
  }, [currentUser, authLoading, isLocalGuest]);

  // Persist local metadata
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.semesterGPAs, JSON.stringify(semesterGPAs));
      localStorage.setItem(STORAGE_KEYS.semesterSks, JSON.stringify(semesterSks));
      localStorage.setItem(STORAGE_KEYS.currentSemester, String(currentSemester));
    } catch {
      // ignore
    }
  }, [semesterGPAs, semesterSks, currentSemester]);

  // Single Source of Truth for IPK & SKS across all screens
  const academicOverview = useMemo(
    () => calculateAcademicOverview(courses, semesterGPAs, semesterSks, currentSemester),
    [courses, semesterGPAs, semesterSks, currentSemester],
  );

  const activeTasksCount = tasks.filter((t) => t.status !== 'Selesai').length;

  // Mutation handlers
  const handleSetSimulationDate = async (newVal: string) => {
    setSimulationDate(newVal);
    try {
      localStorage.setItem(STORAGE_KEYS.simulationDate, newVal);
    } catch {
      // ignore
    }
    if (isLocalGuest || !db) return;
    try {
      await updateDoc(doc(db, 'workspaces', workspaceId), {
        simulationDate: newVal,
        updatedAt: new Date().toISOString(),
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `workspaces/${workspaceId}`);
    }
  };

  const handleSetCurrentSemester = async (sem: number) => {
    setCurrentSemester(sem);
    if (isLocalGuest || !db) return;
    try {
      await updateDoc(doc(db, 'workspaces', workspaceId), {
        currentSemester: sem,
        updatedAt: new Date().toISOString(),
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `workspaces/${workspaceId}`);
    }
  };

  const handleSetSemesterGPAs = async (
    next: Record<number, number> | ((prev: Record<number, number>) => Record<number, number>),
  ) => {
    const resolved = typeof next === 'function' ? next(semesterGPAs) : next;
    setSemesterGPAs(resolved);
    if (isLocalGuest || !db) return;
    try {
      await updateDoc(doc(db, 'workspaces', workspaceId), {
        semesterGPAs: resolved,
        updatedAt: new Date().toISOString(),
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `workspaces/${workspaceId}`);
    }
  };

  const handleSetSemesterSks = async (
    next: Record<number, number> | ((prev: Record<number, number>) => Record<number, number>),
  ) => {
    const resolved = typeof next === 'function' ? next(semesterSks) : next;
    setSemesterSks(resolved);
    if (isLocalGuest || !db) return;
    try {
      await updateDoc(doc(db, 'workspaces', workspaceId), {
        semesterSks: resolved,
        updatedAt: new Date().toISOString(),
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `workspaces/${workspaceId}`);
    }
  };

  const handleAddTask = async (newTask: Omit<Task, 'id'>) => {
    const id = `task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const taskWithId: Task = { ...newTask, id };
    if (isLocalGuest || !db) {
      setTasks((prev) => {
        const next = [...prev, taskWithId];
        try {
          localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      return;
    }
    try {
      await setDoc(doc(db, 'workspaces', workspaceId, 'tasks', id), {
        ...newTask,
        updatedAt: new Date().toISOString(),
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, `workspaces/${workspaceId}/tasks`);
    }
  };

  const handleEditTask = async (id: string, updated: Partial<Task>) => {
    if (isLocalGuest || !db) {
      setTasks((prev) => {
        const next = prev.map((t) => (t.id === id ? { ...t, ...updated } : t));
        try {
          localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      return;
    }
    try {
      await updateDoc(doc(db, 'workspaces', workspaceId, 'tasks', id), {
        ...updated,
        updatedAt: new Date().toISOString(),
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `workspaces/${workspaceId}/tasks/${id}`);
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (isLocalGuest || !db) {
      setTasks((prev) => {
        const next = prev.filter((t) => t.id !== id);
        try {
          localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      return;
    }
    try {
      await deleteDoc(doc(db, 'workspaces', workspaceId, 'tasks', id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `workspaces/${workspaceId}/tasks/${id}`);
    }
  };

  const handleQuickToggleTaskStatus = (id: string) => {
    const target = tasks.find((t) => t.id === id);
    if (!target) return;
    handleEditTask(id, {
      status: target.status === 'Selesai' ? 'Belum Mulai' : 'Selesai',
    });
  };

  const handleAddCourse = async (newCourse: Omit<Course, 'id'>) => {
    const existing = courses.find(
      (c) =>
        c.code.trim().toUpperCase() === newCourse.code.trim().toUpperCase() &&
        (c.semester ?? currentSemester) === (newCourse.semester ?? currentSemester),
    );
    if (isLocalGuest || !db) {
      setCourses((prev) => {
        const match = prev.find(
          (c) =>
            c.code.trim().toUpperCase() === newCourse.code.trim().toUpperCase() &&
            (c.semester ?? currentSemester) === (newCourse.semester ?? currentSemester),
        );
        const next = match
          ? prev.map((c) => (c.id === match.id ? { ...c, ...newCourse } : c))
          : [
              ...prev,
              {
                ...newCourse,
                id: `course_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
              },
            ];
        try {
          localStorage.setItem(STORAGE_KEYS.courses, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      return;
    }
    try {
      if (existing) {
        await updateDoc(doc(db, 'workspaces', workspaceId, 'courses', existing.id), {
          ...newCourse,
          updatedAt: new Date().toISOString(),
        });
        return;
      }
      const id = `course_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      await setDoc(doc(db, 'workspaces', workspaceId, 'courses', id), {
        ...newCourse,
        updatedAt: new Date().toISOString(),
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, `workspaces/${workspaceId}/courses`);
    }
  };

  const handleEditCourse = async (id: string, updated: Partial<Course>) => {
    if (isLocalGuest || !db) {
      setCourses((prev) => {
        const next = prev.map((c) => (c.id === id ? { ...c, ...updated } : c));
        try {
          localStorage.setItem(STORAGE_KEYS.courses, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      return;
    }
    try {
      await updateDoc(doc(db, 'workspaces', workspaceId, 'courses', id), {
        ...updated,
        updatedAt: new Date().toISOString(),
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `workspaces/${workspaceId}/courses/${id}`);
    }
  };

  const handleDeleteCourse = async (id: string) => {
    if (isLocalGuest || !db) {
      setCourses((prev) => {
        const next = prev.filter((c) => c.id !== id);
        try {
          localStorage.setItem(STORAGE_KEYS.courses, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      setTasks((prev) => {
        const next = prev.filter((t) => t.courseId !== id);
        try {
          localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      return;
    }
    try {
      await deleteDoc(doc(db, 'workspaces', workspaceId, 'courses', id));
      const linkedTasks = tasks.filter((t) => t.courseId === id);
      for (const t of linkedTasks) {
        await deleteDoc(doc(db, 'workspaces', workspaceId, 'tasks', t.id));
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `workspaces/${workspaceId}/courses/${id}`);
    }
  };

  const handleApplyPlannerCourses = async (
    incoming: Omit<Course, 'id'>[],
    mode: 'append' | 'replace',
  ) => {
    if (mode === 'replace') {
      const toRemove = courses.filter((c) => (c.semester ?? currentSemester) === currentSemester);
      for (const c of toRemove) {
        await handleDeleteCourse(c.id);
      }
    }
    for (const course of incoming) {
      await handleAddCourse(course);
    }
  };

  // Export & Import JSON backup
  const handleExportBackup = () => {
    const payload: WorkspaceBackup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      currentSemester,
      semesterGPAs,
      semesterSks,
      courses,
      tasks,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eduflow-cadangan-${getTodayDateString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (backup: WorkspaceBackup) => {
    setCourses(backup.courses);
    setTasks(backup.tasks);
    setCurrentSemester(backup.currentSemester);
    if (backup.semesterGPAs) setSemesterGPAs(backup.semesterGPAs);
    if (backup.semesterSks) setSemesterSks(backup.semesterSks);
    try {
      localStorage.setItem(STORAGE_KEYS.courses, JSON.stringify(backup.courses));
      localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(backup.tasks));
    } catch {
      // ignore
    }
  };

  const handleConfirmReset = async () => {
    const today = getTodayDateString();
    const freshCourses = createInitialCourses(today);
    const freshTasks = createInitialTasks(today);

    setCourses(freshCourses);
    setTasks(freshTasks);
    setCurrentSemester(5);
    setSemesterGPAs(INITIAL_SEMESTER_GPAS);
    setSemesterSks(INITIAL_SEMESTER_SKS);
    setSimulationDate(today);

    try {
      localStorage.setItem(STORAGE_KEYS.courses, JSON.stringify(freshCourses));
      localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(freshTasks));
      localStorage.setItem(STORAGE_KEYS.simulationDate, today);
    } catch {
      // ignore
    }

    if (!isLocalGuest && db) {
      try {
        for (const c of courses) {
          await deleteDoc(doc(db, 'workspaces', workspaceId, 'courses', c.id));
        }
        for (const t of tasks) {
          await deleteDoc(doc(db, 'workspaces', workspaceId, 'tasks', t.id));
        }
        await setDoc(doc(db, 'workspaces', workspaceId), {
          currentSemester: 5,
          semesterGPAs: INITIAL_SEMESTER_GPAS,
          semesterSks: INITIAL_SEMESTER_SKS,
          simulationDate: today,
          seeded: true,
          updatedAt: new Date().toISOString(),
        });
        for (const c of freshCourses) {
          await setDoc(doc(db, 'workspaces', workspaceId, 'courses', c.id), {
            ...c,
            updatedAt: new Date().toISOString(),
          });
        }
        for (const t of freshTasks) {
          await setDoc(doc(db, 'workspaces', workspaceId, 'tasks', t.id), {
            ...t,
            updatedAt: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.error('Reset sync error:', err);
      }
    }
    setShowResetConfirm(false);
  };

  const handleSignOut = async () => {
    if (auth) {
      try {
        await signOut(auth);
      } catch {
        // ignore
      }
    }
    try {
      localStorage.removeItem(STORAGE_KEYS.localGuest);
    } catch {
      // ignore
    }
    setCurrentUser(null);
    setMobileMenuOpen(false);
  };

  const handleLocalGuestLogin = () => {
    const guest: LocalGuestUser = {
      uid: 'guest_local_uid',
      displayName: 'Mahasiswa',
      email: 'Mode lokal',
      isAnonymous: true,
      isLocalGuest: true,
    };
    try {
      localStorage.setItem(STORAGE_KEYS.localGuest, JSON.stringify(guest));
    } catch {
      // ignore
    }
    setCurrentUser(guest);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[var(--ef-ground)] flex items-center justify-center">
        <p className="text-sm text-[var(--ef-muted)]">Memuat EduFlow...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <Login
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onLocalGuestLogin={handleLocalGuestLogin}
      />
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--ef-ground)] flex items-center justify-center">
        <p className="text-sm text-[var(--ef-muted)]">Menyiapkan data ruang belajar...</p>
      </div>
    );
  }

  const displayName =
    currentUser.displayName || (currentUser.isAnonymous ? 'Mahasiswa' : 'Pengguna');
  const displayInitial = displayName.trim().charAt(0).toUpperCase() || 'M';

  const navItems: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Ringkasan', icon: LayoutGrid },
    { id: 'courses', label: 'Mata Kuliah', icon: BookOpen },
    {
      id: 'tasks',
      label: 'Tugas',
      icon: ClipboardList,
      badge: activeTasksCount > 0 ? activeTasksCount : undefined,
    },
    { id: 'calendar', label: 'Kalender', icon: Calendar },
    { id: 'semester', label: 'Semester dan Nilai', icon: Layers },
  ];

  const renderSidebarContent = (onNavSelect?: () => void) => (
    <div className="flex flex-col h-full justify-between px-3.5 py-5">
      <div className="space-y-5">
        {/* Brand */}
        <div className="px-2 space-y-1">
          <div className="flex items-center gap-2.5">
            <BrandMark size={26} />
            <span className="text-base font-semibold tracking-tight text-[var(--ef-text)]">
              EduFlow
            </span>
          </div>
          <p className="text-xs text-[var(--ef-muted)]">Perencana akademik</p>
        </div>

        {/* Semester switcher */}
        <button
          type="button"
          onClick={() => {
            setActiveTab('semester');
            onNavSelect?.();
          }}
          className="w-full rounded-lg border border-[var(--ef-border)] bg-[var(--ef-surface)] hover:bg-[var(--ef-hover)] px-3 py-2.5 flex items-center justify-between text-left transition-colors cursor-pointer"
        >
          <div>
            <p className="text-xs font-semibold text-[var(--ef-text)] num">
              Semester {currentSemester}
            </p>
            <p className="text-xs text-[var(--ef-muted)] num">
              {academicOverview.currentSemesterSks} SKS berjalan
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-[var(--ef-muted)] shrink-0" />
        </button>

        {/* Primary nav */}
        <nav aria-label="Navigasi utama" className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  onNavSelect?.();
                }}
                aria-current={active ? 'page' : undefined}
                className={`w-full h-9 px-2.5 rounded-lg text-sm flex items-center justify-between transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--ef-active)] text-[var(--ef-text)] font-medium'
                    : 'text-[var(--ef-muted)] hover:bg-[var(--ef-hover)] hover:text-[var(--ef-text)] font-normal'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-[var(--ef-surface)] border border-[var(--ef-border)] text-[var(--ef-text)] num">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Utility: Schedule Planner & Import schedule */}
        <div className="pt-3 border-t border-[var(--ef-border)] space-y-0.5">
          <p className="px-2.5 pb-1 text-xs text-[var(--ef-faint)]">Alat belajar</p>
          <button
            type="button"
            onClick={() => {
              setActiveTab('planner');
              onNavSelect?.();
            }}
            aria-current={activeTab === 'planner' ? 'page' : undefined}
            className={`w-full h-9 px-2.5 rounded-lg text-sm flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeTab === 'planner'
                ? 'bg-[var(--ef-active)] text-[var(--ef-text)] font-medium'
                : 'text-[var(--ef-muted)] hover:bg-[var(--ef-hover)] hover:text-[var(--ef-text)] font-normal'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4 shrink-0" />
            <span>Susun Jadwal</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('courses');
              setImportScreenshotTrigger(true);
              onNavSelect?.();
            }}
            className="w-full h-9 px-2.5 rounded-lg text-sm text-[var(--ef-muted)] hover:bg-[var(--ef-hover)] hover:text-[var(--ef-text)] flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <Upload className="h-4 w-4 shrink-0" />
            <span>Impor jadwal</span>
          </button>
        </div>
      </div>

      {/* Bottom utilities & account */}
      <div className="pt-4 border-t border-[var(--ef-border)] space-y-2">
        <button
          type="button"
          onClick={() => {
            setIsSettingsOpen(true);
            onNavSelect?.();
          }}
          className="w-full h-9 px-2.5 rounded-lg text-sm text-[var(--ef-muted)] hover:bg-[var(--ef-hover)] hover:text-[var(--ef-text)] flex items-center gap-2.5 transition-colors cursor-pointer"
        >
          <Settings className="h-4 w-4 shrink-0" />
          <span>Pengaturan</span>
        </button>

        <div className="flex items-center justify-between gap-2 px-2 py-1.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="h-8 w-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
              style={{
                backgroundColor: 'var(--ef-accent-soft)',
                color: 'var(--ef-accent-ink)',
              }}
            >
              {displayInitial}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--ef-text)] truncate">{displayName}</p>
              <p className="text-xs text-[var(--ef-muted)] truncate">
                {isLocalGuest ? 'Mode lokal' : currentUser.email || 'Akun cloud'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Keluar"
            title="Keluar"
            className="h-8 w-8 rounded-md flex items-center justify-center text-[var(--ef-muted)] hover:text-[var(--ef-negative)] hover:bg-[var(--ef-negative-bg)] shrink-0 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="min-h-screen bg-[var(--ef-ground)] text-[var(--ef-text)] flex"
      id="rancang-belajar-main-pane"
    >
      {/* Desktop Sidebar */}
      <aside
        className="hidden md:block w-[228px] shrink-0 bg-[var(--ef-sidebar)] border-r border-[var(--ef-border)] sticky top-0 h-screen"
        id="desktop-sidebar"
      >
        {renderSidebarContent()}
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
        >
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] bg-[var(--ef-sidebar)] h-full shadow-xl flex flex-col">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Tutup menu"
              className="absolute top-4 right-3 h-8 w-8 rounded-md flex items-center justify-center text-[var(--ef-muted)] hover:bg-[var(--ef-hover)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarContent(() => setMobileMenuOpen(false))}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <Header
          activeTab={activeTab}
          courses={courses}
          tasks={tasks}
          todayStr={simulationDate}
          onQuickToggleTaskStatus={handleQuickToggleTaskStatus}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          isCloudSynced={isCloudSynced}
          isLocalGuest={isLocalGuest}
          syncError={syncError}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
        />

        <main className="flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-8 lg:px-10 pt-4 pb-12">
          {activeTab === 'dashboard' && (
            <Dashboard
              courses={courses}
              tasks={tasks}
              todayStr={simulationDate}
              currentSemester={currentSemester}
              academicOverview={academicOverview}
              onNavigate={setActiveTab}
              onAddTaskClick={() => {
                setActiveTab('tasks');
                setImportQuickTask(true);
              }}
              onQuickToggleTaskStatus={handleQuickToggleTaskStatus}
            />
          )}

          {activeTab === 'courses' && (
            <MataKuliah
              courses={courses}
              tasks={tasks}
              onAddCourse={handleAddCourse}
              onEditCourse={handleEditCourse}
              onDeleteCourse={handleDeleteCourse}
              currentSemester={currentSemester}
              openAddTrigger={importQuickCourse}
              onAddTriggerConsumed={() => setImportQuickCourse(false)}
              openImportTrigger={importScreenshotTrigger}
              onImportTriggerConsumed={() => setImportScreenshotTrigger(false)}
            />
          )}

          {activeTab === 'tasks' && (
            <Tugas
              courses={courses}
              tasks={tasks}
              todayStr={simulationDate}
              onAddTask={handleAddTask}
              onEditTask={handleEditTask}
              onDeleteTask={handleDeleteTask}
              onImportQuickTask={importQuickTask}
              onToggleQuickTaskDone={() => setImportQuickTask(false)}
            />
          )}

          {activeTab === 'calendar' && (
            <Kalender
              courses={courses}
              tasks={tasks}
              todayStr={simulationDate}
              currentSemester={currentSemester}
              onAddTaskClick={() => {
                setActiveTab('tasks');
                setImportQuickTask(true);
              }}
              onNavigateToTasks={() => setActiveTab('tasks')}
              onQuickToggleTaskStatus={handleQuickToggleTaskStatus}
            />
          )}

          {activeTab === 'semester' && (
            <Semester
              courses={courses}
              onAddCourse={handleAddCourse}
              onEditCourse={handleEditCourse}
              onDeleteCourse={handleDeleteCourse}
              currentSemester={currentSemester}
              setCurrentSemester={handleSetCurrentSemester}
              semesterGPAs={semesterGPAs}
              setSemesterGPAs={handleSetSemesterGPAs}
              semesterSks={semesterSks}
              setSemesterSks={handleSetSemesterSks}
              academicOverview={academicOverview}
            />
          )}

          {activeTab === 'planner' && (
            <SusunJadwal
              currentSemester={currentSemester}
              onApplyCourses={handleApplyPlannerCourses}
            />
          )}
        </main>
      </div>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currentSemester={currentSemester}
        onSetCurrentSemester={handleSetCurrentSemester}
        simulationDate={simulationDate}
        onSetSimulationDate={handleSetSimulationDate}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onRequestReset={() => setShowResetConfirm(true)}
      />

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowResetConfirm(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-[var(--ef-text)]">Atur ulang data contoh</h3>
            <p className="text-sm text-[var(--ef-muted)] leading-relaxed">
              Seluruh mata kuliah, tugas, dan nilai saat ini akan diganti dengan data contoh bawaan.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="h-9 px-3.5 rounded-md border border-[var(--ef-control)] text-sm font-medium text-[var(--ef-text)] hover:bg-[var(--ef-hover)] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="h-9 px-3.5 rounded-md bg-[var(--ef-negative)] text-white text-sm font-medium hover:opacity-90 cursor-pointer"
              >
                Atur ulang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
