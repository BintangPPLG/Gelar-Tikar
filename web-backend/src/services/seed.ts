// Data contoh festival "Gelar Tikar" (fiktif, untuk tugas sekolah).
// Dipakai saat MySQL tidak tersambung. Isinya sama dengan bagian SEEDER di database/schema.sql.
import bcrypt from 'bcryptjs';
import type { User, Artist, Event, LineupSlot, TicketTier, Order, StatusLog } from './store.js';

export const seedUsers: User[] = [
  {
    id: 1,
    name: 'Panitia Gelar Tikar',
    email: 'admin@gelartikar.id',
    password: bcrypt.hashSync('Admin12345!', 10),
    phone: '081122334455',
    role: 'admin',
  },
  {
    id: 2,
    name: 'Raditya Pratama',
    email: 'raditya@example.com',
    password: bcrypt.hashSync('User12345!', 10),
    phone: '081234567890',
    role: 'customer',
  },
  {
    id: 3,
    name: 'Bima Petugas Gerbang',
    email: 'petugas@gelartikar.id',
    password: bcrypt.hashSync('Petugas12345!', 10),
    phone: '081355577799',
    role: 'staff',
  },
];

export const seedArtists: Artist[] = [
  { id: 1, name: 'Kapal Kertas', genre: 'Pop indie', bio: 'Kuintet asal Bekasi yang menulis lagu tentang perjalanan pulang kerja.' },
  { id: 2, name: 'Radio Tetangga', genre: 'Rock alternatif', bio: 'Trio gitar dari Surabaya; liriknya diambil dari obrolan di gang rumah.' },
  { id: 3, name: 'Jemuran Basah', genre: 'Folk', bio: 'Duo akustik dari Yogyakarta dengan gitar, ukulele, dan harmonika.' },
  { id: 4, name: 'Anak Tangga', genre: 'Math rock', bio: 'Empat orang dari Bandung yang gemar birama ganjil.' },
  { id: 5, name: 'Lampu Kuning', genre: 'Dream pop', bio: 'Band lima orang dari Jakarta Selatan dengan suara gitar yang berlapis.' },
  { id: 6, name: 'Sepatu Lumpur', genre: 'Punk', bio: 'Punk cepat dan pendek dari Tangerang. Setiap lagu kurang dari dua menit.' },
  { id: 7, name: 'Ombak Pagi', genre: 'Surf pop', bio: 'Band empat orang dari Denpasar dengan gitar bergema dan lagu musim panas.' },
  { id: 8, name: 'Tukang Pos Kesiangan', genre: 'Ska', bio: 'Tujuh personel dari Malang dengan seksi tiup yang selalu mengajak berdansa.' },
  { id: 9, name: 'Nadia Laras', genre: 'Pop balada', bio: 'Penyanyi dan penulis lagu dari Medan, tampil bersama band lengkap.' },
  { id: 10, name: 'Kebun Belakang', genre: 'Shoegaze', bio: 'Band empat orang dari Bogor; banyak pedal, sedikit bicara.' },
  { id: 11, name: 'Pita Kaset', genre: 'Indie pop', bio: 'Trio dari Semarang yang merilis semua lagunya dalam bentuk kaset.' },
  { id: 12, name: 'Rumah Jamur', genre: 'Rock psikedelik', bio: 'Band empat orang dari Malang dengan jam session panjang di tengah lagu.' },
];

