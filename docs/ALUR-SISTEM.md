# Gelar Tikar · Dokumentasi Alur Sistem

Sistem pemesanan (booking) tiket festival **Gelar Tikar 2027** (acara fiktif untuk tugas sekolah).
Terdiri dari tiga bagian yang memakai **satu backend dan satu database yang sama**:

| Bagian | Folder | Teknologi | Dipakai oleh |
| --- | --- | --- | --- |
| REST API | `web-backend/` | Node.js, Express, TypeScript, MySQL, JWT, bcrypt | web dan mobile |
| Web | `web-frontend/` | React, Vite, Tailwind CSS | pembeli, petugas gerbang, panitia |
| Aplikasi mobile | `mobile-app/` | React Native (Expo SDK 58, Expo Router) | pembeli |

Karena web dan mobile memakai API yang sama, **booking dari HP langsung muncul di panel panitia web**,
dengan label asal **MOBILE** atau **WEB**.

---

## 1. Peran (role) pengguna

Sistem punya **3 peran**. Peran disimpan di kolom `users.role` dan diperiksa server di setiap permintaan
(middleware `requireRole`), jadi menyembunyikan tombol di tampilan saja tidak cukup untuk membobolnya.

| Peran | Kode | Cara mendapat | Boleh melakukan |
| --- | --- | --- | --- |
| **Pembeli** | `customer` | Daftar sendiri di web/mobile | Melihat acara, booking tiket, konfirmasi pembayaran, membatalkan pesanan yang belum dibayar, melihat e-tiket dan riwayat status |
| **Petugas gerbang** | `staff` | Diberikan panitia | Memeriksa tiket dan check-in di gerbang (halaman **Gerbang**, web) |
| **Panitia (admin)** | `admin` | Diberikan panitia | Verifikasi pembayaran (setujui/tolak), kelola acara, kategori tiket, band, peran pengguna, dan juga boleh check-in |

Tabel hak akses ke API:

| Fitur (endpoint) | Tamu | Pembeli | Petugas | Panitia |
| --- | :-: | :-: | :-: | :-: |
| Lihat acara, tiket, band (`GET /events`, `/tickets`, `/artists`) | ✔ | ✔ | ✔ | ✔ |
| Daftar / masuk (`POST /auth/register`, `/auth/login`) | ✔ | | | |
| Buat booking (`POST /orders`) | | ✔ | ✘ | ✘ |
| Konfirmasi bayar, batalkan (`POST /orders/:kode/confirm`, `/cancel`) | | ✔ (miliknya) | ✘ | ✘ |
| Lihat pesanan (`GET /orders`, `/orders/:kode`) | | ✔ (miliknya) | | ✔ (semua) |
| Cek tiket & check-in (`/staff/tickets/:kode`, `POST /staff/checkin`) | | ✘ | ✔ | ✔ |
| Verifikasi pembayaran (`PATCH /admin/orders/:id/verify`) | | ✘ | ✘ | ✔ |
| Kelola acara, kategori, band (`POST/PATCH/DELETE`) | | ✘ | ✘ | ✔ |
| Ubah peran pengguna (`PATCH /admin/users/:id/role`) | | ✘ | ✘ | ✔ |

Aturan tambahan:
- Pendaftaran umum **selalu** menjadi pembeli; peran tidak bisa dipilih sendiri.
- Panitia tidak bisa menurunkan peran akunnya sendiri, dan harus selalu ada minimal satu panitia.
- Peran dibaca ulang dari database setiap permintaan, jadi perubahan peran langsung berlaku.
- Aplikasi mobile hanya menerima akun pembeli; panitia dan petugas memakai web.

Akun demo:

| Peran | Email | Password |
| --- | --- | --- |
| Pembeli | `raditya@example.com` | `User12345!` |
| Petugas gerbang | `petugas@gelartikar.id` | `Petugas12345!` |
| Panitia | `admin@gelartikar.id` | `Admin12345!` |

---

## 2. Status booking

Setiap pesanan (`orders.status`) melewati status berikut:

| Status | Label di layar | Arti |
| --- | --- | --- |
| `pending` | Menunggu pembayaran | Pesanan dibuat, kuota sudah disimpan. Batas bayar **24 jam**. |
| `waiting_verification` | Menunggu verifikasi | Pembeli sudah mengonfirmasi transfer; panitia perlu memeriksa. |
| `paid` | Lunas · e-tiket aktif | Pembayaran sah. E-tiket + kode QR muncul. |
| `completed` | Selesai · sudah masuk | Tiket sudah di-check-in petugas di gerbang. **Akhir alur normal.** |
| `cancelled` | Dibatalkan | Dibatalkan pembeli sebelum membayar. |
| `rejected` | Ditolak | Panitia menolak pembayaran (wajib menulis alasan). |
| `expired` | Kedaluwarsa | Tidak dibayar dalam 24 jam (otomatis oleh sistem). |

Status `cancelled`, `rejected`, dan `expired` **mengembalikan kuota tiket**.

### Diagram alur status

