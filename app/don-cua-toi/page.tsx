'use client';
/**
 * /don-cua-toi — khách tra đơn bằng SĐT + OTP, không cần tài khoản (bài 5). Tầng 3.
 * Mở trang: thử GET /api/khach/don — còn cookie phien-khach (30 phút) thì hiện luôn danh sách;
 * 401 → bước nhập SĐT → gửi mã → nhập mã → danh sách (ca O8, O11). API do anh viết ở PR B.
 */
import { useEffect, useState } from 'react';
import ONhapOtp from '../o-nhap-otp';
import { chuanHoaSdt } from '@/lib/sdt';
import { ghiTien } from '@/lib/tien';
import { TEN_TRANG_THAI } from '@/lib/trang-thai';
import type { DanhSachDonKhach } from '@/lib/don-khach';

type Buoc = 'dang-kiem' | 'sdt' | 'ma' | 'danh-sach';

const ghiGio = (s: string) =>
  new Date(s).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' });

export default function TrangDonCuaToi() {
  const [buoc, setBuoc] = useState<Buoc>('dang-kiem');
  const [oSdt, setOSdt] = useState('');
  const [sdt, setSdt] = useState(''); // E.164 sau khi chuẩn hóa
  const [ds, setDs] = useState<DanhSachDonKhach | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const [dangGui, setDangGui] = useState(false);

  async function taiDon(): Promise<void> {
    const res = await fetch('/api/khach/don').catch(() => null);
    if (res?.ok) {
      setDs(await res.json());
      setBuoc('danh-sach');
    } else {
      setBuoc('sdt'); // 401 / lỗi mạng → bắt đầu từ SĐT
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc API 1 lần lúc mở trang
    void taiDon();
  }, []);

  async function guiMa(e: React.FormEvent) {
    e.preventDefault();
    const e164 = chuanHoaSdt(oSdt);
    if (!e164) {
      setLoi('SĐT di động Việt Nam không đúng');
      return;
    }
    setDangGui(true);
    setLoi(null);
    const res = await fetch('/api/otp/gui', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sdt: e164 }),
    }).catch(() => null);
    setDangGui(false);
    if (res?.ok) {
      setSdt(e164);
      setBuoc('ma');
    } else {
      setLoi((await res?.json().catch(() => null))?.loi ?? 'Không gửi được mã, thử lại sau');
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
      <h1 className="text-2xl font-bold">Đơn của tôi</h1>

      {buoc === 'dang-kiem' && <p className="mt-4 text-zinc-400">Đang tải…</p>}

      {buoc === 'sdt' && (
        <form onSubmit={guiMa} className="mt-4 space-y-3">
          <label className="block text-sm">
            SĐT đã dùng khi đặt
            <input
              value={oSdt}
              onChange={(e) => setOSdt(e.target.value)}
              inputMode="tel"
              placeholder="0901 234 567"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2"
            />
          </label>
          {loi && <p className="text-sm text-red-600">{loi}</p>}
          <button disabled={dangGui} className="rounded-lg bg-brand px-4 py-2 font-semibold text-white disabled:opacity-50">
            Gửi mã xác nhận
          </button>
        </form>
      )}

      {buoc === 'ma' && <ONhapOtp sdt={sdt} onXong={taiDon} />}

      {buoc === 'danh-sach' && ds && (
        <section className="mt-4">
          <p className="text-sm text-zinc-600">
            SĐT <b>{ds.sdt}</b> · {ds.don.length} đơn
          </p>
          {ds.don.length === 0 ? (
            <p className="mt-4 text-zinc-500">Chưa có đơn nào.</p>
          ) : (
            <ul className="mt-4 divide-y rounded-lg border">
              {ds.don.map((d) => (
                <li key={d.maDon} className="p-4" data-ma-don={d.maDon} data-trang-thai={d.trangThai}>
                  <div className="flex justify-between">
                    <b className="font-mono">{d.maDon}</b>
                    <span className="rounded-full bg-zinc-100 px-2 text-sm">{TEN_TRANG_THAI[d.trangThai]}</span>
                  </div>
                  <div className="mt-1 text-sm text-zinc-600">
                    Đặt {ghiGio(d.taoLuc)} · {d.maGoi} · {d.kgTinh} kg · {ghiTien(d.tong)}
                  </div>
                  <div className="text-sm text-zinc-600">
                    Nhận {ghiGio(d.gioNhan)} · Giao {ghiGio(d.gioGiao)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