export const seedEvents: Event[] = [
  {
    id: 1,
    title: 'Gelar Tikar 2027 Jakarta',
    slug: 'gelar-tikar-2027-jakarta',
    description:
      'Tiga hari musik band dan indie lokal di tiga panggung. Bawa tikar, datang dari sore, pulang setelah band terakhir.',
    banner_url: '',
    venue_name: 'Lapangan Parkir Timur Senayan',
    venue_address: 'Jl. Pintu Satu Senayan, Gelora, Tanah Abang, Jakarta Pusat',
    event_date: '2027-02-19T15:00:00+07:00',
    end_date: '2027-02-21T23:00:00+07:00',
    status: 'open',
  },
  {
    id: 2,
    title: 'Gelar Tikar 2027 Bandung',
    slug: 'gelar-tikar-2027-bandung',
    description: 'Satu hari penuh di Bandung dengan band math rock, shoegaze, dan dream pop.',
    banner_url: '',
    venue_name: 'Lapangan Saparua',
    venue_address: 'Jl. Banda No. 28, Citarum, Bandung Wetan, Kota Bandung',
    event_date: '2027-03-13T14:00:00+07:00',
    end_date: '2027-03-13T23:00:00+07:00',
    status: 'open',
  },
  {
    id: 3,
    title: 'Gelar Tikar 2027 Yogyakarta',
    slug: 'gelar-tikar-2027-yogyakarta',
    description: 'Dua hari di Yogyakarta: folk dan pop di hari Sabtu, rock di hari Minggu.',
    banner_url: '',
    venue_name: 'Stadion Kridosono',
    venue_address: 'Jl. Yos Sudarso, Kotabaru, Gondokusuman, Kota Yogyakarta',
    event_date: '2027-04-10T15:00:00+07:00',
    end_date: '2027-04-11T23:00:00+07:00',
    status: 'open',
  },
  {
    id: 4,
    title: 'Gelar Tikar 2027 Surabaya',
    slug: 'gelar-tikar-2027-surabaya',
    description: 'Satu malam ska, punk, dan rock alternatif di Surabaya.',
    banner_url: '',
    venue_name: 'Jatim Expo',
    venue_address: 'Jl. Ahmad Yani No. 99, Gayungan, Kota Surabaya',
    event_date: '2027-05-08T15:00:00+07:00',
    end_date: '2027-05-08T23:00:00+07:00',
    status: 'open',
  },
];

// Panggung: A = Teras, B = Pendopo, C = Serambi
export const seedLineup: LineupSlot[] = [
  // Jakarta, hari 1 (Jumat)
  { id: 1, event_id: 1, artist_id: 11, stage_name: 'A · Teras', performance_time: '16:00', day_number: 1 },
  { id: 2, event_id: 1, artist_id: 3, stage_name: 'C · Serambi', performance_time: '17:30', day_number: 1 },
  { id: 3, event_id: 1, artist_id: 5, stage_name: 'B · Pendopo', performance_time: '19:00', day_number: 1 },
  { id: 4, event_id: 1, artist_id: 1, stage_name: 'A · Teras', performance_time: '21:00', day_number: 1 },
  // Jakarta, hari 2 (Sabtu)
  { id: 5, event_id: 1, artist_id: 6, stage_name: 'C · Serambi', performance_time: '16:00', day_number: 2 },
  { id: 6, event_id: 1, artist_id: 7, stage_name: 'B · Pendopo', performance_time: '17:30', day_number: 2 },
  { id: 7, event_id: 1, artist_id: 4, stage_name: 'B · Pendopo', performance_time: '19:00', day_number: 2 },
  { id: 8, event_id: 1, artist_id: 2, stage_name: 'A · Teras', performance_time: '21:00', day_number: 2 },
  // Jakarta, hari 3 (Minggu)
  { id: 9, event_id: 1, artist_id: 10, stage_name: 'C · Serambi', performance_time: '16:00', day_number: 3 },
  { id: 10, event_id: 1, artist_id: 12, stage_name: 'A · Teras', performance_time: '17:30', day_number: 3 },
  { id: 11, event_id: 1, artist_id: 8, stage_name: 'B · Pendopo', performance_time: '19:00', day_number: 3 },
  { id: 12, event_id: 1, artist_id: 9, stage_name: 'A · Teras', performance_time: '21:00', day_number: 3 },
  // Bandung
  { id: 13, event_id: 2, artist_id: 10, stage_name: 'A · Teras', performance_time: '16:00', day_number: 1 },
  { id: 14, event_id: 2, artist_id: 5, stage_name: 'A · Teras', performance_time: '18:30', day_number: 1 },
  { id: 15, event_id: 2, artist_id: 4, stage_name: 'A · Teras', performance_time: '21:00', day_number: 1 },
  // Yogyakarta
  { id: 16, event_id: 3, artist_id: 3, stage_name: 'A · Teras', performance_time: '17:00', day_number: 1 },
  { id: 17, event_id: 3, artist_id: 1, stage_name: 'A · Teras', performance_time: '20:30', day_number: 1 },
  { id: 18, event_id: 3, artist_id: 7, stage_name: 'A · Teras', performance_time: '17:00', day_number: 2 },
  { id: 19, event_id: 3, artist_id: 12, stage_name: 'A · Teras', performance_time: '20:30', day_number: 2 },
  // Surabaya
  { id: 20, event_id: 4, artist_id: 6, stage_name: 'A · Teras', performance_time: '16:30', day_number: 1 },
  { id: 21, event_id: 4, artist_id: 8, stage_name: 'A · Teras', performance_time: '19:00', day_number: 1 },
  { id: 22, event_id: 4, artist_id: 2, stage_name: 'A · Teras', performance_time: '21:00', day_number: 1 },
];

