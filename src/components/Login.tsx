import React, { useState } from 'react';
import { GoogleAuthProvider, signInAnonymously, signInWithPopup } from 'firebase/auth';
import { ArrowRight, BookOpen, Calendar, CheckSquare, Layers, Moon, Sun } from 'lucide-react';
import { auth, isFirebaseConfigured } from '../firebase';
import BrandMark from './BrandMark';

interface LoginProps {
  onLoginSuccess?: () => void;
  onLocalGuestLogin: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export default function Login({
  onLoginSuccess,
  onLocalGuestLogin,
  darkMode,
  onToggleDarkMode,
}: LoginProps) {
  const [loading, setLoading] = useState<'google' | 'guest' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    if (!auth || !isFirebaseConfigured) {
      setError(
        'Sinkronisasi cloud Firebase belum dikonfigurasi pada lingkungan ini. Gunakan mode lokal di bawah untuk langsung mencoba EduFlow.',
      );
      return;
    }

    setLoading('google');
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
      onLoginSuccess?.();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        setError('Proses masuk dibatalkan.');
      } else if (code === 'auth/network-request-failed') {
        setError('Koneksi jaringan gagal. Periksa koneksi internet Anda.');
      } else if (code === 'auth/unauthorized-domain') {
        setError('Domain ini belum terdaftar di Firebase Auth. Gunakan mode lokal untuk sementara.');
      } else {
        setError(err instanceof Error ? err.message : 'Gagal masuk dengan akun Google.');
      }
    } finally {
      setLoading(null);
    }
  };

  const handleGuestLogin = async () => {
    setLoading('guest');
    setError(null);
    if (!auth || !isFirebaseConfigured) {
      onLocalGuestLogin();
      setLoading(null);
      return;
    }
    try {
      await signInAnonymously(auth);
      onLoginSuccess?.();
    } catch {
      onLocalGuestLogin();
    } finally {
      setLoading(null);
    }
  };

  return (
    <div
      className="min-h-screen bg-[var(--ef-ground)] text-[var(--ef-text)] flex flex-col"
      id="login-layout"
    >
      {/* Top bar */}
      <header className="w-full max-w-6xl mx-auto px-6 sm:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BrandMark size={28} />
          <span className="text-base font-semibold tracking-tight text-[var(--ef-text)]">
            EduFlow
          </span>
        </div>
        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
          className="h-9 px-3 rounded-md border border-[var(--ef-border)] bg-[var(--ef-surface)] text-xs font-medium text-[var(--ef-muted)] hover:text-[var(--ef-text)] hover:bg-[var(--ef-hover)] inline-flex items-center gap-2 cursor-pointer"
        >
          {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          <span>{darkMode ? 'Mode terang' : 'Mode gelap'}</span>
        </button>
      </header>

      {/* Main split */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-6 sm:px-8 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left: Product overview + live interface preview */}
        <div className="lg:col-span-7 space-y-8">
          <div className="space-y-3 max-w-xl">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--ef-text)] leading-tight">
              Perencana kuliah, jadwal, dan nilai dalam satu ruang.
            </h1>
            <p className="text-sm sm:text-base text-[var(--ef-muted)] leading-relaxed">
              Pantau kelas hari ini, kelola deadline tugas, impor jadwal dari screenshot, dan
              hitung IPK berbobot SKS tanpa catatan terpisah.
            </p>
            <div className="pt-1 flex flex-wrap gap-2.5 lg:hidden">
              <button
                type="button"
                onClick={handleGuestLogin}
                disabled={loading !== null}
                className="h-10 px-4 rounded-lg bg-[var(--ef-accent)] hover:bg-[var(--ef-accent-hover)] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Mulai tanpa akun</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#login-form-container"
                className="h-10 px-4 rounded-lg border border-[var(--ef-control)] bg-[var(--ef-surface)] text-sm font-medium text-[var(--ef-text)] inline-flex items-center"
              >
                Masuk Google
              </a>
            </div>
          </div>

          {/* Real planner preview fragment */}
          <div
            className="rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] p-5 space-y-4"
            aria-label="Pratinjau antarmuka EduFlow"
          >
            <div className="flex items-center justify-between border-b border-[var(--ef-rule)] pb-3">
              <div>
                <p className="text-sm font-semibold text-[var(--ef-text)]">Agenda hari ini</p>
                <p className="text-xs text-[var(--ef-muted)]">Semester 5 · 2 kelas · 15 SKS</p>
              </div>
              <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-[var(--ef-accent-soft)] text-[var(--ef-accent-ink)] num">
                IPK 3,83
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-lg bg-[var(--ef-tonal)] p-3.5 flex gap-3">
                <div className="text-xs num text-[var(--ef-muted)] shrink-0 pt-0.5">
                  <div className="font-semibold text-[var(--ef-text)]">08.00</div>
                  <div>09.40</div>
                </div>
                <div className="w-0.5 rounded-full bg-[var(--ef-accent)] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-[var(--ef-muted)]">IF-301 · 3 SKS</p>
                  <p className="text-sm font-semibold text-[var(--ef-text)] truncate">
                    Rekayasa Perangkat Lunak
                  </p>
                  <p className="text-xs text-[var(--ef-muted)] truncate">Ruang 402, Gedung Baru</p>
                </div>
              </div>

              <div className="rounded-lg border border-[var(--ef-border)] bg-[var(--ef-surface)] p-3.5 space-y-1.5">
                <p className="text-xs font-medium text-[var(--ef-negative)]">Besok · H-1</p>
                <p className="text-sm font-semibold text-[var(--ef-text)] truncate">
                  Analisis Kebutuhan Sistem CRM
                </p>
                <p className="text-xs text-[var(--ef-muted)] truncate">
                  Rekayasa Perangkat Lunak · Prioritas tinggi
                </p>
              </div>
            </div>
          </div>

          {/* 4 concise capabilities */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="flex items-start gap-2.5">
              <Calendar className="h-4 w-4 text-[var(--ef-muted)] mt-0.5 shrink-0" />
              <div>
                <p className="font-medium text-[var(--ef-text)]">Jadwal & kalender bulanan</p>
                <p className="text-xs text-[var(--ef-muted)] mt-0.5">
                  Kelas rutin dan tanggal kumpul tugas dalam satu tampilan.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckSquare className="h-4 w-4 text-[var(--ef-muted)] mt-0.5 shrink-0" />
              <div>
                <p className="font-medium text-[var(--ef-text)]">Pantauan tugas & prioritas</p>
                <p className="text-xs text-[var(--ef-muted)] mt-0.5">
                  Pengingat H-1, H-3, dan H-7 untuk tugas yang belum selesai.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <BookOpen className="h-4 w-4 text-[var(--ef-muted)] mt-0.5 shrink-0" />
              <div>
                <p className="font-medium text-[var(--ef-text)]">Susun jadwal KRS anti-bentrok</p>
                <p className="text-xs text-[var(--ef-muted)] mt-0.5">
                  Tempel teks atau OCR foto KRS untuk mencari kombinasi kelas terbaik.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Layers className="h-4 w-4 text-[var(--ef-muted)] mt-0.5 shrink-0" />
              <div>
                <p className="font-medium text-[var(--ef-text)]">IPS, IPK, & target kelulusan</p>
                <p className="text-xs text-[var(--ef-muted)] mt-0.5">
                  Perhitungan kumulatif berbobot SKS dan estimasi nilai sisa.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Sign-in card */}
        <div className="lg:col-span-5" id="login-form-container">
          <div className="rounded-xl border border-[var(--ef-border)] bg-[var(--ef-surface)] p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-[var(--ef-text)]">
                Masuk ke ruang belajar
              </h2>
              <p className="text-sm text-[var(--ef-muted)]">
                Pilih akun Google untuk sinkronisasi antarperangkat, atau langsung coba secara
                lokal di peramban ini.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg px-3.5 py-3 text-xs leading-relaxed"
                style={{
                  backgroundColor: 'var(--ef-negative-bg)',
                  color: 'var(--ef-negative-ink)',
                }}
              >
                {error}
              </div>
            )}

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleGuestLogin}
                disabled={loading !== null}
                id="guest-login-btn"
                className="w-full h-11 px-4 rounded-lg bg-[var(--ef-accent)] hover:bg-[var(--ef-accent-hover)] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <span>{loading === 'guest' ? 'Mempersiapkan...' : 'Mulai tanpa akun (Mode lokal)'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-1 border-t border-[var(--ef-rule)]" />
                <span className="px-3 text-xs text-[var(--ef-faint)]">atau</span>
                <div className="flex-1 border-t border-[var(--ef-rule)]" />
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading !== null}
                id="google-login-btn"
                className="w-full h-11 px-4 rounded-lg border border-[var(--ef-control)] bg-[var(--ef-surface)] hover:bg-[var(--ef-hover)] text-[var(--ef-text)] text-sm font-medium inline-flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22c-.87-2.6-1-5.74.81-6.63z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    fill="#EA4335"
                  />
                </svg>
                <span>{loading === 'google' ? 'Menghubungkan...' : 'Masuk dengan Google'}</span>
              </button>
            </div>

            <div className="pt-3 border-t border-[var(--ef-rule)] text-xs text-[var(--ef-muted)] space-y-1">
              <p>
                Mode lokal menyimpan data langsung di peramban Anda dan mendukung ekspor/impor JSON.
              </p>
              {!isFirebaseConfigured && (
                <p className="text-[var(--ef-faint)]">
                  Sinkronisasi cloud aktif bila variabel lingkungan Firebase dikonfigurasi.
                </p>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
