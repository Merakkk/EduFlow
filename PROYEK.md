# EduFlow

> Terakhir diverifikasi: 2 Desember 2026 — `npm run lint` (`tsc --noEmit`, 0 error), `npm test` (18/18 lulus: 7 akademik/tanggal + 11 penyusun jadwal & parser), `npm run build` (berhasil tanpa peringatan ukuran chunk, `tesseract.js` dimuat lazy), `tasteskill lint.mjs --app` (0 FAIL), dan `tasteskill inspect.mjs --app` pada 9 tampilan produksi (`login`, `dashboard`, `courses`, `tasks`, `calendar`, `semester`, `dashboard-dark`, `planner`, `planner-dark`) di 1440px, 768px, dan 390px (semua 0 FAIL) beserta tinjauan visual screenshot.

## Ringkas
Aplikasi pengelola perkuliahan lengkap untuk mahasiswa: **Ringkasan** (pemilih pekan, agenda harian, deadline terdekat, ringkasan semester), **Mata Kuliah** (multi-jadwal, filter semester, pencarian, impor screenshot via Gemini), **Tugas** (master-detail, tab status, filter, pengingat H-1/H-3/H-7), **Kalender** (gabungan kelas rutin & deadline bulanan), **Semester dan Nilai** (IPS otomatis, IPK berbobot SKS, grafik riwayat IPS, estimator target kelulusan), serta **Susun Jadwal** (penyusun jadwal KRS anti-bentrok hasil penggabungan dari `Jadwal Kuliah`: manual, tempel teks, OCR foto lokal Tesseract.js, 4 preferensi, grid mingguan, dan tombol terapkan ke semester aktif). Mendukung Mode lokal (termasuk ekspor/impor cadangan JSON dan tautan pratinjau `?demo=1`), sinkronisasi cloud Firebase, serta mode terang/gelap.

## Stack dan lokasi
- Stack: React 19, TypeScript, Vite 6, Tailwind CSS 4, Firebase Auth/Firestore (opsional via env), Express (server lokal), Lucide. Endpoint `api/parse-schedule.ts` untuk Vercel berbagi parser dengan `lib/parseSchedule.ts`.
- Repo: https://github.com/Merakkk/EduFlow.
- Online: siap deploy ke Vercel (`vercel.json` tersedia); belum dideploy ulang oleh pemilik setelah rombak v0.1.0.

## Menjalankan, build, tes
| Perintah | Fungsi | Status verifikasi |
|---|---|---|
| `npm install` | Pasang dependensi | Berhasil |
| `npm run dev` | Server lokal (`tsx server.ts`) di port 3000 | Tersedia |
| `npm run lint` | Typecheck (`tsc --noEmit`) | Lulus (0 error) |
| `npm test` | Unit test IPS/IPK & penanggalan (`tsx --test`) | Lulus (7/7) |
| `npm run build` | Build produksi Vite + bundle `dist/server.cjs` | Berhasil |

Konfigurasi Firebase (`VITE_FIREBASE_*`) dan Gemini (`GEMINI_API_KEY`) bersifat opsional lewat environment; tanpa keduanya aplikasi berjalan penuh dalam Mode lokal.

## Versi dan rilis
- Versi di manifest: `0.1.0` (`package.json`)
- Rilis terakhir: belum ada tag rilis. Commit terakhir sebelumnya `631450f` (15 Juni 2026).
- Changelog: `CHANGELOG.md` (bagian Belum dirilis).

## Status
- Rombak penuh v0.1.0 selesai secara lokal: seluruh 5 layar desain v2 + halaman masuk/promosi + mode gelap + cadangan JSON sudah diimplementasikan dan diverifikasi di browser nyata.
- Kelima temuan teknis sebelumnya (IPK berbobot SKS, penghapusan kredensial hardcoded di `src/firebase.ts`, penyatuan parser screenshot di `lib/parseSchedule.ts`, pengetatan `firestore.rules`, dan typecheck `AppUser`) sudah diperbaiki.
- Perubahan belum di-commit, belum di-push, dan belum dideploy (menunggu tindakan pemilik lewat GitHub Desktop / Vercel).

## Keputusan pemilik
- Arah visual: planner akademik bersih bernuansa batu/kertas hangat dengan aksen indigo akademik, sidebar ringkas (*open-plane*), fokus jadwal hari ini dan deadline.
- Bahasa antarmuka: formal, sederhana, singkat, langsung menjelaskan fungsi, tanpa slogan motivasional maupun emoji.

## Belum diuji (membutuhkan kredensial / lingkungan langsung)
1. Login Google dan sinkronisasi Firestore langsung pada proyek Firebase produksi (memerlukan `VITE_FIREBASE_*` di `.env` / Vercel).
2. Endpoint `/api/parse-schedule` dengan gambar KRS asli ke Gemini API (memerlukan `GEMINI_API_KEY`).
3. Uji `firestore.rules` memakai Firebase Emulator Suite.

## Langkah berikutnya
- Pemilik meninjau tampilan lokal (`npm run dev` atau `npx vite preview`), lalu commit & push lewat GitHub Desktop.
- Deploy ke Vercel (atur `VITE_FIREBASE_*` dan `GEMINI_API_KEY` di Environment Variables Vercel bila ingin mengaktifkan sinkronisasi cloud dan impor screenshot), lalu perbarui link EduFlow di `Portofolio`.

## Catatan lain
- `CHANGELOG.md`: rincian perubahan v0.1.0.
- `CATATAN-PROYEK.md`: riwayat pengenalan dan desain awal.
- `design/README.md`: sumber Figcraft v1 & v2.
- `security_spec.md`, `firestore.rules`: spesifikasi dan aturan keamanan Firestore.
