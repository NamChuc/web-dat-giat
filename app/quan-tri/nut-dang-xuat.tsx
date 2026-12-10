'use client';
// Nút Đăng xuất: gọi POST /api/dang-xuat rồi về trang đăng nhập. Em viết (tầng 3).
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function NutDangXuat() {
  const router = useRouter();
  const [dangGui, setDangGui] = useState(false);

  async function dangXuat() {
    setDangGui(true);
    await fetch('/api/dang-xuat', { method: 'POST' });
    router.replace('/dang-nhap');
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={dangXuat}
      disabled={dangGui}
      className="rounded border px-3 py-1 hover:bg-gray-100 disabled:opacity-50"
    >
      {dangGui ? 'Đang thoát…' : 'Đăng xuất'}
    </button>
  );
}
