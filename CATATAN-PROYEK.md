# Catatan EduFlow

Diperbarui: 8 November 2026. Berdasarkan pembacaan kode lokal; belum merupakan audit menyeluruh atau pengujian aplikasi berjalan.

## Fungsi dan teknologi

EduFlow adalah aplikasi pengelola perkuliahan dengan modul dashboard, mata kuliah, tugas, kalender, serta semester/nilai. Mendukung beberapa jadwal per mata kuliah, impor jadwal dari screenshot dengan Gemini, IPS/IPK, estimator target kelulusan, dan mode gelap.

Stack: React 19, TypeScript, Vite 6, Tailwind CSS 4, Firebase Auth/Firestore, Express, Motion, dan Lucide. Login Google dan anonymous Firebase tersedia; kegagalan login tamu dapat beralih ke tamu lokal dengan localStorage.

## Peta sumber

- `src/App.tsx`: navigasi, autentikasi, state, listener Firestore, cache lokal, CRUD, dan reset data contoh.
- `src/components/`: Dashboard, Header, Login, MataKuliah, Tugas, Kalender, Semester.
- `src/types.ts`: Course, CourseSchedule, Task, status, dan prioritas.
- `src/data/initialData.ts`: data contoh, hari, dan warna mata kuliah.
- `src/utils/dateHelpers.ts`: format tanggal Indonesia dan indikator deadline.
- `src/firebase.ts`: konfigurasi Firebase dan penanganan error.
- `server.ts`: server Express/Vite lokal, parser screenshot, dan health check.
- `api/parse-schedule.ts`: endpoint parser screenshot untuk Vercel.
- `firestore.rules`, `security_spec.md`: aturan akses/validasi dan spesifikasi keamanan.

Data cloud berada pada `workspaces/{uid}` dengan subkoleksi `courses` dan `tasks`. Penghapusan mata kuliah juga menghapus tugas terkait melalui kode klien.

## Temuan awal yang perlu ditindaklanjuti

1. Perhitungan IPK dalam App dan Semester memakai sumber berbeda. App merata-ratakan nilai manual semester hingga semester aktif; Semester menghitung IPS dari nilai/SKS bila tersedia, lalu merata-ratakan IPS antarsemester. Keduanya berpotensi tidak konsisten; agregasi kumulatif belum berbobot SKS.
2. README menyebut konfigurasi Firebase sudah sepenuhnya memakai environment, tetapi `src/firebase.ts` masih memiliki fallback konfigurasi proyek bawaan.
3. Parser screenshot diduplikasi pada server lokal dan endpoint Vercel; perubahan perlu dijaga agar tetap konsisten.
4. Aturan Firestore belum menegakkan seluruh invariant dalam security_spec, antara lain referensi courseId, format deadline, batas field tambahan, dan beberapa validasi nilai. Ini temuan statis, belum diuji dengan emulator.
5. State pengguna bertipe Firebase User juga mengakses properti tambahan `isLocalGuest`; perlu diperiksa saat typecheck.

## Pemeriksaan dan batas kepastian

Pada pemeriksaan awal, status Git bersih dan node_modules belum tersedia. Belum menjalankan lint/typecheck, build, browser, login, koneksi Firestore, atau permintaan Gemini. Tidak ada kode aplikasi yang diubah dalam tahap pengenalan.

## Permintaan desain berikutnya

Pengguna meminta perombakan tampilan melalui Figcraft. Sumber desain harus editable dalam format `.figcraft`, disertai ekspor PNG yang diperiksa secara visual. Arah visual dan susunan layar perlu disepakati sebelum produksi keseluruhan sesuai AGENTS.md proyek C. Implementasi kode aplikasi belum diminta.

### Hasil 8 November 2026

Pengguna menyetujui planner akademik putih hangat dengan aksen indigo, sidebar ringkas, serta jadwal hari ini dan deadline sebagai fokus. Contoh dashboard desktop 1440 × 1000 sudah dibuat di `design/EduFlow-dashboard-v1.figcraft`, diekspor ke PNG, diperiksa secara visual, dan dibuka di Figcraft desktop. Rincian keputusan, data ilustrasi, dan pemeriksaan tersimpan di `design/README.md`. Tunggu tinjauan contoh ini sebelum membuat seluruh layar. Kode aplikasi belum diubah.

Pengguna kemudian menyetujui arah dashboard dan meminta section lainnya. Empat layar tambahan selesai: Mata kuliah, Tugas, Kalender bulanan, serta Semester & nilai. Sumber gabungan adalah `design/EduFlow-planner-v2.figcraft` (lima frame desktop, 751 node native); PNG setiap layar berada pada `design/screens/`. Semua layar baru telah diperiksa secara visual dan file gabungan berhasil dibuka di Figcraft desktop tanpa repairs. Lihat bagian v2 pada README desain untuk data ilustrasi dan batas cakupan. Belum ada implementasi React atau prototipe interaktif.

### Preferensi bahasa untuk pekerjaan berikutnya

Pengguna meminta kata-kata sederhana, formal, singkat, dan langsung menjelaskan fungsi. Hindari slogan, metafora, sapaan motivasional, kalimat bertele-tele, dan gaya yang terasa dibuat-buat. Gunakan judul seperti Ringkasan, Mata Kuliah, Tugas, Kalender, serta Semester dan Nilai. Preferensi ini berlaku untuk revisi desain dan implementasi berikutnya; pesan pengguna menyebut "nanti", sehingga file desain yang sudah diserahkan belum diubah hanya karena catatan ini.
