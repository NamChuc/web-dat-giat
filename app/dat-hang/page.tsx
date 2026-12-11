'use client';
/**
 * app/dat-hang/page.tsx — FORM ĐẶT HÀNG 4 BƯỚC (bài 2). Địa chỉ "/dat-hang".
 * Bước 1 gói + kg · Bước 2 khu vực · Bước 3 giờ nhận/giao · Bước 4 SĐT + ghi chú → Đặt ngay
 * → (bài 5) nhập mã OTP gửi về SĐT → bảng tóm tắt. Đơn chưa nhập mã = cho-xac-thuc, nhân viên chưa thấy.
 *
 * "use client": trang chạy trong TRÌNH DUYỆT (cần nhớ khách đang chọn gì = state).
 * Mọi phép tính/kiểm tra nằm ở lib/tam-tinh.ts; file này chỉ vẽ và gọi hàm. Đặt ngay → POST /api/don-hang.
 * Đơn điền dở lưu trong localStorage (khóa "don-dang-dien"), vào lại trang hỏi Tiếp tục / Đặt mới.
 * Giao diện bài 5b: thanh tiến trình, thẻ gói, khung Tạm tính dính (máy tính: bên phải · điện thoại: thanh đáy).
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import ONhapOtp from '../o-nhap-otp';
import { BANG_GIA } from '@/lib/bang-gia';
import { chuanHoaSdt, DAU_SO, type MaDauSo } from '@/lib/sdt';
import { kiemGio, SO_NGAY_DAT_TRUOC, tamTinh, type TamTinh } from '@/lib/tam-tinh';
import { ghiTien } from '@/lib/tien';
import { ChonMoc } from './chon-moc';

const TEN_BUOC = ['Gói giặt', 'Khu vực', 'Giờ nhận & giao', 'Liên hệ'];
// Giờ giao có thể rơi sau ngày nhận xa nhất: cộng thêm số ngày của gói lâu nhất (Giặt chăn 48 giờ → +2 ngày)
const SO_NGAY_GIAO = SO_NGAY_DAT_TRUOC + Math.ceil(Math.max(...BANG_GIA.goi.map((g) => g.soGio)) / 24);
const KHU_MAU = BANG_GIA.phiGiao[0].khuVuc[0]; // dùng tạm ở bước 1 (chưa chọn khu) để kiểm riêng số kg + mã gói

// ===== PHẦN 2: LƯU ĐƠN ĐANG ĐIỀN DỞ =====
const KHOA_LUU = 'don-dang-dien'; // tên khóa trong localStorage (F12 → Application → Local Storage)
const KHOA_MA_DON = 'maDon'; // mã đơn vừa gửi xong → lần mở trang sau thấy khóa này thì đưa form về trống (ca M7)

/** Những gì cần lưu để mở lại đúng chỗ khách đang điền */
type BanLuu = {
  buoc: number;
  maGoi: string;
  kgUoc: number;
  doTrang: boolean;
  khuVuc: string;
  nhan: string;
  giao: string;
  sdt: string;
  ghiChu: string;
  dauSo?: MaDauSo; // PR C; bản lưu cũ chưa có → coi là +84
};

/** Đọc bản lưu. Không có, hoặc hỏng (ca M9: giá trị "abc") → trả về null, KHÔNG được làm sập trang */
function docBanLuu(): BanLuu | null {
  const banLuu = localStorage.getItem(KHOA_LUU);
  if (!banLuu) return null;
  try {
    return JSON.parse(banLuu);
  } catch {
    return null;
  }
}

/** Gọi hàm có thể ném lỗi → trả về [kết quả, câu lỗi] để vẽ */
function thu<T>(lam: () => T): [T | null, string | null] {
  try {
    return [lam(), null];
  } catch (e) {
    return [null, e instanceof Error ? e.message : String(e)];
  }
}