export const seedTiers: TicketTier[] = [
  // Jakarta
  { id: 1, event_id: 1, name: 'Tiket Jumat', price: 175000, total_quota: 2500, sold_count: 1640, description: 'Masuk hari Jumat, 19 Februari.', perks_json: ['Berlaku Jumat, 19 Februari', 'Akses ketiga panggung', 'Gelang kain festival'], status: 'active' },
  { id: 2, event_id: 1, name: 'Tiket Sabtu', price: 200000, total_quota: 2500, sold_count: 2210, description: 'Masuk hari Sabtu, 20 Februari.', perks_json: ['Berlaku Sabtu, 20 Februari', 'Akses ketiga panggung', 'Gelang kain festival'], status: 'active' },
  { id: 3, event_id: 1, name: 'Tiket Minggu', price: 200000, total_quota: 2500, sold_count: 1985, description: 'Masuk hari Minggu, 21 Februari.', perks_json: ['Berlaku Minggu, 21 Februari', 'Akses ketiga panggung', 'Gelang kain festival'], status: 'active' },
  { id: 4, event_id: 1, name: 'Terusan 3 Hari', price: 495000, total_quota: 1500, sold_count: 1310, description: 'Masuk Jumat sampai Minggu dengan satu gelang.', perks_json: ['Berlaku 19–21 Februari', 'Akses ketiga panggung', 'Gelang kain festival', 'Jalur masuk terpisah di Gerbang 2'], status: 'active' },
  // Bandung
  { id: 5, event_id: 2, name: 'Reguler', price: 150000, total_quota: 2000, sold_count: 870, description: 'Masuk untuk satu orang.', perks_json: ['Berlaku Sabtu, 13 Maret', 'Gelang kain festival'], status: 'active' },
  { id: 6, event_id: 2, name: 'Tikar Berdua', price: 280000, total_quota: 300, sold_count: 214, description: 'Satu tiket untuk dua orang, termasuk tikar resmi Gelar Tikar.', perks_json: ['Untuk 2 orang', 'Tikar anyam ukuran 1×2 m', 'Gelang kain festival'], status: 'active' },
  // Yogyakarta
  { id: 7, event_id: 3, name: 'Tiket Sabtu', price: 150000, total_quota: 1800, sold_count: 640, description: 'Masuk hari Sabtu, 10 April.', perks_json: ['Berlaku Sabtu, 10 April', 'Gelang kain festival'], status: 'active' },
  { id: 8, event_id: 3, name: 'Tiket Minggu', price: 150000, total_quota: 1800, sold_count: 590, description: 'Masuk hari Minggu, 11 April.', perks_json: ['Berlaku Minggu, 11 April', 'Gelang kain festival'], status: 'active' },
  { id: 9, event_id: 3, name: 'Terusan 2 Hari', price: 260000, total_quota: 800, sold_count: 455, description: 'Masuk Sabtu dan Minggu dengan satu gelang.', perks_json: ['Berlaku 10–11 April', 'Gelang kain festival'], status: 'active' },
  // Surabaya
  { id: 10, event_id: 4, name: 'Presale', price: 110000, total_quota: 500, sold_count: 500, description: 'Harga presale, terbatas 500 tiket.', perks_json: ['Berlaku Sabtu, 8 Mei', 'Gelang kain festival'], status: 'sold_out' },
  { id: 11, event_id: 4, name: 'Reguler', price: 140000, total_quota: 1500, sold_count: 380, description: 'Masuk untuk satu orang.', perks_json: ['Berlaku Sabtu, 8 Mei', 'Gelang kain festival'], status: 'active' },
];

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

