'use client';
// Nút đổi trạng thái 1 đơn: gọi PATCH /api/quan-tri/don-hang/<id> rồi tải lại bảng. Em viết (tầng 3).
// Nút chỉ là tiện cho nhân viên — LUẬT thật nằm ở API (ai gọi thẳng API bằng curl cũng bị chặn, ca Q9).
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { TEN_TRANG_THAI, type TrangThai } from '@/lib/trang-thai';

export default function NutDoiTrangThai({ id, den }: { id: number; den: TrangThai }) {
  const router = useRouter();
  const [dangGui, setDangGui] = useState(false);
  const [loi, setLoi] = useState('');

  async function bam() {
    if (den === 'huy' && !window.confirm('Hủy đơn này? Đã hủy thì không mở lại được.')) return;
    setDangGui(true);
    setLoi('');
    const res = await fetch(`/api/quan-tri/don-hang/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trangThai: den }),
    });
    if (res.status === 401) {
      router.replace('/dang-nhap');
      return;
    }
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setLoi(body.loi ?? 'Không đổi được');
    }
    setDangGui(false);
    router.refresh(); // vẽ lại bảng từ DB (cả khi lỗi 409: thấy trạng thái người kia vừa đổi)
  }

  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        onClick={bam}
        disabled={dangGui}
        data-doi-sang={den}
        className={`rounded border px-2 py-0.5 text-xs disabled:opacity-50 ${
          den === 'huy' ? 'border-red-300 text-red-700 hover:bg-red-50' : 'hover:bg-gray-100'
        }`}
      >
        {dangGui ? '…' : `→ ${TEN_TRANG_THAI[den]}`}
      </button>
      {loi && <span className="text-xs text-red-600">{loi}</span>}
    </span>
  );
}
