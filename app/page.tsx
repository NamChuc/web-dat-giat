/**
 * app/page.tsx — TRANG CHỦ (địa chỉ "/").
 * 4 khối: đầu trang · bảng giá · quy trình · chân trang.
 *
 * Mọi con số giá đều lấy từ lib/bang-gia.ts và hiện qua ghiTien() → đổi giá chỉ sửa 1 file.
 * Đây là "Server Component" (mặc định của Next.js): trang được dựng sẵn ở máy chủ,
 * gửi về trình duyệt dạng HTML, không cần JavaScript để hiện.
 */
import Link from 'next/link';
import { BANG_GIA } from '@/lib/bang-gia';
import { ghiTien } from '@/lib/tien';

const QUY_TRINH = [
  { buoc: 'Đặt đơn', moTa: 'Chọn gói, địa chỉ và giờ lấy đồ trong 2 phút.' },
  { buoc: 'Lấy đồ', moTa: 'Nhân viên đến tận cửa, cân và báo số kg.' },
  { buoc: 'Giặt sấy', moTa: 'Giặt riêng từng đơn, sấy khô, gấp gọn.' },
  { buoc: 'Giao lại', moTa: 'Giao đúng giờ hẹn, thanh toán khi nhận.' },
];

export default function TrangChu() {
  return (
    <>
      {/* ── 1. ĐẦU TRANG ─────────────────────────────── */}
      <header className="bg-brand-nhat">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:py-20">
          <p className="text-2xl font-bold text-brand">giatmoi</p>
          <h1 className="mt-6 text-3xl font-bold leading-tight sm:text-5xl">
            Giặt sấy giao tận nơi tại TP.HCM
          </h1>
          <p className="mt-4 max-w-xl text-lg text-zinc-600">
            Đặt online, nhân viên tới lấy đồ, giặt xong giao lại đúng giờ. Nhanh nhất 2 giờ.
          </p>
          <Link
            href="/dat-hang"
            className="mt-8 inline-block rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:opacity-90"
          >
            Đặt ngay
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4">
        {/* ── 2. BẢNG GIÁ ──────────────────────────────── */}
        <section className="py-12">
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 className="text-2xl font-bold">Bảng giá</h2>
            <span className="rounded bg-amber-100 px-2 py-0.5 text-sm text-amber-800">giá thử</span>
          </div>

          {/* 1 cột trên điện thoại · 2 cột từ màn vừa (sm: ≥ 640px) · 4 cột từ màn rộng (lg: ≥ 1024px) */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {BANG_GIA.goi.map((goi) => (
              <div key={goi.ma} className="rounded-xl border border-zinc-200 p-5">
                <p className="text-lg font-semibold">{goi.ten}</p>
                <p className="text-sm text-zinc-500">Xong trong {goi.soGio} giờ</p>
                <p className="mt-4 text-2xl font-bold text-brand">
                  {ghiTien(goi.giaMotKg)}
                  <span className="text-base font-normal text-zinc-500">/kg</span>
                </p>
              </div>
            ))}
          </div>

          <ul className="mt-6 space-y-2 text-zinc-700">
            <li>
              Giặt riêng đồ trắng: <b>+{ghiTien(BANG_GIA.giatRiengDoTrang)}</b> mỗi đơn
            </li>
            {BANG_GIA.phiGiao.map((muc) => (
              <li key={muc.ten}>
                Phí giao khu vực <b>{muc.ten}</b> ({muc.khuVuc.join(', ')}): <b>{ghiTien(muc.phi)}</b>
              </li>
            ))}
            <li>
              Đơn tối thiểu: <b>{BANG_GIA.donToiThieuKg} kg</b>
            </li>
          </ul>
        </section>

        {/* ── 3. QUY TRÌNH ─────────────────────────────── */}
        <section className="border-t border-zinc-200 py-12">
          <h2 className="text-2xl font-bold">Quy trình 4 bước</h2>
          <ol className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
            {QUY_TRINH.map((b, i) => (
              <li key={b.buoc} className="rounded-xl bg-zinc-50 p-5">
                <p className="text-sm font-semibold text-brand">Bước {i + 1}</p>
                <p className="mt-1 font-semibold">{b.buoc}</p>
                <p className="mt-2 text-sm text-zinc-600">{b.moTa}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      {/* ── 4. CHÂN TRANG ────────────────────────────── */}
      <footer className="border-t border-zinc-200 bg-zinc-50">
        <div className="mx-auto max-w-5xl px-4 py-8 text-sm text-zinc-600">
          <p className="font-semibold text-zinc-900">giatmoi</p>
          <p className="mt-1">Điện thoại: 0900 000 000 · Mở cửa 7:00–22:00</p>
          <p className="mt-1">Bản học, số liệu và liên hệ là dữ liệu thử.</p>
        </div>
      </footer>
    </>
  );
}