// Pesanan contoh: satu untuk setiap status booking, supaya alurnya bisa didemokan langsung.
export const seedOrders: Order[] = [
  {
    // Lunas, e-tiket aktif (siap check-in)
    id: 1,
    order_code: 'GT-7K2M9Q',
    user_id: 2,
    event_id: 1,
    total_amount: 505000,
    customer_name: 'Raditya Pratama',
    customer_email: 'raditya@example.com',
    customer_phone: '081234567890',
    customer_id_card: '3171029384756102',
    status: 'paid',
    channel: 'web',
    created_at: hoursAgo(50),
    expires_at: hoursAgo(26),
    items: [{ id: 1, order_id: 1, ticket_tier_id: 4, tier_name: 'Terusan 3 Hari', ticket_code: 'GT-JKT-7K2M9Q-1', quantity: 1, unit_price: 495000, subtotal: 495000 }],
    payment: { id: 1, order_id: 1, payment_method: 'bank_transfer', payment_reference: 'TRF-7K2M9Q', amount: 505000, status: 'verified', payment_time: hoursAgo(50), sender_name: 'Raditya Pratama', sender_bank: 'BCA', confirmed_at: hoursAgo(49), verified_at: hoursAgo(48) },
  },
  {
    // Sudah konfirmasi transfer, menunggu verifikasi panitia
    id: 2,
    order_code: 'GT-P4X8WD',
    user_id: null,
    event_id: 1,
    total_amount: 410000,
    customer_name: 'Siti Nurhaliza',
    customer_email: 'siti.nur@example.com',
    customer_phone: '085712349911',
    customer_id_card: '3201948572019283',
    status: 'waiting_verification',
    channel: 'mobile',
    created_at: hoursAgo(3),
    expires_at: hoursAgo(-21),
    items: [{ id: 2, order_id: 2, ticket_tier_id: 2, tier_name: 'Tiket Sabtu', ticket_code: 'GT-JKT-P4X8WD-1', quantity: 2, unit_price: 200000, subtotal: 400000 }],
    payment: { id: 2, order_id: 2, payment_method: 'bank_transfer', payment_reference: 'TRF-P4X8WD', amount: 410000, status: 'pending', payment_time: hoursAgo(3), sender_name: 'Siti Nurhaliza', sender_bank: 'Mandiri', confirmed_at: hoursAgo(2) },
  },
  {
    // Baru dibuat, belum dibayar
    id: 3,
    order_code: 'GT-H3N7RB',
    user_id: 2,
    event_id: 2,
    total_amount: 310000,
    customer_name: 'Raditya Pratama',
    customer_email: 'raditya@example.com',
    customer_phone: '081234567890',
    status: 'pending',
    channel: 'web',
    created_at: hoursAgo(1),
    expires_at: hoursAgo(-23),
    items: [{ id: 3, order_id: 3, ticket_tier_id: 5, tier_name: 'Reguler', ticket_code: 'GT-BDG-H3N7RB-1', quantity: 2, unit_price: 150000, subtotal: 300000 }],
    payment: { id: 3, order_id: 3, payment_method: 'bank_transfer', payment_reference: 'TRF-H3N7RB', amount: 310000, status: 'pending', payment_time: hoursAgo(1) },
  },
  {
    // Selesai: sudah check-in di gerbang
    id: 4,
    order_code: 'GT-Z9C4LT',
    user_id: null,
    event_id: 3,
    total_amount: 160000,
    customer_name: 'Dewi Lestari',
    customer_email: 'dewi.l@example.com',
    customer_phone: '081298765432',
    status: 'completed',
    channel: 'mobile',
    created_at: hoursAgo(120),
    expires_at: hoursAgo(96),
    checked_in_at: hoursAgo(0.5),
    checked_in_by: 3,
    items: [{ id: 4, order_id: 4, ticket_tier_id: 7, tier_name: 'Tiket Sabtu', ticket_code: 'GT-YK-Z9C4LT-1', quantity: 1, unit_price: 150000, subtotal: 150000 }],
    payment: { id: 4, order_id: 4, payment_method: 'qris', payment_reference: 'QRIS-Z9C4LT', amount: 160000, status: 'verified', payment_time: hoursAgo(120), verified_at: hoursAgo(119) },
  },
  {
    // Ditolak panitia (nominal tidak cocok)
    id: 5,
    order_code: 'GT-B5R2KP',
    user_id: null,
    event_id: 4,
    total_amount: 150000,
    customer_name: 'Andi Saputra',
    customer_email: 'andi.s@example.com',
    customer_phone: '087711223344',
    status: 'rejected',
    channel: 'web',
    created_at: hoursAgo(40),
    expires_at: hoursAgo(16),
    items: [{ id: 5, order_id: 5, ticket_tier_id: 11, tier_name: 'Reguler', ticket_code: 'GT-SBY-B5R2KP-1', quantity: 1, unit_price: 140000, subtotal: 140000 }],
    payment: { id: 5, order_id: 5, payment_method: 'bank_transfer', payment_reference: 'TRF-B5R2KP', amount: 150000, status: 'rejected', payment_time: hoursAgo(40), sender_name: 'Andi S', sender_bank: 'BRI', confirmed_at: hoursAgo(39), verified_at: hoursAgo(37) },
  },
  {
    // Kedaluwarsa: tidak dibayar dalam 24 jam
    id: 6,
    order_code: 'GT-M2Q8VE',
    user_id: 2,
    event_id: 4,
    total_amount: 290000,
    customer_name: 'Raditya Pratama',
    customer_email: 'raditya@example.com',
    customer_phone: '081234567890',
    status: 'expired',
    channel: 'web',
    created_at: hoursAgo(30),
    expires_at: hoursAgo(6),
    items: [{ id: 6, order_id: 6, ticket_tier_id: 11, tier_name: 'Reguler', ticket_code: 'GT-SBY-M2Q8VE-1', quantity: 2, unit_price: 140000, subtotal: 280000 }],
    payment: { id: 6, order_id: 6, payment_method: 'virtual_account', payment_reference: '8808 0812 3456 7788', amount: 290000, status: 'rejected', payment_time: hoursAgo(30), verified_at: hoursAgo(6) },
  },
];

