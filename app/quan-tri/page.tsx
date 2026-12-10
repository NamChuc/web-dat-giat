/**
 * /quan-tri — trang quản trị (bài 4). PR B: chỉ chào + nút Đăng xuất. PR C mới thêm bảng đơn hàng.
 * Em viết (tầng 3), riêng dòng kiểm phiên gọi layNhanVien() của anh (b7).
 *
 * Vì sao có <Suspense>: app bật cacheComponents (next.config.ts) → phần nào đọc cookie phải nằm trong <Suspense>,
 * phần còn lại (tiêu đề) dựng sẵn từ lúc build, hiện ngay. Docs: node_modules/next/dist/docs/01-app/02-guides/
 * authentication-with-cache-components.md, Step 2.
 * KHÔNG dùng 'use cache: private' như ví dụ trong docs: nó nhớ người dùng ~5 phút ở trình duyệt
 * → xóa phiên trong Redis không đá ra ngay (ca Q6 trượt).
 */
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { layNhanVien } from '@/lib/xac-thuc';
import NutDangXuat from './nut-dang-xuat';

export default function TrangQuanTri() {
  return (
    <main className="mx-auto max-w-4xl p-6">
      <div className="flex items-center justify-between border-b pb-4">
        <h1 className="text-2xl font-bold">Quản trị giatmoi</h1>
        <Suspense fallback={<span className="text-sm text-gray-400">Đang kiểm tra phiên…</span>}>
          <KhuNhanVien />
        </Suspense>
      </div>
      <p className="mt-6 text-gray-600">Bảng đơn hàng sẽ có ở PR C.</p>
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
