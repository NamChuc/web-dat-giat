'use client';
/**
 * Ô nhập mã OTP 6 số + nút Gửi lại mã — dùng chung cho /dat-hang (sau khi đặt) và /don-cua-toi (bài 5). Tầng 3.
 * Gọi API của PR B: POST /api/otp/xac-nhan, POST /api/otp/gui (hình dạng: lib/don-khach.ts).
 * Đúng mã → gọi onXong() (máy chủ đã đặt cookie phien-khach).
 */
import Link from 'next/link';
import { useState } from 'react';

export default function ONhapOtp({ sdt, onXong }: { sdt: string; onXong: () => void }) {
  const [ma, setMa] = useState('');
  const [dangGui, setDangGui] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [bao, setBao] = useState<string | null>(null);

  async function goi(duongDan: string, body: object): Promise<{ ok: boolean; loi?: string }> {
    setDangGui(true);
    setLoi(null);
    setBao(null);
    try {
      const res = await fetch(duongDan, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      return res.ok ? { ok: true } : { ok: false, loi: data.loi ?? 'Lỗi không xác định' };
    } catch {
      return { ok: false, loi: 'Không kết nối được, vui lòng thử lại' };
    } finally {
      setDangGui(false);
    }
  }

  async function xacNhan(e: React.FormEvent) {
    e.preventDefault();
    const kq = await goi('/api/otp/xac-nhan', { sdt, ma });
    if (kq.ok) onXong();
    else setLoi(kq.loi ?? null);
  }

  async function guiLai() {
    const kq = await goi('/api/otp/gui', { sdt });
    if (kq.ok) {
      setMa('');
      setBao('Đã gửi mã mới');
    } else setLoi(kq.loi ?? null);
  }

  return (
    <form onSubmit={xacNhan} className="mt-4 space-y-3">
      <p className="text-sm text-zinc-600">
        Mã xác nhận 6 số đã gửi tới <b>{sdt}</b>, hết hạn sau 5 phút.
      </p>
      <input
        value={ma}
        onChange={(e) => setMa(e.target.value.replace(/\D/g, '').slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="______"
        aria-label="Mã OTP"
        className="w-40 rounded-lg border border-zinc-300 px-3 py-2 text-center font-mono text-xl tracking-widest"
      />
      {loi && <p className="text-sm text-red-600">{loi}</p>}
      {bao && <p className="text-sm text-green-700">{bao}</p>}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={dangGui || ma.length !== 6}
          className="rounded-lg bg-brand px-4 py-2 font-semibold text-white disabled:opacity-50"
        >
          Xác nhận
        </button>
        <button type="button" onClick={guiLai} disabled={dangGui} className="text-sm underline disabled:opacity-50">
          Gửi lại mã
        </button>
      </div>
      {process.env.NODE_ENV !== 'production' && (
        <p className="text-xs text-zinc-400">
          Máy dev: SMS là giả, xem mã ở{' '}
          <Link href="/dev/sms" target="_blank" className="underline">
            /dev/sms
          </Link>
        </p>
      )}
    </form>
  );
}
