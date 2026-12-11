/**
 * Nhãn trạng thái đơn có màu (bài 5b, ca G5). Dùng chung cho /don-cua-toi và /quan-tri.
 * Màu chỉ để nhìn nhanh — luôn kèm CHỮ (người mù màu vẫn đọc được).
 */
import { TEN_TRANG_THAI, type TrangThai } from '@/lib/trang-thai';

const MAU: Record<TrangThai, string> = {
  'cho-xac-thuc': 'bg-amber-50 text-amber-800 ring-amber-200',
  moi: 'bg-sky-50 text-sky-800 ring-sky-200',
  'da-nhan': 'bg-violet-50 text-violet-800 ring-violet-200',
  'dang-giat': 'bg-cyan-50 text-cyan-800 ring-cyan-200',
  'dang-giao': 'bg-indigo-50 text-indigo-800 ring-indigo-200',
  xong: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  huy: 'bg-zinc-100 text-zinc-600 ring-zinc-200',
};

export default function NhanTrangThai({ trangThai }: { trangThai: TrangThai }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${MAU[trangThai]}`}>
      {TEN_TRANG_THAI[trangThai]}
    </span>
  );
}
