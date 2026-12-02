import React, { useRef, useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Upload, X } from 'lucide-react';
import type { WorkspaceBackup } from '../types';
import { getTodayDateString } from '../utils/dateHelpers';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSemester: number;
  onSetCurrentSemester: (sem: number) => void;
  simulationDate: string;
  onSetSimulationDate: (date: string) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onExportBackup: () => void;
  onImportBackup: (backup: WorkspaceBackup) => void;
  onRequestReset: () => void;
}

export default function SettingsModal({
  isOpen,
  onClose,
  currentSemester,
  onSetCurrentSemester,
  simulationDate,
  onSetSimulationDate,
  darkMode,
  onToggleDarkMode,
  onExportBackup,
  onImportBackup,
  onRequestReset,
}: SettingsModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMessage, setImportMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );

  if (!isOpen) return null;

  const today = getTodayDateString();

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as WorkspaceBackup;
        if (
          !parsed ||
          !Array.isArray(parsed.courses) ||
          !Array.isArray(parsed.tasks) ||
          typeof parsed.currentSemester !== 'number'
        ) {
          throw new Error('Struktur berkas cadangan tidak valid.');
        }
        onImportBackup(parsed);
        setImportMessage({
          type: 'ok',
          text: `Berhasil memulihkan ${parsed.courses.length} mata kuliah dan ${parsed.tasks.length} tugas.`,
        });
      } catch (err) {
        setImportMessage({
          type: 'err',
          text: err instanceof Error ? err.message : 'Gagal membaca berkas JSON.',
        });
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border bg-[var(--ef-surface)] border-[var(--ef-border)] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--ef-rule)]">
          <div>
            <h2
              id="settings-modal-title"
              className="text-base font-semibold text-[var(--ef-text)]"
            >
              Pengaturan
            </h2>
            <p className="text-xs text-[var(--ef-muted)] mt-0.5">
              Atur semester aktif, tampilan, dan cadangan data lokal.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
            className="h-8 w-8 rounded-md flex items-center justify-center text-[var(--ef-muted)] hover:bg-[var(--ef-hover)] hover:text-[var(--ef-text)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Semester aktif */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <label
                htmlFor="settings-semester"
                className="text-sm font-medium text-[var(--ef-text)] block"
              >
                Semester aktif
              </label>
              <p className="text-xs text-[var(--ef-muted)] mt-0.5">
                Menentukan jadwal kelas yang tampil di Ringkasan dan Kalender.
              </p>
            </div>
            <select
              id="settings-semester"
              value={currentSemester}
              onChange={(e) => onSetCurrentSemester(Number(e.target.value))}
              className="h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-3 text-sm text-[var(--ef-text)] num shrink-0 cursor-pointer"
            >
              {Array.from({ length: 14 }, (_, i) => i + 1).map((sem) => (
                <option key={sem} value={sem}>
                  Semester {sem}
                </option>
              ))}
            </select>
          </div>

          <hr className="border-[var(--ef-rule)]" />

          {/* Tanggal referensi */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <label
                htmlFor="settings-date"
                className="text-sm font-medium text-[var(--ef-text)] block"
              >
                Tanggal referensi
              </label>
              <p className="text-xs text-[var(--ef-muted)] mt-0.5">
                Dipakai untuk menghitung agenda harian dan sisa waktu deadline.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input
                id="settings-date"
                type="date"
                value={simulationDate}
                onChange={(e) => e.target.value && onSetSimulationDate(e.target.value)}
                className="h-9 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] px-2.5 text-sm text-[var(--ef-text)] num"
              />
              {simulationDate !== today && (
                <button
                  type="button"
                  onClick={() => onSetSimulationDate(today)}
                  className="h-9 px-2.5 rounded-md border border-[var(--ef-control)] text-xs font-medium text-[var(--ef-text)] hover:bg-[var(--ef-hover)] cursor-pointer"
                >
                  Hari ini
                </button>
              )}
            </div>
          </div>

          <hr className="border-[var(--ef-rule)]" />

          {/* Tema */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[var(--ef-text)]">Tampilan tema</p>
              <p className="text-xs text-[var(--ef-muted)] mt-0.5">
                {darkMode ? 'Mode gelap aktif' : 'Mode terang aktif'}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="inline-flex items-center gap-2 h-9 px-3 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] text-sm font-medium text-[var(--ef-text)] hover:bg-[var(--ef-hover)] cursor-pointer"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              {darkMode ? 'Beralih ke terang' : 'Beralih ke gelap'}
            </button>
          </div>

          <hr className="border-[var(--ef-rule)]" />

          {/* Cadangan JSON */}
          <div className="space-y-3">
            <div>
              <p className="text-sm font-medium text-[var(--ef-text)]">Cadangan data (JSON)</p>
              <p className="text-xs text-[var(--ef-muted)] mt-0.5">
                Simpan salinan mata kuliah, tugas, dan nilai atau pulihkan di perangkat lain.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onExportBackup}
                className="inline-flex items-center gap-2 h-9 px-3 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] text-sm font-medium text-[var(--ef-text)] hover:bg-[var(--ef-hover)] cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Ekspor JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 h-9 px-3 rounded-md border border-[var(--ef-control)] bg-[var(--ef-surface)] text-sm font-medium text-[var(--ef-text)] hover:bg-[var(--ef-hover)] cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                Impor JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleImportFile}
              />
            </div>
            {importMessage && (
              <p
                className="text-xs px-3 py-2 rounded-md"
                style={{
                  backgroundColor:
                    importMessage.type === 'ok'
                      ? 'var(--ef-positive-bg)'
                      : 'var(--ef-negative-bg)',
                  color:
                    importMessage.type === 'ok'
                      ? 'var(--ef-positive-ink)'
                      : 'var(--ef-negative-ink)',
                }}
              >
                {importMessage.text}
              </p>
            )}
          </div>

          <hr className="border-[var(--ef-rule)]" />

          {/* Reset */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[var(--ef-text)]">Atur ulang data contoh</p>
              <p className="text-xs text-[var(--ef-muted)] mt-0.5">
                Kembalikan jadwal, tugas, dan nilai ke data contoh bawaan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestReset();
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-[var(--ef-negative)]/40 text-sm font-medium text-[var(--ef-negative)] hover:bg-[var(--ef-negative-bg)] cursor-pointer shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Atur ulang
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
