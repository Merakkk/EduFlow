# EduFlow — konsep dashboard v1

Dibuat 8 November 2026. Contoh dashboard desktop 1440 × 1000, sesuai arah yang disetujui: planner akademik, putih hangat, indigo, sidebar ringkas, fokus pada jadwal hari ini dan deadline. Ini rancangan statis untuk ditinjau sebelum desain seluruh modul; belum diterapkan ke React.

## Berkas

- `EduFlow-dashboard-v1.figcraft`: sumber native editable, 133 node termasuk frame utama; teks, bentuk, dan ikon berupa layer native.
- `EduFlow-dashboard-v1.png`: ekspor 1× dari Figcraft.
- `build-dashboard.cjs`: generator perintah native Figcraft.
- `dashboard.commands.json`: perintah reproduksi desain. Ini sumber generator, bukan keluaran aplikasi React.

## Keputusan desain

Pertanyaan utama layar: **Apa yang perlu saya kerjakan hari ini?**

- Agenda mengambil area terbesar; deadline ditempatkan bersebelahan.
- Pemilih pekan memberi konteks tanggal tanpa membuat kalender bulanan mendominasi.
- Tugas prioritas dan ringkasan semester tampak dalam layar yang sama.
- Sidebar tetap menyertakan semua modul yang ada dan jalan masuk impor jadwal.
- Arah Taste: `editorial-greeting`, seed `1454339578`, tanpa redraw. Ground berwarna kertas menjadi identitas planner; Georgia untuk judul editorial, Segoe UI untuk antarmuka. Indigo digunakan pada pilihan hari, penanda agenda, status, dan tindakan utama. Tidak memakai shadow atau gradient.
- Grid: 228 px sidebar + 48 px gutter + 1116 px konten + 48 px gutter. Area konten: 12 kolom × 71 px + 11 gutter × 24 px; pembagian utama 736/24/356 px.

## Data ilustrasi

Tanggal layar tetap Senin, 9 November 2026; bukan tanggal sistem yang diperbarui otomatis. Nama mata kuliah, dosen, ruangan, dan tugas diadaptasi dari `src/data/initialData.ts`. Jadwal Basis Data dipindahkan ke Senin hanya untuk contoh dua kelas; tanggal deadline disesuaikan ke 10, 12, dan 14 November. Semester 5, lima mata kuliah, dan 15 SKS adalah contoh rancangan (asumsi 3 SKS setiap mata kuliah), bukan data akun pengguna. Empat tugas aktif mengikuti empat tugas contoh yang belum selesai; hanya tiga ditampilkan sebagai ringkasan. Nama Helri dipakai sebagai contoh profil lokal.

## Pemeriksaan

- Pembuatan native melalui Figcraft CLI: berhasil.
- Pemeriksaan info: satu frame 1440 × 1000, 133 node, tidak ada missing font atau catatan perbaikan.
- Ekspor PNG dan pemeriksaan gambar: berhasil; tidak terlihat teks terpotong, tumpang tindih, atau bagian keluar frame. Ringkasan bawah sejajar dan gutter kanan terpakai.
- File dibuka di Figcraft desktop melalui kontrol lokal: berhasil, tidak ada repairs, 132 layer konten terbaca.
- Pemeriksaan browser/responsif tidak diterapkan karena hasil saat ini adalah satu mockup native desktop, bukan implementasi web. Versi mobile, state interaksi, dan modul lainnya belum dibuat.

Untuk regenerasi dari folder EduFlow: jalankan `node design/build-dashboard.cjs`, kemudian Figcraft CLI `run design/dashboard.commands.json --out design/EduFlow-dashboard-v1.figcraft`, lalu `export design/EduFlow-dashboard-v1.figcraft --out design/EduFlow-dashboard-v1.png`. Perintah regenerasi menimpa file desain v1; simpan revisi manual dengan nama baru terlebih dahulu.

## Perluasan v2 — empat layar lainnya

Pengguna menyetujui arah dashboard dan meminta section lainnya. File **`EduFlow-planner-v2.figcraft`** menggabungkan dashboard v1 dengan empat frame baru, semuanya 1440 × 1000:

