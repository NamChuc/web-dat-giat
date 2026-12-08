'use client';
/**
 * app/dat-hang/chon-moc.tsx — Ô CHỌN NGÀY + GIỜ cho bước 3 (thay ô datetime-local: trình duyệt không tự làm tròn 15 phút).
 * Giá trị vào/ra vẫn dạng "2026-12-09T09:15" như datetime-local cũ → page.tsx, kiemGio và API không phải sửa.
 * Chỉ vẽ; danh sách ngày/giờ tính ở lib/moc-gio.ts.
 */
import { cacGio, cacNgay } from '@/lib/moc-gio';

type Props = {
  nhan: string; // chữ hiện trên ô, vd "Giờ nhận đồ"
  giaTri: string; // "YYYY-MM-DDTHH:mm", hoặc "" khi chưa chọn
  doi: (giaTri: string) => void;
  soNgay: number; // cho chọn hôm nay + soNgay ngày tới
  bayGio: Date;
};

export function ChonMoc({ nhan, giaTri, doi, soNgay, bayGio }: Props) {
  const ngay = giaTri.slice(0, 10);
  const gio = giaTri.slice(11, 16);
  const dsGio = ngay ? cacGio(ngay, bayGio) : [];
  const o = 'mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2';

  return (
    <fieldset className="block">
      <legend>{nhan}</legend>
      <div className="grid grid-cols-2 gap-3">
        <select aria-label={`${nhan} — ngày`} value={ngay} onChange={(e) => doi(`${e.target.value}T${ngay}`)}  className={o}>
          <option value="">— Ngày —</option>
          {cacNgay(bayGio, soNgay).map((d) => (
            <option key={d.khoa} value={d.khoa}>
              {d.nhan}
            </option>
          ))}
        </select>
        <select
          aria-label={`${nhan} — giờ`}
          value={gio}
          onChange={(e) => doi(`${ngay}T${e.target.value}`)}
          disabled={!ngay || dsGio.length === 0}
          className={o}
        >
          <option value="">— Giờ —</option>
          {dsGio.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </div>
      {ngay && dsGio.length === 0 && <p className="mt-1 text-sm text-zinc-500">Hôm nay đã hết giờ nhận, vui lòng chọn ngày khác.</p>}
    </fieldset>
  );
}
