'use client';
/** Chân trang chung (bài 5b). Ẩn ở /quan-tri và /dev giống thanh menu. */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Logo from './logo';
import { anKhung } from './an-khung';

export default function ChanTrang() {
  if (anKhung(usePathname())) return null;
  return (
    <footer className="mt-16 border-t border-zinc-200 bg-zinc-50">
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 text-sm text-zinc-600 sm:grid-cols-3">
        <div>
          <Logo />
          <p className="mt-3">Giặt sấy giao tận nơi tại TP.HCM.</p>
        </div>
        <div>
          <p className="font-semibold text-zinc-900">Liên hệ</p>
          <p className="mt-2">Điện thoại: 0900 000 000</p>
          <p>Mở cửa 7:00–22:00 mỗi ngày</p>
        </div>
        <div>
          <p className="font-semibold text-zinc-900">Liên kết</p>
          <ul className="mt-2 space-y-1">
            <li><Link href="/dat-hang" className="inline-flex min-h-11 items-center hover:text-brand sm:min-h-0">Đặt giặt</Link></li>
            <li><Link href="/don-cua-toi" className="inline-flex min-h-11 items-center hover:text-brand sm:min-h-0">Đơn của tôi</Link></li>
            <li><Link href="/dang-nhap" className="inline-flex min-h-11 items-center hover:text-brand sm:min-h-0">Nhân viên đăng nhập</Link></li>
          </ul>
        </div>
      </div>
      <p className="border-t border-zinc-200 py-4 text-center text-xs text-zinc-500">
        Bản học — giá, số điện thoại và địa chỉ là dữ liệu thử.
      </p>
    </footer>
  );
}