1. **Mata kuliah:** daftar lima mata kuliah, dosen, jadwal/ruangan, SKS, pencarian, pemilih semester, menu per baris, dan pintu masuk impor screenshot. Pertanyaan layar: mata kuliah dan jadwal apa yang saya ambil semester ini?
2. **Tugas:** daftar tugas dengan tab status dan filter, disertai detail tugas terpilih, edit, dan tandai selesai. Pertanyaan layar: tugas mana yang perlu diselesaikan berikutnya? Empat tugas aktif ditampilkan sebelum satu tugas selesai.
3. **Kalender:** kalender bulanan November 2026, penanda kelas rutin dan deadline yang dapat muncul pada tanggal yang sama, agenda tanggal terpilih, dan deadline berikutnya. Pertanyaan layar: bagaimana kelas dan deadline tersebar dalam bulan ini? Penempatan hari sudah mengikuti Senin sebagai awal pekan; 1 November jatuh pada Minggu dan 9 November pada Senin.
4. **Semester & nilai:** ringkasan IPK/SKS, tab semester, nilai mata kuliah yang masih kosong, serta estimator target kelulusan. Pertanyaan layar: bagaimana capaian akademik saya dan apa target berikutnya?

Ekspor setiap layar berada di `screens/`. Generator `build-sections.cjs` membaca `dashboard.commands.json` untuk menggunakan shell yang sama; hasil perintah disimpan pada `sections.commands.json`. Dashboard v1 asli tetap tersedia. File v2 berisi 751 node, satu halaman, lima frame native, dan tidak mengandung rasterisasi antarmuka.

### Data dan batas v2

- Nama tugas dan mata kuliah tetap mengacu ke contoh proyek; ERD memiliki deadline ilustrasi 16 November, Slicing 6 November dan berstatus selesai. Jumlah tab adalah semua 5, belum mulai 2, proses 2, selesai 1; badge sidebar menunjukkan 4 tugas aktif.
- Kalender mengulang jadwal sesuai daftar mata kuliah, termasuk dua kelas setiap Senin. Sistem Basis Data tetap memakai penyesuaian contoh v1 dari Rabu ke Senin.
- Capaian historis semester adalah ilustrasi tambahan: empat semester selesai, masing-masing 18 SKS, total 72 SKS; IPS 3,75 / 3,80 / 3,85 / 3,90 memberi IPK dibulatkan 3,83. Semester berjalan 15 SKS belum memiliki nilai. Estimator ilustrasi memakai angka IPK yang ditampilkan: `(3,90 × 144 − 3,83 × 72) / 72 = 3,97`; implementasi sesungguhnya sebaiknya memakai jumlah mutu sebelum pembulatan.
- Ini lima desain layar utama statis. Kontrol dan tab merupakan rancangan, belum prototipe interaktif. Form tambah/edit, alur login, hasil parsing screenshot, versi mobile, dark mode, dan state kosong/error belum termasuk hasil ini. Kode aplikasi React tidak diubah.

### Verifikasi v2

Figcraft CLI berhasil membuat sumber dan mengekspor kelima frame. Pemeriksaan info melaporkan tidak ada missing font atau catatan perbaikan. Keempat layar baru diperiksa melalui PNG; kalender dan tugas diperiksa ulang setelah memperbaiki penanda kelas/deadline, keterbacaan label kalender, copy prioritas, dan tanda centang. File gabungan berhasil dibuka pada Figcraft desktop dengan 750 layer konten dan tanpa repairs. Tampilan native desktop diverifikasi; pengujian browser tidak berlaku pada mockup ini.

Regenerasi v2 dari folder EduFlow: `node design/build-sections.cjs`, lalu Figcraft CLI `run design/sections.commands.json --out design/EduFlow-planner-v2.figcraft`, kemudian `export design/EduFlow-planner-v2.figcraft --out design/screens`. Jangan menjalankan regenerasi pada nama file yang sudah direvisi manual tanpa menyimpan salinannya.
