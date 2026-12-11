'use client';
/**
 * /don-cua-toi — khách tra đơn bằng SĐT + OTP, không cần tài khoản (bài 5). Tầng 3.
 * Mở trang: thử GET /api/khach/don — còn cookie phien-khach (30 phút) thì hiện luôn danh sách;
 * 401 → bước nhập SĐT → gửi mã → nhập mã → danh sách (ca O8, O11). API do anh viết ở PR B.
 * Bài 5b: giao diện thẻ, nhãn trạng thái có màu (G5), nút "Thoát / đổi SĐT" → POST /api/khach/dang-xuat (G4).
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import ONhapOtp from '../o-nhap-otp';
import NhanTrangThai from '../nhan-trang-thai';
import { BANG_GIA } from '@/lib/bang-gia';
import { chuanHoaSdt } from '@/lib/sdt';
import { ghiTien } from '@/lib/tien';
import type { DanhSachDonKhach } from '@/lib/don-khach';

type Buoc = 'dang-kiem' | 'sdt' | 'ma' | 'danh-sach';

const ghiGio = (s: string) =>
  new Date(s).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' });
const tenGoi = (ma: string) => BANG_GIA.goi.find((g) => g.ma === ma)?.ten ?? ma;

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

  /** G4: xóa phiên (Redis + cookie) rồi quay về bước nhập SĐT */
  async function thoat() {
    setDangGui(true);
    const res = await fetch('/api/khach/dang-xuat', { method: 'POST' }).catch(() => null);
    setDangGui(false);
    if (!res?.ok) {
      setLoi('Chưa thoát được, thử lại sau');
      return;
    }
    setDs(null);
    setOSdt('');
    setLoi(null);
    setBuoc('sdt');
  }

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Đơn của tôi</h1>

      {buoc === 'dang-kiem' && (
        <div className="mt-6 space-y-3" aria-label="Đang tải">
          <div className="h-24 animate-pulse rounded-2xl bg-zinc-100" />
          <div className="h-24 animate-pulse rounded-2xl bg-zinc-100" />
        </div>
      )}

      {buoc === 'sdt' && (
        <div className="the mt-6 p-6 sm:p-8">
          <p className="text-zinc-600">Nhập số điện thoại bạn dùng khi đặt, chúng tôi gửi mã xác nhận để xem đơn. Không cần tài khoản.</p>
          <form onSubmit={guiMa} className="mt-5 space-y-4">
            <label className="block text-sm font-medium text-zinc-700">
              Số điện thoại
              <input
                value={oSdt}
                onChange={(e) => setOSdt(e.target.value)}
                inputMode="tel"
                autoComplete="tel"
                placeholder="0901 234 567"
                className="o-nhap"
              />
            </label>
            {loi && <p role="alert" className="text-sm text-red-600">{loi}</p>}
            <button disabled={dangGui} className="nut-chinh w-full sm:w-auto">
              {dangGui ? 'Đang gửi…' : 'Gửi mã xác nhận'}
            </button>
          </form>
        </div>
      )}

      {buoc === 'ma' && (
        <div className="the mt-6 p-6 sm:p-8">
          <ONhapOtp sdt={sdt} onXong={taiDon} />
        </div>
      )}

      {buoc === 'danh-sach' && ds && (
        <section className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-zinc-600">
              SĐT <b className="text-zinc-900">{ds.sdt}</b> · {ds.don.length} đơn
            </p>
            <button type="button" onClick={thoat} disabled={dangGui} className="nut-phu text-sm">
              Thoát / đổi SĐT
            </button>
          </div>
          {loi && <p role="alert" className="mt-2 text-sm text-red-600">{loi}</p>}
          {ds.don.length === 0 ? (
            <div className="the mt-4 text-center">
              <p className="text-zinc-600">Chưa có đơn nào.</p>
              <Link href="/dat-hang" className="nut-chinh mt-4">Đặt giặt ngay</Link>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {ds.don.map((d) => (
                <li key={d.maDon} className="the" data-ma-don={d.maDon} data-trang-thai={d.trangThai}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono font-semibold text-zinc-900">{d.maDon}</p>
                      <p className="text-sm text-zinc-500">Đặt {ghiGio(d.taoLuc)}</p>
                    </div>
                    <NhanTrangThai trangThai={d.trangThai} />
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
                    <div><dt className="text-zinc-500">Gói</dt><dd className="font-medium">{tenGoi(d.maGoi)}</dd></div>
                    <div><dt className="text-zinc-500">Số kg</dt><dd className="font-medium">{d.kgTinh} kg</dd></div>
                    <div><dt className="text-zinc-500">Nhận đồ</dt><dd className="font-medium">{ghiGio(d.gioNhan)}</dd></div>
                    <div><dt className="text-zinc-500">Giao lại</dt><dd className="font-medium">{ghiGio(d.gioGiao)}</dd></div>
                  </dl>
                  <p className="mt-4 flex items-baseline justify-between border-t border-zinc-100 pt-3 text-sm">
                    <span className="text-zinc-500">Tạm tính</span>
                    <span className="text-lg font-bold text-brand">{ghiTien(d.tong)}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
