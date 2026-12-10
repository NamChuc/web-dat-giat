/**
 * /dev/sms — hộp thư SMS GIẢ cho máy dev (bài 5). Tầng 3.
 * Bản chạy thật (npm run build && npm start → NODE_ENV=production) trả 404 (ca O13): ai vào cũng không đọc được mã của khách.
 * Đọc Redis nên phải nằm trong <Suspense> + connection() (app bật cacheComponents, xem app/quan-tri/page.tsx).
 */
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { docSmsGia } from '@/lib/sms-gia';

export default function TrangSmsGia() {
  if (process.env.NODE_ENV === 'production') notFound();
  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-xl font-bold">SMS giả (chỉ máy dev)</h1>
      <p className="mt-1 text-sm text-zinc-500">20 tin gần nhất, mới nhất trên cùng. Tải lại trang để xem tin mới.</p>
      <Suspense fallback={<p className="mt-4 text-zinc-400">Đang đọc…</p>}>
        <DanhSachTin />
      </Suspense>
    </main>
  );
}

async function DanhSachTin() {
  await connection(); // đọc lúc có người mở trang, không dựng sẵn lúc build
  let ds;
  try {
    ds = await docSmsGia();
  } catch {
    return <p className="mt-4 text-red-600">Không đọc được Redis — đã chạy `docker compose up -d` chưa?</p>;
  }
  if (ds.length === 0) return <p className="mt-4 text-zinc-500">Chưa có tin nào.</p>;
  return (
    <ul className="mt-4 divide-y rounded border">
      {ds.map((t) => (
        <li key={t.luc + t.sdt} className="p-3 text-sm" data-sdt={t.sdt}>
          <div className="text-zinc-500">
            {new Date(t.luc).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} → <b>{t.sdt}</b>
          </div>
          <div className="mt-1 font-mono">{t.noiDung}</div>
        </li>
      ))}
    </ul>
  );
}
