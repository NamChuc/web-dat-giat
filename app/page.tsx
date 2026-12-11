/**
 * app/page.tsx — TRANG CHỦ (địa chỉ "/"). Bài 5b làm lại giao diện (kiểu 1 "sạch – tin cậy").
 * 5 khối: banner · 3 lý do · bảng giá (id="bang-gia") · quy trình 4 bước · câu hỏi thường gặp (id="cau-hoi").
 * Menu và chân trang nằm ở app/layout.tsx (dùng chung mọi trang).
 *
 * Mọi con số giá đều lấy từ lib/bang-gia.ts và hiện qua ghiTien() → đổi giá chỉ sửa 1 file (ca G2).
 * Server Component: dựng sẵn ở máy chủ, không cần JavaScript để hiện. Câu hỏi dùng <details> (mở/đóng không cần JS).
 */
import Link from 'next/link';
import { BANG_GIA } from '@/lib/bang-gia';
import { ghiTien } from '@/lib/tien';

const GOI_NOI_BAT = 'tieu-chuan'; // gói gắn nhãn "Phổ biến"

const LY_DO = [
  { tieuDe: 'Nhanh nhất 2 giờ', moTa: 'Gói Ưu tiên giặt xong và giao lại trong 2 giờ.', icon: 'dong-ho' },
  { tieuDe: 'Giặt riêng từng đơn', moTa: 'Đồ của bạn không giặt chung với đơn khác.', icon: 'khien' },
  { tieuDe: 'Lấy và giao tận cửa', moTa: 'Chọn giờ nhận, giờ giao theo lịch của bạn, bước 15 phút.', icon: 'xe' },
] as const;

const QUY_TRINH = [
  { buoc: 'Đặt đơn', moTa: 'Chọn gói, khu vực và giờ lấy đồ trong 2 phút.' },
  { buoc: 'Lấy đồ', moTa: 'Nhân viên đến tận cửa, cân và báo số kg.' },
  { buoc: 'Giặt sấy', moTa: 'Giặt riêng từng đơn, sấy khô, gấp gọn.' },
  { buoc: 'Giao lại', moTa: 'Giao đúng giờ hẹn, thanh toán khi nhận.' },
];

const CAU_HOI = [
  { hoi: 'Tôi có cần tạo tài khoản không?', dap: 'Không. Đặt đơn xong bạn nhập mã OTP gửi về số điện thoại. Lần sau vào "Đơn của tôi", nhập lại số điện thoại và mã là xem được mọi đơn.' },
  { hoi: 'Tính tiền thế nào?', dap: `Theo số kg cân thực tế khi nhận đồ, tối thiểu ${BANG_GIA.donToiThieuKg} kg mỗi đơn, cộng phí giao theo khu vực. Giá ở bước đặt đơn là tạm tính.` },
  { hoi: 'Gói Ưu tiên 2 giờ giao ở đâu?', dap: `Chỉ khu vực Gần: ${BANG_GIA.phiGiao[0].khuVuc.join(', ')}.` },
  { hoi: 'Đồ trắng có giặt riêng không?', dap: `Có, chọn "Giặt riêng đồ trắng" khi đặt, cộng ${ghiTien(BANG_GIA.giatRiengDoTrang)} mỗi đơn.` },
  { hoi: 'Thanh toán bằng gì?', dap: 'Thanh toán khi nhận lại đồ đã giặt. Bản học này chưa có thanh toán online.' },
];

