'use client';
/**
 * Thanh menu trên cùng (bài 5b, tầng 3). Máy tính: hiện đủ liên kết. Điện thoại (< 640px): thu vào nút ☰ (ca G6).
 * aria-current="page" đánh dấu trang đang mở (trình đọc màn hình đọc được; chữ màu brand + gạch chân).
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import Logo from './logo';
import { anKhung } from './an-khung';

const LIEN_KET = [
  { href: '/#bang-gia', chu: 'Bảng giá' },
  { href: '/#cau-hoi', chu: 'Câu hỏi' },
  { href: '/don-cua-toi', chu: 'Đơn của tôi' },
];

export default function ThanhMenu() {
  const duongDan = usePathname();
  const [mo, setMo] = useState(false);
  if (anKhung(duongDan)) return null;

  const dangMo = (href: string) => href === duongDan;
  const lop = (href: string) =>
    `rounded-md px-3 py-2 text-sm font-medium ${dangMo(href) ? 'text-brand underline decoration-2 underline-offset-8' : 'text-zinc-600 hover:text-zinc-900'}`;

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
        <Link href="/" aria-label="giatmoi — về trang chủ" onClick={() => setMo(false)} className="inline-flex min-h-11 items-center">
          <Logo />
        </Link>

        <nav aria-label="Menu chính" className="hidden items-center gap-1 sm:flex">
          {LIEN_KET.map((l) => (
            <Link key={l.href} href={l.href} className={lop(l.href)} aria-current={dangMo(l.href) ? 'page' : undefined}>
              {l.chu}
            </Link>
          ))}
          <Link href="/dat-hang" className="nut-chinh ml-2">
            Đặt giặt ngay
          </Link>
        </nav>

        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-100 sm:hidden"
          aria-label={mo ? 'Đóng menu' : 'Mở menu'}
          aria-expanded={mo}
          aria-controls="menu-dien-thoai"
          onClick={() => setMo(!mo)}
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            {mo ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {mo && (
        <nav id="menu-dien-thoai" aria-label="Menu điện thoại" className="border-t border-zinc-200 bg-white px-4 py-3 sm:hidden">
          {LIEN_KET.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setMo(false)} className="flex min-h-11 items-center text-zinc-700">
              {l.chu}
            </Link>
          ))}
          <Link href="/dat-hang" onClick={() => setMo(false)} className="nut-chinh mt-2 w-full">
            Đặt giặt ngay
          </Link>
        </nav>
      )}
    </header>
  );
}
