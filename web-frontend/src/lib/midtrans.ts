import { api } from '../api/client';

type SnapResult = 'success' | 'pending' | 'error' | 'close';

declare global {
  interface Window {
    snap?: {
      pay: (token: string, cb: { onSuccess?: () => void; onPending?: () => void; onError?: () => void; onClose?: () => void }) => void;
    };
  }
}

let configPromise: ReturnType<typeof api.payments.config> | null = null;
/** Konfigurasi Midtrans dari backend (client key tidak perlu ditulis di frontend). */
export const midtransConfig = () => (configPromise ??= api.payments.config()).then((r) => r.data);

let scriptPromise: Promise<void> | null = null;
function loadSnap(src: string, clientKey: string) {
  return (scriptPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.setAttribute('data-client-key', clientKey);
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error('Gagal memuat Midtrans Snap. Periksa koneksi internet.'));
    };
    document.body.appendChild(s);
  }));
}

/** Membuka popup Snap untuk pesanan ini. Selesai saat popup ditutup / pembayaran diproses. */
export async function paySnap(orderCode: string): Promise<SnapResult> {
  const cfg = await midtransConfig();
  if (!cfg.enabled) throw new Error('Midtrans belum diatur di server.');
  await loadSnap(cfg.snap_url, cfg.client_key);
  const { data } = await api.orders.pay(orderCode);
  return new Promise((resolve) =>
    window.snap!.pay(data.token, {
      onSuccess: () => resolve('success'),
      onPending: () => resolve('pending'),
      onError: () => resolve('error'),
      onClose: () => resolve('close'),
    })
  );
}
