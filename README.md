# EduFlow

Aplikasi web pengelola perkuliahan untuk mengatur jadwal kelas, memantau deadline tugas, mengimpor jadwal dari screenshot, serta menghitung IPS/IPK berbobot SKS dan estimasi target kelulusan.

## Fitur utama

- **Ringkasan harian**: pemilih pekan (Senin–Minggu), agenda kelas hari ini, daftar deadline terdekat, dan ringkasan semester aktif.
- **Mata Kuliah**: daftar terstruktur per semester, dukungan multi-jadwal per mata kuliah, pencarian, dan impor jadwal dari screenshot (Gemini).
- **Tugas**: tampilan master-detail dengan tab status, filter mata kuliah/prioritas, pengurutan, dan pengingat deadline H-1, H-3, serta H-7.
- **Kalender**: kalender bulanan yang menggabungkan jadwal kelas rutin dan tanggal kumpul tugas dalam satu tampilan.
- **Susun Jadwal (KRS anti-bentrok)**: masukkan beberapa pilihan kelas paralel per mata kuliah (manual, tempel teks bebas/SIAM, atau OCR foto lokal di browser via Tesseract.js), temukan seluruh kombinasi tanpa bentrok, urutkan dengan 4 preferensi (hindari kelas pagi, hari kosong, jeda pendek, pulang cepat), lihat dalam grid mingguan, lalu terapkan langsung ke semester aktif.
- **Semester dan Nilai**: perhitungan IPS otomatis dari nilai huruf & SKS, IPK kumulatif berbobot SKS, grafik tren IPS, serta estimator target kelulusan berbasis SKS.
- **Mode lokal & cloud**: langsung bisa dicoba tanpa akun (disimpan di peramban + ekspor/impor cadangan JSON), atau masuk dengan Google untuk sinkronisasi real-time via Firebase Firestore.
- **Mode terang & gelap**: palet kertas hangat untuk mode terang dan abu-abu netral untuk mode gelap.

## Menjalankan secara lokal

Prasyarat: Node.js 20+.

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

### Perintah lainnya

| Perintah | Fungsi |
|---|---|
| `npm run lint` | Pemeriksaan tipe TypeScript (`tsc --noEmit`) |
| `npm test` | Menjalankan unit test perhitungan IPS/IPK dan penanggalan |
| `npm run build` | Build produksi frontend (`dist/`) dan server (`dist/server.cjs`) |
| `npm start` | Menjalankan hasil build produksi |

## Variabel lingkungan (opsional)

Salin `.env.example` menjadi `.env` bila ingin mengaktifkan impor screenshot Gemini atau sinkronisasi cloud Firebase:

- `GEMINI_API_KEY`: kunci API Gemini untuk endpoint `/api/parse-schedule`.
- `GEMINI_MODEL`: opsional, bawaan `gemini-2.5-flash`.
- `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_FIRESTORE_DATABASE_ID`: konfigurasi Firebase Web App.

Tanpa variabel lingkungan tersebut, aplikasi tetap berjalan penuh dalam **Mode lokal**.

## Keamanan Firestore

Aturan keamanan Firestore tersedia di `firestore.rules` dan selaras dengan `security_spec.md` (pembatasan kepemilikan `workspaces/{uid}`, validasi format tanggal/hari/warna, pencegahan shadow key, dan verifikasi referensi `courseId`).
