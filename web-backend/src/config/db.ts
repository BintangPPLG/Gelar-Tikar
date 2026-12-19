import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

let pool: mysql.Pool | null = null;
let isConnected = false;

export function getDbPool(): mysql.Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'concert_tickets_db',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0,
    });
  }
  return pool;
}

export async function testDbConnection(): Promise<boolean> {
  try {
    const db = getDbPool();
    const connection = await db.getConnection();
    connection.release();
    await runMigrations();
    isConnected = true;
    console.log('[MySQL] Tersambung ke database ' + (process.env.DB_NAME || 'concert_tickets_db'));
    return true;
  } catch (error: any) {
    console.warn('[MySQL] Tidak tersambung (' + (error.code || error.message) + '). Memakai data contoh di memori.');
    isConnected = false;
    return false;
  }
}

export async function query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  try {
    const db = getDbPool();
    const [rows] = await db.execute(sql, params);
    return rows as T[];
  } catch (error: any) {
    console.warn('[MySQL Query Error]:', error.message);
    throw error;
  }
}

export function isDbReady(): boolean {
  return isConnected;
}

export async function getConnection() {
  return getDbPool().getConnection();
}

/**
 * Migrasi kecil yang aman dijalankan berulang kali. Database lama (sebelum ada peran petugas,
 * status booking lengkap, dan riwayat status) otomatis disesuaikan saat server menyala.
 */
async function runMigrations() {
  const db = getDbPool();
  const hasColumn = async (table: string, col: string) => {
    const [rows]: any = await db.execute(
      'SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?',
      [table, col]
    );
    return rows.length > 0;
  };

  await db.query("ALTER TABLE users MODIFY role ENUM('admin','staff','customer') NOT NULL DEFAULT 'customer'");
  await db.query(
    "ALTER TABLE orders MODIFY status ENUM('pending','waiting_verification','paid','completed','cancelled','rejected','expired') NOT NULL DEFAULT 'pending'"
  );
  await db.query(`CREATE TABLE IF NOT EXISTS order_status_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    from_status VARCHAR(30) NULL,
    to_status VARCHAR(30) NOT NULL,
    actor_id INT NULL,
    actor_role VARCHAR(20) NULL,
    note VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_log_order (order_id)
  ) ENGINE=InnoDB`);

  const columns: [string, string, string][] = [
    ['orders', 'channel', "ENUM('web','mobile') NOT NULL DEFAULT 'web' AFTER status"],
    ['orders', 'expires_at', 'DATETIME NULL AFTER status'],
    ['orders', 'checked_in_at', 'DATETIME NULL AFTER expires_at'],
    ['orders', 'checked_in_by', 'INT NULL AFTER checked_in_at'],
    ['payments', 'sender_name', 'VARCHAR(150) NULL AFTER proof_image_url'],
    ['payments', 'sender_bank', 'VARCHAR(50) NULL AFTER sender_name'],
    ['payments', 'confirmed_at', 'TIMESTAMP NULL AFTER sender_bank'],
  ];
  for (const [table, col, def] of columns) {
    if (!(await hasColumn(table, col))) await db.query(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
  }

  // Akun petugas gerbang contoh (password: Petugas12345!)
  await db.execute('INSERT IGNORE INTO users (name, email, password, phone, role) VALUES (?, ?, ?, ?, ?)', [
    'Bima Petugas Gerbang',
    'petugas@gelartikar.id',
    '$2b$10$lGUPYUjX4HD.RHSvqnIYP.OMbxaAMblB2KtJpy3en3CCNCE2YhwXK',
    '081355577799',
    'staff',
  ]);
  console.log('[MySQL] Migrasi skema selesai.');
}
