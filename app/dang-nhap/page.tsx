'use client';
/**
 * /dang-nhap — form đăng nhập nhân viên (bài 4, PR B). Em viết (tầng 3).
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
    <main className="mx-auto mt-20 max-w-sm p-6">
      <h1 className="mb-6 text-2xl font-bold">Đăng nhập quản trị</h1>
      <form onSubmit={gui} className="space-y-4">
        <label className="block">
          <span className="text-sm">Tên đăng nhập</span>
          <input
            value={ten}
            onChange={(e) => setTen(e.target.value)}
            autoComplete="username"
            required
            className="mt-1 w-full rounded border px-3 py-2"
          />
        </label>
        <label className="block">
          <span className="text-sm">Mật khẩu</span>
          <input
            type="password"
            value={matKhau}
            onChange={(e) => setMatKhau(e.target.value)}
            autoComplete="current-password"
            required
            className="mt-1 w-full rounded border px-3 py-2"
          />
        </label>
        {loi && (
          <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">
            {loi}
          </p>
        )}
        <button
          type="submit"
          disabled={dangGui}
          className="w-full rounded bg-blue-600 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {dangGui ? 'Đang kiểm tra…' : 'Đăng nhập'}
        </button>
      </form>
    </main>
  );
}
