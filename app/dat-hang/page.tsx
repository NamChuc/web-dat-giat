// app/dat-hang/page.tsx — trang "/dat-hang". Bài 1 chỉ để chỗ (nút "Đặt ngay" không bị lỗi 404); bài 2 làm form.
import Link from 'next/link';

export default function TrangDatHang() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-16">
      <h1 className="text-2xl font-bold">Đặt hàng</h1>
      <p className="mt-4 text-zinc-600">Form đặt hàng sẽ có ở bài 2.</p>
      <Link href="/" className="mt-6 inline-block text-brand underline">
        ← Về trang chủ
      </Link>
    </main>
  );
}
