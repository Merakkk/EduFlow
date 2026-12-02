# Changelog EduFlow

Format mengacu pada Keep a Changelog.

## [Belum dirilis]

### Ditambahkan
- Implementasi ulang seluruh 5 layar utama sesuai arah desain v2: **Ringkasan**, **Mata Kuliah**, **Tugas**, **Kalender**, dan **Semester dan Nilai** dengan cangkang *open-plane* dan bahasa antarmuka formal-ringkas.
- Halaman masuk/promosi dua kolom dengan pratinjau antarmuka langsung, tombol **Mulai tanpa akun (Mode lokal)**, serta tautan pratinjau instan `?demo=1`.
- Mesin perhitungan akademik terpusat (`src/utils/academic.ts`) untuk IPS otomatis, IPK kumulatif **berbobot SKS** tanpa pembulatan dini, serta estimator target kelulusan berbasis sisa SKS.
- Modul **Pengaturan** (`SettingsModal`) berisi pengatur semester aktif, tanggal referensi, tema terang/gelap, ekspor/impor cadangan JSON, dan atur ulang data contoh.
- Grafik batang SVG riwayat IPS per semester pada layar **Semester dan Nilai**.
- Modul **Susun Jadwal** (`SusunJadwal.tsx`, mesin `src/planner/`) hasil penggabungan dari proyek `Jadwal Kuliah`: input pilihan kelas paralel (manual, tempel teks, atau OCR foto lokal via `tesseract.js` yang dimuat lazy), pencarian kombinasi anti-bentrok, urutan 4 preferensi (hindari pagi, hari kosong, jeda pendek, pulang cepat), grid mingguan, dan tombol **Terapkan ke Semester Aktif** (ganti atau tambahkan langsung ke daftar Mata Kuliah EduFlow).
- Unit test otomatis (`tests/academic.test.ts` & `tests/planner.test.ts`, 18 kasus uji) untuk perhitungan IPS/IPK berbobot SKS, penanggalan lokal, penyusun jadwal anti-bentrok, parser teks/OCR, dan konversi jadwal ke EduFlow.
- Metadata Open Graph, judul halaman, dan favicon SVG di `index.html`.

### Diubah
- Palet warna disempurnakan: mode terang bernuansa batu hangat (`#f7f7f5`) dengan aksen indigo-kobalt akademik (`#2f48a8`), dan mode gelap abu-abu arang netral (`#111110`) tanpa warna biru tua/slate.
- Data contoh awal (`src/data/initialData.ts`) kini menghasilkan deadline relatif terhadap tanggal hari ini sehingga pengingat H-1, H-3, dan H-7 selalu relevan saat aplikasi dibuka kapan saja.
- Parser screenshot jadwal dipusatkan di `lib/parseSchedule.ts` dan dipakai bersama oleh `server.ts` serta `api/parse-schedule.ts` (model default `gemini-2.5-flash`).
- `src/firebase.ts` membaca konfigurasi murni dari variabel lingkungan `VITE_FIREBASE_*` tanpa kunci API hardcoded, dan otomatis beralih mulus ke Mode lokal bila belum dikonfigurasi.
- `firestore.rules` diperketat sesuai `security_spec.md` (`hasOnly`, validasi hari/warna/tanggal `YYYY-MM-DD`, serta verifikasi keberadaan `courseId`).
- Kode dipecah (*code splitting*) untuk `react` dan `firebase` di `vite.config.ts`.
- `README.md` ditulis ulang tanpa kredensial hardcoded.

### Diperbaiki
- Konsistensi perhitungan IPK antara Ringkasan dan Semester dan Nilai (sebelumnya memakai dua sumber berbeda dan rata-rata tak berbobot).
- Potensi pergeseran hari akibat parsing tanggal UTC pada `src/utils/dateHelpers.ts`.
- Pembulatan floating-point pada format IPK (`3.825` → `3,83`).
- Error TypeScript (`@types/react`, `@types/react-dom`, `src/vite-env.d.ts`, tipe `AppUser` / `isLocalGuestUser`).
- Penghapusan kelas Tailwind tidak valid dan teks placeholder pribadi pada header/login.
