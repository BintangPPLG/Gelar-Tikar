# Gelar Tikar · Aplikasi Mobile (pembeli)

Aplikasi React Native (Expo SDK 58 + Expo Router) khusus **pembeli**. Fiturnya: lihat acara, booking tiket,
konfirmasi pembayaran, batalkan pesanan, lihat e-tiket dengan kode QR, dan riwayat status pesanan.
Aplikasi ini memakai API yang sama dengan web (`../web-backend`), jadi setiap booking dari HP langsung
muncul di panel panitia web dengan label **MOBILE**.

## Menjalankan

1. Nyalakan backend dulu (`cd ../web-backend && npm run dev`).
2. Di folder ini:
   ```bash
   npm install
   npx expo start
   ```
3. Pindai kode QR di terminal dengan aplikasi **Expo Go** (Android/iOS). HP dan laptop harus di Wi-Fi yang sama.
4. Di tab **Akun**, isi **URL API** dengan IP laptop, mis. `http://192.168.1.10:5000/api`, lalu "Simpan & tes koneksi".
   (IP laptop bisa dilihat dengan `ipconfig` di Windows.) Bisa juga lewat file `.env`:
   `EXPO_PUBLIC_API_URL=http://192.168.1.10:5000/api`.

Mencoba di browser tanpa HP: `npx expo start --web` (memakai `http://localhost:5000/api`).

Akun contoh: `raditya@example.com` / `User12345!`. Akun panitia dan petugas ditolak di aplikasi ini.

## Struktur

```
src/
  app/                    layar (Expo Router: setiap file = satu layar)
    _layout.tsx           navigasi utama + AuthProvider
    index.tsx             arahkan ke login / tab
    login.tsx, register.tsx
    (tabs)/index.tsx      daftar acara
    (tabs)/orders.tsx     pesanan saya (dikelompokkan per status)
    (tabs)/account.tsx    profil, keluar, alamat server
    event/[id].tsx        detail acara + kategori tiket + jadwal
    book/[tierId].tsx     formulir booking (validasi)
    order/[code].tsx      detail pesanan: bayar/konfirmasi, batal, e-tiket QR, riwayat
  components/ui.tsx       komponen & warna (sama dengan web)
  lib/api.ts              klien API (header X-Client: mobile)
  lib/auth.tsx            sesi login (AsyncStorage)
  lib/validation.ts       aturan validasi (sama dengan web & server)
  lib/format.ts           format rupiah/tanggal
```
