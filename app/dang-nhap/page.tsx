'use client';
/**
 * /dang-nhap — form đăng nhập nhân viên (bài 4, PR B). Em viết (tầng 3). Bài 5b: đổi giao diện cùng kiểu trang khách.
 * Gửi POST /api/dang-nhap; đúng → sang /quan-tri; sai → hiện câu lỗi máy chủ trả về.
 */
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

export default function TrangDangNhap() {
  const router = useRouter();
  const [ten, setTen] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [loi, setLoi] = useState('');
  const [dangGui, setDangGui] = useState(false);

  async function gui(e: FormEvent) {
    e.preventDefault();
    setLoi('');
    setDangGui(true);
    try {
      const res = await fetch('/api/dang-nhap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenDangNhap: ten, matKhau }),
      });
      if (res.ok) {
        router.replace('/quan-tri');
        router.refresh();
        return;
      }
      const data = await res.json().catch(() => ({}));
      setLoi(data.loi ?? `Lỗi ${res.status}`);
    } catch {
      setLoi('Không kết nối được máy chủ');
    } finally {
      setDangGui(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-16">
      <div className="the w-full max-w-sm p-6 sm:p-8">
        <p className="text-sm font-semibold text-brand">Dành cho nhân viên</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Đăng nhập quản trị</h1>
        <form onSubmit={gui} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-zinc-700">
            Tên đăng nhập
            <input
              value={ten}
              onChange={(e) => setTen(e.target.value)}
              autoComplete="username"
              required
              className="o-nhap"
            />
          </label>
          <label className="block text-sm font-medium text-zinc-700">
            Mật khẩu
            <input
              type="password"
              value={matKhau}
              onChange={(e) => setMatKhau(e.target.value)}
              autoComplete="current-password"
              required
              className="o-nhap"
            />
          </label>
          {loi && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
              {loi}
            </p>
          )}
          <button type="submit" disabled={dangGui} className="nut-chinh w-full">
            {dangGui ? 'Đang kiểm tra…' : 'Đăng nhập'}
          </button>
        </form>
      </div>
    </main>
  );
}