export default function TrangDatHang() {
  const [buoc, setBuoc] = useState(1);
  const [maGoi, setMaGoi] = useState(BANG_GIA.goi[0].ma);
  const [kgUoc, setKgUoc] = useState(BANG_GIA.donToiThieuKg);
  const [doTrang, setDoTrang] = useState(false);
  const [khuVuc, setKhuVuc] = useState('');
  const [nhan, setNhan] = useState('');
  const [giao, setGiao] = useState('');
  const [dauSo, setDauSo] = useState<MaDauSo>('+84');
  const [sdt, setSdt] = useState('');
  const [ghiChu, setGhiChu] = useState('');
  const [maDon, setMaDon] = useState<string | null>(null);
  const [daXacThuc, setDaXacThuc] = useState(false); // bài 5: đã nhập đúng OTP chưa
  const [dangGui, setDangGui] = useState(false);
  const [loiGui, setLoiGui] = useState<string | null>(null);

  // ----- Phần 2 -----
  const [banCu, setBanCu] = useState<BanLuu | null>(null); // có giá trị → hiện hộp "Tiếp tục / Đặt mới"
  const [daDoc, setDaDoc] = useState(false); // false = chưa đọc bản lưu → CHƯA được ghi (kẻo ghi đè bản cũ bằng form trống)

  /** Nút "Đặt đơn mới" (và dùng lại cho ca M7): xóa bản lưu + mã đơn cũ, đưa mọi ô về mặc định */
  const datMoi = () => {
    localStorage.removeItem(KHOA_LUU);
    localStorage.removeItem(KHOA_MA_DON);
    setBuoc(1);
    setMaGoi(BANG_GIA.goi[0].ma);
    setKgUoc(BANG_GIA.donToiThieuKg);
    setDoTrang(false);
    setKhuVuc('');
    setNhan('');
    setGiao('');
    setDauSo('+84');
    setSdt('');
    setGhiChu('');
    setMaDon(null);
    setBanCu(null);
  };

  // (b) ĐỌC khi trang hiện ra. Chạy trong useEffect vì localStorage chỉ có ở trình duyệt.
  //     Với <Activity> của Next, effect này cũng chạy lại mỗi lần quay lại trang → chỗ xử lý ca M7.
  //     Dòng eslint-disable dưới: luật React chặn gọi setState trong effect, nhưng đọc localStorage chỉ làm được
  //     SAU khi trang lên trình duyệt (máy chủ không có localStorage) → đây là trường hợp được phép, tắt luật riêng chỗ này.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const ban = docBanLuu();
    if (ban) {
      setBanCu(ban);
    }
    // Đơn trước đã gửi xong → đưa form về trống, không hỏi (ca M7)
    const maDonCu = localStorage.getItem(KHOA_MA_DON);
    if (maDonCu) {
      datMoi();
    }
    setDaDoc(true); // từ giờ effect (a) mới được ghi
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  // (a) LƯU mỗi lần khách đổi ô
  useEffect(() => {
    // Chưa đọc bản lưu, đang hiện hộp hỏi, hoặc đã gửi xong → không ghi
    if (!daDoc || banCu || maDon) return;
    // Form còn y như lúc mới mở → không ghi, xóa bản lưu (kẻo lần sau hỏi oan "đơn đang điền dở bước 1")
    if (buoc === 1 && maGoi === BANG_GIA.goi[0].ma && kgUoc === BANG_GIA.donToiThieuKg && doTrang === false && khuVuc === '' && nhan === '' && giao === '' && dauSo === '+84' && sdt === '' && ghiChu === '') {
      localStorage.removeItem(KHOA_LUU);
      return;
    }
    localStorage.setItem(KHOA_LUU, JSON.stringify({ buoc, maGoi, kgUoc, doTrang, khuVuc, nhan, giao, dauSo, sdt, ghiChu }));
  }, [daDoc, banCu, maDon, buoc, maGoi, kgUoc, doTrang, khuVuc, nhan, giao, dauSo, sdt, ghiChu]);

  /** Nút "Tiếp tục đơn đang điền" */
  const tiepTuc = () => {
    if (banCu) {
      setBuoc(banCu.buoc);
      setMaGoi(banCu.maGoi);
      setKgUoc(banCu.kgUoc);
      setDoTrang(banCu.doTrang);
      setKhuVuc(banCu.khuVuc);
      setNhan(banCu.nhan);
      setGiao(banCu.giao);
      setDauSo(banCu.dauSo ?? '+84');
      setSdt(banCu.sdt);
      setGhiChu(banCu.ghiChu);
      setBanCu(null);
    }
  };

  // Tạm tính tính lại mỗi lần khách đổi lựa chọn (chưa chọn khu vực thì chưa tính)
  const [tt, loiTinh] = khuVuc ? thu(() => tamTinh({ maGoi, kgUoc, doTrang, khuVuc })) : [null, null];

  // Mỗi bước phải hợp lệ mới cho sang bước sau
  const loiBuoc = (b: number): string | null => {
    if (b === 1) return thu(() => tamTinh({ maGoi, kgUoc, doTrang, khuVuc: KHU_MAU }))[1];
    if (b === 2) return khuVuc ? loiTinh : 'Chưa chọn khu vực';
    if (b === 3) return thu(() => kiemGio(new Date(nhan), new Date(giao), maGoi, new Date()))[1];
    return chuanHoaSdt(sdt, dauSo) ? null : 'SĐT di động không đúng với đầu số đã chọn';
  };
  const datNgay = async () => {
    for (let i = 1; i <= 4; i++) {
      const loi = loiBuoc(i);
      if (loi) {
        setLoiGui(loi);
        setBuoc(i);
        return;
      }
    }
    setDangGui(true);
    setLoiGui(null);
    const body = { maGoi, kgUoc, doTrang, khuVuc, gioNhan: new Date(nhan).toISOString(), gioGiao: new Date(giao).toISOString(), sdt: chuanHoaSdt(sdt, dauSo), ghiChu };
    try {
      const res = await fetch('/api/don-hang', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (res.ok) {
        const data = await res.json();
        setMaDon(data.maDon);
        localStorage.removeItem(KHOA_LUU); // gửi thành công → xóa bản lưu
        localStorage.setItem(KHOA_MA_DON, data.maDon); // lần mở trang sau thấy khóa này → form trống (ca M7)
        setDangGui(false);
      } else {
        const data = await res.json();
        setLoiGui(data.loi ?? 'Lỗi không xác định');
        setDangGui(false);
      }
    } catch {
      setLoiGui('Không kết nối được, vui lòng thử lại');
      setDangGui(false);
    }
  };

  if (maDon && tt && !daXacThuc) {
    return (
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-12">
        <div className="the p-6 sm:p-8">
          <p className="text-sm font-semibold text-brand">Bước cuối</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Xác nhận số điện thoại</h1>
          <p className="mt-2 text-sm text-zinc-600">
            Đơn <b className="font-mono">{maDon}</b> đã lưu. Nhập mã để tiệm nhận đơn — sau 30 phút chưa xác nhận, đơn tự hủy.
          </p>
          <ONhapOtp sdt={chuanHoaSdt(sdt, dauSo) ?? sdt} onXong={() => setDaXacThuc(true)} />
        </div>
      </main>
    );
  }
  if (maDon && tt) {
    return <TomTat maDon={maDon} tt={tt} maGoi={maGoi} khuVuc={khuVuc} nhan={nhan} giao={giao} sdt={chuanHoaSdt(sdt, dauSo) ?? sdt} ghiChu={ghiChu} />;
  }

  // Lỗi hiện ngay khi đang gõ: bước 1 (số kg) và bước 2 (gói Ưu tiên chọn khu Xa)
  const loiTucThi = buoc === 1 ? loiBuoc(1) : buoc === 2 ? loiTinh : null;
  const o = 'o-nhap'; // lớp chung trong app/globals.css (cao ≥ 44px, viền xanh khi chọn)

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Đặt giặt</h1>
      <p className="mt-1 text-zinc-600">4 bước, khoảng 2 phút. Giá tạm tính cập nhật ngay khi bạn chọn.</p>

      {/* Hộp hỏi khi có đơn đang điền dở (em viết sẵn; chỉ hiện khi banCu có giá trị) */}
      {banCu && (
        <div role="dialog" className="mt-6 rounded-xl border border-brand bg-brand-nhat p-4">
          <p className="font-semibold">Bạn có một đơn đang điền dở (đang ở bước {banCu.buoc}).</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" onClick={tiepTuc} className="nut-chinh">
              Tiếp tục đơn đang điền
            </button>
            <button type="button" onClick={datMoi} className="nut-phu">
              Đặt đơn mới
            </button>
          </div>
        </div>
      )}

      {/* Thanh tiến trình (ca G3): bước đã qua có dấu ✓ và bấm được để quay lại; bước đang làm tô xanh */}
      <ol className="mt-8 grid grid-cols-4 gap-2" aria-label="Các bước đặt giặt">
        {TEN_BUOC.map((ten, i) => {
          const so = i + 1;
          const trangThai = so < buoc ? 'xong' : so === buoc ? 'dang' : 'chua';
          return (
            <li key={ten}>
              <button
                type="button"
                onClick={() => so < buoc && setBuoc(so)}
                disabled={so >= buoc}
                aria-current={trangThai === 'dang' ? 'step' : undefined}
                className="group flex min-h-11 w-full flex-col items-start justify-center gap-2 text-left disabled:cursor-default"
              >
                <span className={`h-1.5 w-full rounded-full ${trangThai === 'chua' ? 'bg-zinc-200' : 'bg-brand'}`} />
                <span className="flex items-center gap-2 text-xs sm:text-sm">
                  <span
                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      trangThai === 'chua' ? 'bg-zinc-100 text-zinc-500' : 'bg-brand text-white'
                    }`}
                  >
                    {trangThai === 'xong' ? '✓' : so}
                  </span>
                  <span className={`hidden sm:inline ${trangThai === 'dang' ? 'font-semibold text-zinc-900' : 'text-zinc-500 group-enabled:group-hover:text-brand'}`}>
                    {ten}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {/* Điện thoại: tên bước hiện 1 dòng dưới thanh (4 tên cạnh nhau không đủ chỗ) */}
      <p className="mt-2 text-sm font-semibold text-zinc-900 sm:hidden">
        Bước {buoc}/4 · {TEN_BUOC[buoc - 1]}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="the space-y-5 sm:p-6 lg:col-span-2">
          {buoc === 1 && (
            <>
              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="mb-3 font-semibold text-zinc-900">Chọn gói giặt</legend>
                {BANG_GIA.goi.map((g) => (
                  <label
                    key={g.ma}
                    className={`flex cursor-pointer flex-col rounded-xl border-2 p-4 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand ${maGoi === g.ma ? 'border-brand bg-brand-nhat' : 'border-zinc-200 hover:border-brand-vien'}`}
                  >
                    <input type="radio" name="goi" className="sr-only" checked={maGoi === g.ma} onChange={() => setMaGoi(g.ma)} />
                    <span className="font-semibold text-zinc-900">{g.ten}</span>
                    <span className="text-sm text-zinc-500">Xong trong {g.soGio} giờ</span>
                    <span className="mt-2 text-lg font-bold text-brand">{ghiTien(g.giaMotKg)}<span className="text-sm font-normal text-zinc-500">/kg</span></span>
                  </label>
                ))}
              </fieldset>
              <label className="block text-sm font-medium text-zinc-700">
                Số kg ước tính (dưới {BANG_GIA.donToiThieuKg} kg tính {BANG_GIA.donToiThieuKg} kg)
                <input type="number" min={1} step={1} value={kgUoc} onChange={(e) => setKgUoc(Number(e.target.value))} className={o} />
              </label>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-zinc-200 px-3">
                <input type="checkbox" checked={doTrang} onChange={(e) => setDoTrang(e.target.checked)} className="h-5 w-5 accent-[var(--color-brand)]" />
                Giặt riêng đồ trắng (+{ghiTien(BANG_GIA.giatRiengDoTrang)})
              </label>
            </>
          )}

          {buoc === 2 && (
            <label className="block text-sm font-medium text-zinc-700">
              Quận/huyện (tên cũ)
              <select value={khuVuc} onChange={(e) => setKhuVuc(e.target.value)} className={o}>
                <option value="">— Chọn —</option>
                {BANG_GIA.phiGiao.map((m) => (
                  <optgroup key={m.ten} label={`Khu ${m.ten} · phí giao ${ghiTien(m.phi)}`}>
                    {m.khuVuc.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          )}

          {buoc === 3 && (
            <>
              <p className="text-sm text-zinc-600">Mở cửa 7:00–22:00, chọn giờ tròn 15 phút, đặt trước tối đa 15 ngày.</p>
              <ChonMoc nhan="Giờ nhận đồ" giaTri={nhan} doi={setNhan} soNgay={SO_NGAY_DAT_TRUOC} bayGio={new Date()} />
              <ChonMoc nhan="Giờ giao lại" giaTri={giao} doi={setGiao} soNgay={SO_NGAY_GIAO} bayGio={new Date()} />
            </>
          )}

          {buoc === 4 && (
            <>
              <div>
                <label htmlFor="sdt" className="text-sm font-medium text-zinc-700">Số điện thoại di động (để shipper gọi khi tới nhận đồ)</label>
                <div className="mt-1 flex gap-2">
                  <select aria-label="Đầu số quốc gia" value={dauSo} onChange={(e) => setDauSo(e.target.value as MaDauSo)} className="min-h-11 rounded-lg border border-zinc-300 bg-white px-2">
                    {DAU_SO.map((d) => (
                      <option key={d.ma} value={d.ma}>
                        {d.ma} {d.ten}
                      </option>
                    ))}
                  </select>
                  <input
                    id="sdt"
                    type="tel"
                    inputMode="numeric"
                    value={sdt}
                    onChange={(e) => setSdt(e.target.value)}
                    placeholder={dauSo === '+84' ? '0901234567' : '13812345678'}
                    className="min-h-11 w-full rounded-lg border border-zinc-300 px-3 py-2"
                  />
                </div>
              </div>
              <label className="block text-sm font-medium text-zinc-700">
                Ghi chú (không bắt buộc)
                <textarea value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} rows={3} className={o} />
              </label>
            </>
          )}

          {(loiGui || loiTucThi) && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">{loiGui ?? loiTucThi}</p>
          )}

          <div className="flex gap-3 border-t border-zinc-100 pt-5">
            {buoc > 1 && (
              <button type="button" onClick={() => setBuoc(buoc - 1)} className="nut-phu">
                Quay lại
              </button>
            )}
            {buoc < 4 ? (
              <button
                type="button"
                onClick={() => {
                  const loi = loiBuoc(buoc);
                  setLoiGui(loi);
                  if (!loi) setBuoc(buoc + 1);
                }}
                className="nut-chinh ml-auto"
              >
                Tiếp
              </button>
            ) : (
              <button type="button" onClick={datNgay} className="nut-chinh ml-auto" disabled={dangGui}>
                {dangGui ? 'Đang gửi...' : 'Đặt ngay'}
              </button>
            )}
          </div>
        </section>

        {/* Tạm tính: máy tính → khung bên phải, dính khi cuộn (lg:sticky) · điện thoại → ẩn khung này, dùng thanh đáy bên dưới */}
        <aside className="the hidden h-fit lg:sticky lg:top-24 lg:block">
          <h2 className="font-semibold">Tạm tính</h2>
          {tt ? <BangTien tt={tt} /> : <p className="mt-2 text-sm text-zinc-500">Chọn gói và khu vực để xem giá.</p>}
        </aside>
      </div>

      {/* Điện thoại: thanh Tạm tính dính đáy màn hình, luôn thấy tổng khi cuộn (ca G3); bấm "Chi tiết" mở bảng tiền.
          sticky = dừng ở cuối khối main, không che chân trang. <details> mở/đóng không cần JavaScript. */}
      <details className="group sticky bottom-0 -mx-4 mt-6 border-t border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between">
          <span className="text-sm text-zinc-600">
            Tạm tính <span className="text-brand underline-offset-4 group-open:hidden">· Chi tiết</span>
          </span>
          <span className="text-lg font-bold text-brand">{tt ? ghiTien(tt.tong) : 'Chọn khu vực'}</span>
        </summary>
        {tt ? <BangTien tt={tt} /> : <p className="pb-2 text-sm text-zinc-500">Chọn gói và khu vực để xem giá.</p>}
      </details>
    </main>
  );
}

function BangTien({ tt }: { tt: TamTinh }) {
  const dong = 'flex justify-between';
  return (
    <dl className="mt-3 space-y-1 text-sm">
      <div className={dong}>
        <dt>Tiền giặt ({tt.kgTinh} kg)</dt>
        <dd>{ghiTien(tt.tienGiat)}</dd>
      </div>
      {tt.phuPhi > 0 && (
        <div className={dong}>
          <dt>Giặt riêng đồ trắng</dt>
          <dd>{ghiTien(tt.phuPhi)}</dd>
        </div>
      )}
      <div className={dong}>
        <dt>Phí giao</dt>
        <dd>{ghiTien(tt.phiGiao)}</dd>
      </div>
      <div className={`${dong} border-t border-zinc-200 pt-2 text-base font-bold`}>
        <dt>Tổng</dt>
        <dd className="text-brand">{ghiTien(tt.tong)}</dd>
      </div>
      <p className="pt-2 text-xs text-zinc-500">Giá chính xác theo số kg cân thực tế khi nhận đồ.</p>
    </dl>
  );
}

type TomTatProps = { maDon: string; tt: TamTinh; maGoi: string; khuVuc: string; nhan: string; giao: string; sdt: string; ghiChu: string };

function TomTat({ maDon, tt, maGoi, khuVuc, nhan, giao, sdt, ghiChu }: TomTatProps) {
  const goi = BANG_GIA.goi.find((g) => g.ma === maGoi);
  const ghiGio = (s: string) => new Date(s).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-12">
      <div className="the p-6 sm:p-8">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-2xl text-emerald-700" aria-hidden="true">✓</span>
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Đặt đơn thành công</h1>
      <p className="mt-2 text-sm text-zinc-600">Mã đơn: <b className="font-mono">{maDon}</b> · nhân viên sẽ gọi trước khi tới lấy đồ.</p>
      <ul className="mt-5 space-y-1 text-sm text-zinc-700">
        <li>
          Gói: <b>{goi?.ten}</b>
        </li>
        <li>
          Khu vực: <b>{khuVuc}</b>
        </li>
        <li>
          Nhận: <b>{ghiGio(nhan)}</b> · Giao: <b>{ghiGio(giao)}</b>
        </li>
        <li>
          SĐT: <b>{sdt}</b>
        </li>
        {ghiChu && <li>Ghi chú: {ghiChu}</li>}
      </ul>
      <div className="mt-5 border-t border-zinc-100 pt-2">
        <BangTien tt={tt} />
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/don-cua-toi" className="nut-chinh">Xem đơn của tôi</Link>
        <Link href="/" className="nut-phu">Về trang chủ</Link>
      </div>
      </div>
    </main>
  );
}
