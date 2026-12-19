# Gelar Tikar · Sistem Booking Tiket Festival

Sistem pemesanan tiket untuk festival band dan indie lokal **Gelar Tikar 2027** (acara fiktif, dibuat untuk tugas sekolah).

- `web-backend/` · REST API: Express + TypeScript, MySQL (mysql2), password bcrypt, login JWT, validasi server.
- `web-frontend/` · Web: React + Vite + Tailwind CSS (pembeli, petugas gerbang, panitia).
- `mobile-app/` · Aplikasi HP: React Native (Expo) khusus **pembeli**. Booking dari HP langsung muncul di panel panitia web.

**Dokumentasi lengkap untuk laporan** (peran, hak akses, diagram status booking, validasi, skenario demo):
[docs/ALUR-SISTEM.md](docs/ALUR-SISTEM.md).

## Menjalankan

1. (Opsional) Nyalakan MySQL (mis. Laragon), lalu impor `web-backend/database/schema.sql`.
   Bila MySQL tidak menyala, backend otomatis memakai data contoh di memori (data kembali ke awal saat server dimatikan).
2. Backend: `cd web-backend && npm run dev` → API `http://localhost:5000/api`
3. Web: `cd web-frontend && npm run dev` → `http://localhost:5173`
4. Mobile: `cd mobile-app && npx expo start` → pindai QR dengan Expo Go (lihat [mobile-app/README.md](mobile-app/README.md)).

Pengaturan database ada di `web-backend/.env` (lihat `.env.example`).

## Peran & akun demo

| Peran | Email | Password | Memakai |
| --- | --- | --- | --- |
| Pembeli (`customer`) | `raditya@example.com` | `User12345!` | web & mobile |
| Petugas gerbang (`staff`) | `petugas@gelartikar.id` | `Petugas12345!` | web › Gerbang |
| Panitia (`admin`) | `admin@gelartikar.id` | `Admin12345!` | web › Panel panitia |

## Alur booking singkat

`Menunggu pembayaran` → `Menunggu verifikasi` → `Lunas (e-tiket aktif)` → `Selesai (sudah check-in)`.
Cabang: `Dibatalkan` (oleh pembeli), `Ditolak` (oleh panitia, wajib alasan), `Kedaluwarsa` (tidak dibayar 24 jam).
Ketiganya mengembalikan kuota. Setiap perubahan status tercatat di riwayat (siapa, kapan, catatan).

1. **Pembeli** (web/HP) memilih acara & kategori, mengisi data (divalidasi), lalu membuat pesanan. Kuota langsung disimpan.
2. **Pembeli** transfer lalu mengisi konfirmasi (bank, nama, nominal harus tepat). QRIS/VA lewat Midtrans langsung lunas.
3. **Panitia** menyetujui atau menolak di *Panel panitia › Pesanan › Perlu verifikasi* (label asal WEB/MOBILE).
4. **Petugas gerbang** memindai/mengetik kode tiket di *Gerbang* → check-in → pesanan **Selesai**. Tiket tidak bisa dipakai dua kali.

## Struktur database

Lihat `web-backend/database/schema.sql`: `users`, `artists`, `events`, `event_artists` (jadwal), `ticket_tiers`, `orders`, `order_items`, `payments`.
Ditambah `order_status_logs` (riwayat status). Status pesanan: lihat [docs/ALUR-SISTEM.md](docs/ALUR-SISTEM.md).

## Pembayaran Midtrans (Sandbox)

1. Login ke https://dashboard.sandbox.midtrans.com → **Settings → Access Keys**, salin *Server Key* dan *Client Key* (awalan `SB-Mid-…`).
2. Isi di `web-backend/.env`:
   ```
   MIDTRANS_SERVER_KEY=SB-Mid-server-xxxx
   MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxx
   MIDTRANS_IS_PRODUCTION=false
   ```
3. Restart backend. Di halaman pesanan muncul tombol **Bayar sekarang** (popup Snap). Bila key kosong, web kembali ke pembayaran simulasi + verifikasi admin.
4. Status lunas dicek otomatis ke Midtrans (tiap 10 detik dan setelah popup ditutup), jadi jalan di localhost tanpa webhook.
   Untuk webhook (opsional, butuh URL publik mis. ngrok): isi *Payment Notification URL* di Settings → Configuration dengan
   `https://<url-publik>/api/payments/midtrans/notification`.
5. Uji bayar pakai simulator sandbox: https://simulator.sandbox.midtrans.com (QRIS/GoPay, VA BCA/BNI/BRI, dll).

Lunas → pesanan `paid` (e-tiket aktif). Gagal/ditolak gateway → `rejected` dan kuota dikembalikan. Transfer bank selalu memakai verifikasi panitia.