```mermaid
stateDiagram-v2
    [*] --> pending: Pembeli membuat booking
    pending --> waiting_verification: Pembeli konfirmasi transfer
    pending --> paid: Midtrans menerima pembayaran (otomatis)
    pending --> cancelled: Pembeli membatalkan
    pending --> expired: Lewat 24 jam (sistem)
    waiting_verification --> paid: Panitia menyetujui
    waiting_verification --> rejected: Panitia menolak + alasan
    paid --> completed: Petugas check-in di gerbang
    completed --> [*]
    cancelled --> [*]
    rejected --> [*]
    expired --> [*]
```

Perpindahan status hanya boleh mengikuti panah di atas. Aturannya ada di satu tempat
(`TRANSITIONS` di `web-backend/src/services/store.ts`), dan semua perubahan lewat satu fungsi `transition()`.
Contoh yang ditolak server: membatalkan pesanan yang sudah dikonfirmasi, menyetujui pesanan yang belum dikonfirmasi,
atau check-in tiket yang belum lunas atau sudah dipakai.

### Riwayat status

Setiap perubahan dicatat di tabel `order_status_logs`: dari status apa, ke status apa, oleh siapa
(pembeli / petugas / panitia / sistem), kapan, dan catatannya. Riwayat ini tampil di halaman pesanan
(web dan mobile) dan di panel panitia.

---

## 3. Alur lengkap (dari booking sampai selesai)

```mermaid
sequenceDiagram
    actor P as Pembeli (web / mobile)
    participant S as Server (API)
    actor A as Panitia (web)
    actor G as Petugas gerbang (web)
    P->>S: 1. Pilih acara & kategori, isi data, buat booking
    S-->>P: Pesanan "Menunggu pembayaran", kuota disimpan, batas 24 jam
    P->>S: 2. Transfer, lalu kirim konfirmasi (bank, nama, nominal)
    S-->>P: Status "Menunggu verifikasi"
    S-->>A: Muncul di Panel panitia › Perlu verifikasi (label WEB/MOBILE)
    A->>S: 3. Setujui (atau tolak dengan alasan)
    S-->>P: Status "Lunas", e-tiket + kode QR aktif
    P->>G: 4. Tunjukkan kode QR di gerbang
    G->>S: Periksa kode, lalu check-in
    S-->>G: "Check-in berhasil, beri N gelang"
    S-->>P: Status "Selesai · sudah masuk"
```

Langkah demi langkah:

1. **Booking (pembeli).** Pilih acara dan kategori, isi nama pemegang tiket, nomor HP, (opsional) nomor KTP,
   jumlah tiket 1–4, dan cara bayar. Total = harga × jumlah + biaya layanan Rp10.000.
2. **Pembayaran (pembeli).**
   - *Transfer bank*: transfer ke rekening panitia dengan berita `TRF-<kode>`, lalu isi formulir konfirmasi.
   - *QRIS / Virtual Account*: bila Midtrans aktif di server, dibayar lewat Midtrans dan langsung menjadi **Lunas**
     tanpa verifikasi panitia. Bila Midtrans tidak aktif, alurnya sama dengan transfer bank (simulasi).
   - Pembeli bisa **membatalkan** selama belum mengonfirmasi. Lewat 24 jam, pesanan otomatis **kedaluwarsa**.
3. **Verifikasi (panitia).** Di *Panel panitia › Pesanan › Perlu verifikasi*, cek data transfer lalu **Setujui**,
   atau **Tolak** dengan alasan yang terlihat oleh pembeli.
4. **Check-in (petugas gerbang).** Di halaman *Gerbang*, ketik atau pindai kode tiket (mis. `GT-JKT-7K2M9Q-1`),
   cocokkan nama dengan kartu identitas, lalu **Izinkan masuk**. Pesanan menjadi **Selesai**.
   Tiket yang sudah dipakai ditolak bila dipindai lagi.

---

## 4. Validasi

Validasi dilakukan di **dua tempat**:

1. **Di tampilan** (web dan mobile): kolom yang salah langsung diberi pesan merah sebelum data dikirim.
2. **Di server**: semua data diperiksa ulang, karena tampilan bisa dilewati (mis. memakai Postman).
   Bila tidak valid, server membalas **HTTP 422** beserta pesan per kolom, dan tampilan menandai kolom tersebut.

Aturan validasinya sama persis di tiga tempat: `web-backend/src/utils/validation.ts`,
`web-frontend/src/lib/validation.ts`, `mobile-app/src/lib/validation.ts`.

