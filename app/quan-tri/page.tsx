/**
 * /quan-tri — trang quản trị (bài 4). PR B: chào + nút Đăng xuất. PR C: bảng đơn + lọc + nút đổi trạng thái.
 * Em viết (tầng 3), riêng dòng kiểm phiên gọi layNhanVien() của anh (b7).
 *
 * Vì sao có <Suspense>: app bật cacheComponents (next.config.ts) → phần nào đọc cookie / searchParams phải nằm trong
 * <Suspense>, phần còn lại (tiêu đề) dựng sẵn từ lúc build, hiện ngay. Docs: node_modules/next/dist/docs/01-app/02-guides/
 * authentication-with-cache-components.md, Step 2.
 * KHÔNG dùng 'use cache: private' như ví dụ trong docs: nó nhớ người dùng ~5 phút ở trình duyệt
 * → xóa phiên trong Redis không đá ra ngay (ca Q6 trượt).
 *
 * BangDon TỰ kiểm phiên lần nữa (không dựa vào KhuNhanVien): 2 khối <Suspense> chạy độc lập, nếu chỉ KhuNhanVien kiểm
 * thì bảng đơn (có SĐT khách) vẫn có thể được gửi xuống trước khi lệnh chuyển trang chạy. layNhanVien() có cache()
 * nên gọi 2 lần vẫn chỉ tra Redis 1 lần.
 */
import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { layNhanVien } from '@/lib/xac-thuc';
import { layDanhSachDon, maDon, SO_DON_TOI_DA } from '@/lib/don-quan-tri';
import { buocTiep, laTrangThai, TEN_TRANG_THAI, TRANG_THAI_QUAN_TRI } from '@/lib/trang-thai';
import { ghiTien } from '@/lib/tien';
import NutDangXuat from './nut-dang-xuat';
import NutDoiTrangThai from './nut-doi-trang-thai';
import NhanTrangThai from '../nhan-trang-thai';
import Logo from '../khung/logo';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function TrangQuanTri({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
        <div className="flex items-center gap-3">
          <Logo />
          <h1 className="text-lg font-semibold text-zinc-500">Quản trị</h1>
        </div>
        <Suspense fallback={<span className="text-sm text-gray-400">Đang kiểm tra phiên…</span>}>
          <KhuNhanVien />
        </Suspense>
      </div>
      <Suspense fallback={<p className="mt-6 text-gray-400">Đang tải đơn…</p>}>
        <BangDon searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function KhuNhanVien() {
  const nv = await layNhanVien();
  if (!nv) redirect('/dang-nhap'); // cookie còn mà Redis không còn phiên (ca Q6) cũng rơi vào đây
  return (
    <div className="flex items-center gap-3 text-sm">
      <span>
        Xin chào, <b data-ten-nv>{nv.tenDangNhap}</b>
      </span>
      <NutDangXuat />
    </div>
  );
}

const GIO_VN = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

async function BangDon({ searchParams }: { searchParams: SearchParams }) {
  if (!(await layNhanVien())) redirect('/dang-nhap');

  const giaTri = (await searchParams)['trang-thai'];
  const loc = laTrangThai(giaTri) ? giaTri : undefined; // ?trang-thai=rac → coi như không lọc
  const ds = await layDanhSachDon(loc);

  return (
    <section className="mt-6">
      <nav className="mb-4 flex flex-wrap gap-2 text-sm" aria-label="Lọc theo trạng thái">
        <OLoc href="/quan-tri" chon={!loc} chu="Tất cả" />
        {TRANG_THAI_QUAN_TRI.map((t) => (
          <OLoc key={t} href={`/quan-tri?trang-thai=${t}`} chon={loc === t} chu={TEN_TRANG_THAI[t]} />
        ))}
      </nav>

      {ds.length === 0 ? (
        <p className="text-gray-500">Không có đơn nào{loc ? ` ở trạng thái "${TEN_TRANG_THAI[loc]}"` : ''}.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl ring-1 ring-zinc-200">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-zinc-50">
            <tr className="border-b border-zinc-200 text-left text-zinc-500">
              <th className="py-3 pl-4 pr-3">Mã đơn</th>
              <th className="pr-3">Đặt lúc</th>
              <th className="pr-3">Gói · kg</th>
              <th className="pr-3">Khu vực</th>
              <th className="pr-3">SĐT</th>
              <th className="pr-3">Nhận đồ</th>
              <th className="pr-3 text-right">Tổng</th>
              <th className="pr-3">Trạng thái</th>
              <th>Đổi sang</th>
            </tr>
          </thead>
          <tbody>
            {ds.map((d) => (
              <tr key={d.id} className="border-b border-zinc-100 align-top hover:bg-zinc-50" data-ma-don={maDon(d.id)} data-trang-thai={d.trangThai}>
                <td className="py-3 pl-4 pr-3 font-mono">{maDon(d.id)}</td>
                <td className="pr-3">{GIO_VN.format(d.taoLuc)}</td>
                <td className="pr-3">
                  {d.maGoi} · {d.kgTinh}
                </td>
                <td className="pr-3">{d.khuVuc}</td>
                <td className="pr-3 font-mono">{d.sdt}</td>
                <td className="pr-3">{GIO_VN.format(d.gioNhan)}</td>
                <td className="pr-3 text-right">{ghiTien(d.tong)}</td>
                <td className="py-3 pr-3"><NhanTrangThai trangThai={d.trangThai} /></td>
                <td className="flex flex-wrap gap-1 py-2">
                  {buocTiep(d.trangThai).map((den) => (
                    <NutDoiTrangThai key={den} id={d.id} den={den} />
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
      {ds.length === SO_DON_TOI_DA && (
        <p className="mt-2 text-xs text-gray-500">Chỉ hiện {SO_DON_TOI_DA} đơn — chưa có phân trang.</p>
      )}
    </section>
  );
}

function OLoc({ href, chon, chu }: { href: string; chon: boolean; chu: string }) {
  return (
    <Link
      href={href}
      aria-current={chon ? 'page' : undefined}
      className={`rounded-full border px-3 py-1.5 ${chon ? 'border-brand bg-brand text-white' : 'border-zinc-200 text-zinc-600 hover:bg-zinc-100'}`}
    >
      {chu}
    </Link>
  );
}