const L = (
  id: number,
  order_id: number,
  from: StatusLog['from_status'],
  to: StatusLog['to_status'],
  actor_role: StatusLog['actor_role'],
  actor_name: string,
  h: number,
  note: string
): StatusLog => ({ id, order_id, from_status: from, to_status: to, actor_role, actor_name, actor_id: null, note, created_at: hoursAgo(h) });

export const seedLogs: StatusLog[] = [
  L(1, 1, null, 'pending', 'customer', 'Raditya Pratama', 50, 'Pesanan dibuat. Batas bayar 24 jam.'),
  L(2, 1, 'pending', 'waiting_verification', 'customer', 'Raditya Pratama', 49, 'Pembeli mengonfirmasi transfer dari BCA a.n. Raditya Pratama.'),
  L(3, 1, 'waiting_verification', 'paid', 'admin', 'Panitia Gelar Tikar', 48, 'Pembayaran diverifikasi panitia. E-tiket aktif.'),
  L(4, 2, null, 'pending', 'customer', 'Siti Nurhaliza', 3, 'Pesanan dibuat. Batas bayar 24 jam.'),
  L(5, 2, 'pending', 'waiting_verification', 'customer', 'Siti Nurhaliza', 2, 'Pembeli mengonfirmasi transfer dari Mandiri a.n. Siti Nurhaliza.'),
  L(6, 3, null, 'pending', 'customer', 'Raditya Pratama', 1, 'Pesanan dibuat. Batas bayar 24 jam.'),
  L(7, 4, null, 'pending', 'customer', 'Dewi Lestari', 120, 'Pesanan dibuat. Batas bayar 24 jam.'),
  L(8, 4, 'pending', 'paid', 'system', 'Sistem', 119, 'Pembayaran diterima Midtrans. E-tiket aktif otomatis.'),
  L(9, 4, 'paid', 'completed', 'staff', 'Bima Petugas Gerbang', 0.5, 'Check-in di gerbang oleh Bima Petugas Gerbang. Diberikan 1 gelang.'),
  L(10, 5, null, 'pending', 'customer', 'Andi Saputra', 40, 'Pesanan dibuat. Batas bayar 24 jam.'),
  L(11, 5, 'pending', 'waiting_verification', 'customer', 'Andi Saputra', 39, 'Pembeli mengonfirmasi transfer dari BRI a.n. Andi S.'),
  L(12, 5, 'waiting_verification', 'rejected', 'admin', 'Panitia Gelar Tikar', 37, 'Nominal transfer tidak cocok dengan total pesanan.'),
  L(13, 6, null, 'pending', 'customer', 'Raditya Pratama', 30, 'Pesanan dibuat. Batas bayar 24 jam.'),
  L(14, 6, 'pending', 'expired', 'system', 'Sistem', 6, 'Batas bayar 24 jam terlewati. Kuota dikembalikan.'),
];