| Formulir | Kolom | Aturan |
| --- | --- | --- |
| Daftar | Nama | wajib, 3–100 karakter, hanya huruf/spasi/titik/petik |
| | Email | wajib, format email, belum terdaftar |
| | Nomor HP | opsional; diawali `08` / `+628`, 10–14 angka |
| | Password | 8–72 karakter, harus ada huruf dan angka; ada indikator kekuatan |
| | Ulangi password | harus sama |
| Masuk | Email, password | wajib, format email |
| Booking | Nama pemegang | sama seperti nama |
| | Nomor HP | wajib, format HP Indonesia |
| | No. KTP / kartu pelajar | opsional, 8–16 angka |
| | Jumlah tiket | 1–4 dan tidak melebihi sisa kuota |
| | Cara bayar | transfer bank / QRIS / Virtual Account |
| | Persetujuan | wajib dicentang |
| Konfirmasi bayar | Nama pemilik rekening | sama seperti nama |
| | Bank pengirim | wajib dipilih dari daftar |
| | Nominal | harus **tepat** sama dengan total pesanan |
| Tolak pembayaran (panitia) | Alasan | wajib, minimal 5 karakter |
| Check-in (petugas) | Kode | format `GT-…`; tiket harus lunas dan belum dipakai |
| Kategori tiket (panitia) | Nama, harga, kuota | nama ≥ 3 huruf, harga ≥ Rp1.000, kuota 1–100.000 dan tidak di bawah tiket yang sudah terjual |
| Acara (panitia) | Judul, tempat, tanggal | wajib; tanggal selesai tidak sebelum tanggal mulai |

Aturan bisnis yang dijaga server:
- Tidak bisa booking bila acara ditutup atau sudah lewat, kategori tidak dijual, atau kuota kurang.
- Kuota dikunci dengan transaksi database (`SELECT … FOR UPDATE`) supaya dua pembeli tidak mengambil sisa kuota yang sama.
- Pembeli hanya bisa melihat dan mengubah pesanannya sendiri.
- Email pesanan selalu email akun yang login, bukan dari isian formulir.

---

## 5. Panel panitia (web)

- **Ringkasan**: pendapatan terverifikasi, jumlah pesanan hari ini, asal pesanan (web/mobile), tiket terjual,
  papan **Alur booking** (jumlah pesanan per tahap; kotak "Perlu verifikasi" diberi bingkai merah bila ada antrean),
  daftar **pesanan masuk terbaru**, dan kuota per acara. Diperbarui otomatis tiap 15 detik.
- **Pesanan**: saringan per tahap (Perlu verifikasi, Belum bayar, Lunas, Selesai, Batal/ditolak, Semua),
  saringan asal (Web/Mobile), pencarian kode/nama/email, tombol Setujui/Tolak, dan riwayat status tiap pesanan.
- **Kategori tiket**, **Acara**, **Band**: kelola data festival.
- **Pengguna & peran**: daftar akun dan pengubah peran (Pembeli / Petugas gerbang / Panitia).

---

## 6. Struktur database

Tabel: `users`, `artists`, `events`, `event_artists`, `ticket_tiers`, `orders`, `order_items`, `payments`,
`order_status_logs`. Skema lengkap ada di `web-backend/database/schema.sql`.

Kolom yang berkaitan dengan alur booking:

| Tabel | Kolom | Kegunaan |
| --- | --- | --- |
| `users` | `role` | `customer` / `staff` / `admin` |
| `orders` | `status` | 7 status booking (bagian 2) |
| `orders` | `channel` | asal pesanan: `web` / `mobile` |
| `orders` | `expires_at` | batas bayar 24 jam |
| `orders` | `checked_in_at`, `checked_in_by` | waktu check-in dan petugasnya |
| `payments` | `sender_name`, `sender_bank`, `confirmed_at` | data konfirmasi transfer dari pembeli |
| `payments` | `status`, `verified_at`, `verified_by` | hasil verifikasi panitia |
| `order_status_logs` | semua kolom | riwayat perubahan status |

Database lama tidak perlu diimpor ulang: saat backend menyala, migrasi kecil di `web-backend/src/config/db.ts`
menambahkan kolom dan tabel baru secara otomatis.

---

## 7. Cara menjalankan untuk demo

1. Backend: `cd web-backend` → `npm install` → `npm run dev` (API di `http://localhost:5000/api`).
   Bila MySQL mati, server memakai data contoh di memori yang berisi satu pesanan untuk **setiap status**.
2. Web: `cd web-frontend` → `npm install` → `npm run dev` (buka `http://localhost:5173`).
3. Mobile: `cd mobile-app` → `npm install` → `npx expo start`, lalu pindai QR dengan aplikasi **Expo Go** di HP
   (HP dan laptop di Wi-Fi yang sama). Di tab **Akun**, isi alamat server dengan IP laptop,
   mis. `http://192.168.1.10:5000/api`. Untuk mencoba di browser: `npx expo start --web`.

Skenario demo yang disarankan:
1. Di HP, masuk sebagai pembeli → pilih Bandung → booking 2 tiket dengan transfer bank → konfirmasi pembayaran.
2. Di web, masuk sebagai panitia → Ringkasan menampilkan pesanan baru berlabel **MOBILE** → Pesanan › Perlu verifikasi → Setujui.
3. Di HP, pesanan berubah menjadi **Lunas** dan kode QR muncul.
4. Di web, masuk sebagai petugas → Gerbang → ketik kode tiket → Izinkan masuk → pesanan **Selesai**.
5. Coba ulang check-in kode yang sama: ditolak karena tiket sudah dipakai.