export default function TrangChu() {
  return (
    <main className="flex-1">
      {/* ── 1. BANNER ─────────────────────────────── */}
      <section className="bg-gradient-to-b from-brand-nhat to-white">
        <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-14 sm:py-20 lg:grid-cols-2">
          <div>
            <p className="inline-flex rounded-full bg-white px-3 py-1 text-sm font-medium text-brand ring-1 ring-brand-vien">
              Giặt sấy giao tận nơi · TP.HCM
            </p>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-zinc-900 sm:text-5xl">
              Quần áo sạch thơm, <span className="text-brand">không cần ra khỏi nhà</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-zinc-600">
              Đặt online trong 2 phút. Nhân viên tới lấy đồ, giặt riêng từng đơn và giao lại đúng giờ hẹn.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/dat-hang" className="nut-chinh px-7 text-base">
                Đặt giặt ngay
              </Link>
              <Link href="#bang-gia" className="nut-phu px-7 text-base">
                Xem bảng giá
              </Link>
            </div>
            <p className="mt-6 text-sm text-zinc-500">
              Từ <b className="text-zinc-900">{ghiTien(Math.min(...BANG_GIA.goi.map((g) => g.giaMotKg)))}/kg</b> · Mở cửa 7:00–22:00
            </p>
          </div>
          <HinhMayGiat />
        </div>
      </section>

      {/* ── 2. LÝ DO CHỌN ─────────────────────────── */}
      <section className="mx-auto max-w-5xl px-4 py-14">
        <ul className="grid gap-4 sm:grid-cols-3">
          {LY_DO.map((l) => (
            <li key={l.tieuDe} className="the">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-nhat text-brand">
                <BieuTuong ten={l.icon} />
              </span>
              <p className="mt-4 font-semibold text-zinc-900">{l.tieuDe}</p>
              <p className="mt-1 text-sm text-zinc-600">{l.moTa}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── 3. BẢNG GIÁ ──────────────────────────────── */}
      <section id="bang-gia" className="scroll-mt-20 bg-zinc-50 py-14">
        <div className="mx-auto max-w-5xl px-4">
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 className="text-3xl font-bold tracking-tight">Bảng giá</h2>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">giá thử</span>
          </div>
          <p className="mt-2 text-zinc-600">Tính theo kg, tối thiểu {BANG_GIA.donToiThieuKg} kg mỗi đơn.</p>

          {/* 1 cột trên điện thoại · 2 cột từ 640px · 4 cột từ 1024px */}
          <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {BANG_GIA.goi.map((goi) => {
              const noiBat = goi.ma === GOI_NOI_BAT;
              return (
                <li
                  key={goi.ma}
                  data-goi={goi.ma}
                  className={`relative flex flex-col rounded-2xl bg-white p-6 shadow-sm ${noiBat ? 'ring-2 ring-brand' : 'ring-1 ring-zinc-200'}`}
                >
                  {noiBat && (
                    <span className="absolute -top-3 left-6 rounded-full bg-brand px-3 py-0.5 text-xs font-semibold text-white">
                      Phổ biến
                    </span>
                  )}
                  <p className="text-lg font-semibold text-zinc-900">{goi.ten}</p>
                  <p className="text-sm text-zinc-500">Xong trong {goi.soGio} giờ</p>
                  <p className="mt-5 text-3xl font-bold tracking-tight text-brand">
                    {ghiTien(goi.giaMotKg)}
                    <span className="text-base font-normal text-zinc-500">/kg</span>
                  </p>
                  <Link href="/dat-hang" className={`mt-6 ${noiBat ? 'nut-chinh' : 'nut-phu'}`}>
                    Chọn gói này
                  </Link>
                </li>
              );
            })}
          </ul>

          <dl className="mt-8 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-white p-4 ring-1 ring-zinc-200">
              <dt className="text-sm text-zinc-500">Giặt riêng đồ trắng</dt>
              <dd className="mt-1 font-semibold text-zinc-900">+{ghiTien(BANG_GIA.giatRiengDoTrang)} / đơn</dd>
            </div>
            {BANG_GIA.phiGiao.map((muc) => (
              <div key={muc.ten} className="rounded-xl bg-white p-4 ring-1 ring-zinc-200">
                <dt className="text-sm text-zinc-500">
                  Phí giao khu <b className="text-zinc-700">{muc.ten}</b>
                </dt>
                <dd className="mt-1 font-semibold text-zinc-900">{ghiTien(muc.phi)} / lượt</dd>
                <dd className="mt-1 text-xs text-zinc-500">{muc.khuVuc.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── 4. QUY TRÌNH ─────────────────────────────── */}
      <section className="mx-auto max-w-5xl px-4 py-14">
        <h2 className="text-3xl font-bold tracking-tight">Quy trình 4 bước</h2>
        <ol className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-4">
          {QUY_TRINH.map((b, i) => (
            <li key={b.buoc}>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand text-lg font-bold text-white">
                {i + 1}
              </span>
              <p className="mt-3 font-semibold text-zinc-900">{b.buoc}</p>
              <p className="mt-1 text-sm text-zinc-600">{b.moTa}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ── 5. CÂU HỎI THƯỜNG GẶP ────────────────────── */}
      <section id="cau-hoi" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-14">
        <h2 className="text-3xl font-bold tracking-tight">Câu hỏi thường gặp</h2>
        <div className="mt-6 divide-y divide-zinc-200 rounded-2xl ring-1 ring-zinc-200">
          {CAU_HOI.map((c) => (
            <details key={c.hoi} className="group px-5">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 font-medium text-zinc-900">
                {c.hoi}
                <span className="text-brand transition group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="pb-5 text-zinc-600">{c.dap}</p>
            </details>
          ))}
        </div>
        <div className="mt-10 rounded-2xl bg-brand px-6 py-8 text-center text-white">
          <p className="text-xl font-semibold">Sẵn sàng có quần áo sạch?</p>
          <Link href="/dat-hang" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-white px-6 font-semibold text-brand hover:bg-brand-nhat">
            Đặt giặt ngay
          </Link>
        </div>
      </section>
    </main>
  );
}

/** Hình minh họa máy giặt (SVG tự vẽ). Chỉ hiện từ 1024px (điện thoại: chiếm chỗ, đẩy nội dung xuống). Ẩn với trình đọc màn hình. */
function HinhMayGiat() {
  return (
    <div className="mx-auto hidden w-full max-w-sm lg:block" aria-hidden="true">
      <svg viewBox="0 0 320 320" className="w-full drop-shadow-xl">
        <rect x="40" y="20" width="240" height="280" rx="28" fill="#fff" stroke="#a5f3fc" strokeWidth="4" />
        <rect x="40" y="20" width="240" height="56" rx="28" fill="#ecfeff" />
        <circle cx="80" cy="48" r="9" fill="#0e7490" />
        <circle cx="110" cy="48" r="9" fill="#a5f3fc" />
        <rect x="190" y="40" width="64" height="16" rx="8" fill="#a5f3fc" />
        <circle cx="160" cy="185" r="86" fill="#ecfeff" stroke="#0e7490" strokeWidth="8" />
        <path d="M86 196c24-18 50 16 74 0s50-18 74 0v14a74 74 0 0 1-148 0Z" fill="#67e8f9" opacity=".7" />
        <circle cx="132" cy="160" r="10" fill="#fff" opacity=".9" />
        <circle cx="186" cy="146" r="6" fill="#fff" opacity=".9" />
        <circle cx="168" cy="178" r="4" fill="#fff" opacity=".9" />
      </svg>
    </div>
  );
}

function BieuTuong({ ten }: { ten: (typeof LY_DO)[number]['icon'] }) {
  const net = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true" {...net}>
      {ten === 'dong-ho' && (<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>)}
      {ten === 'khien' && (<><path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6Z" /><path d="m9 12 2 2 4-4" /></>)}
      {ten === 'xe' && (<><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="17" r="2" /><circle cx="17" cy="17" r="2" /></>)}
    </svg>
  );
}
