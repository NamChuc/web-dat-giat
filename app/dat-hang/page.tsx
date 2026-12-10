'use client';
/**
 * app/dat-hang/page.tsx — FORM ĐẶT HÀNG 4 BƯỚC (bài 2). Địa chỉ "/dat-hang".
 * Bước 1 gói + kg · Bước 2 khu vực · Bước 3 giờ nhận/giao · Bước 4 SĐT + ghi chú → Đặt ngay
 * → (bài 5) nhập mã OTP gửi về SĐT → bảng tóm tắt. Đơn chưa nhập mã = cho-xac-thuc, nhân viên chưa thấy.
 *
 * "use client": trang chạy trong TRÌNH DUYỆT (cần nhớ khách đang chọn gì = state).
 * Mọi phép tính/kiểm tra nằm ở lib/tam-tinh.ts; file này chỉ vẽ và gọi hàm. Đặt ngay → POST /api/don-hang.
 * Đơn điền dở lưu trong localStorage (khóa "don-dang-dien"), vào lại trang hỏi Tiếp tục / Đặt mới.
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
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
        <h1 className="text-2xl font-bold">Xác nhận số điện thoại</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Đơn <b>{maDon}</b> đã lưu. Nhập mã để tiệm nhận đơn — sau 30 phút chưa xác nhận, đơn tự hủy.
        </p>
        <ONhapOtp sdt={chuanHoaSdt(sdt, dauSo) ?? sdt} onXong={() => setDaXacThuc(true)} />
      </main>
    );
  }
  if (maDon && tt) {
    return <TomTat maDon={maDon} tt={tt} maGoi={maGoi} khuVuc={khuVuc} nhan={nhan} giao={giao} sdt={chuanHoaSdt(sdt, dauSo) ?? sdt} ghiChu={ghiChu} />;
  }

  // Lỗi hiện ngay khi đang gõ: bước 1 (số kg) và bước 2 (gói Ưu tiên chọn khu Xa)
  const loiTucThi = buoc === 1 ? loiBuoc(1) : buoc === 2 ? loiTinh : null;
  const o = 'mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2';

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
      <h1 className="text-2xl font-bold">Đặt hàng</h1>

      {/* Hộp hỏi khi có đơn đang điền dở (em viết sẵn; chỉ hiện khi banCu có giá trị) */}
      {banCu && (
        <div role="dialog" className="mt-6 rounded-xl border border-brand bg-brand-nhat p-4">
          <p className="font-semibold">Bạn có một đơn đang điền dở (đang ở bước {banCu.buoc}).</p>
          <div className="mt-3 flex gap-3">
            <button type="button" onClick={tiepTuc} className="rounded-lg bg-brand px-5 py-2 text-white">
              Tiếp tục đơn đang điền
            </button>
            <button type="button" onClick={datMoi} className="rounded-lg border border-zinc-300 bg-white px-5 py-2">
              Đặt đơn mới
            </button>
          </div>
        </div>
      )}

      {/* Thanh bước: bấm vào bước đã qua để quay lại */}
      <ol className="mt-6 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        {TEN_BUOC.map((ten, i) => (
          <li key={ten}>
            <button
              type="button"
              onClick={() => i + 1 < buoc && setBuoc(i + 1)}
              className={`w-full rounded-lg px-3 py-2 text-left ${i + 1 === buoc ? 'bg-brand text-white' : 'bg-zinc-100 text-zinc-600'}`}
            >
              {i + 1}. {ten}
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="space-y-4 lg:col-span-2">
          {buoc === 1 && (
            <>
              <fieldset className="grid gap-3 sm:grid-cols-2">
                {BANG_GIA.goi.map((g) => (
                  <label
                    key={g.ma}
                    className={`cursor-pointer rounded-xl border p-4 ${maGoi === g.ma ? 'border-brand bg-brand-nhat' : 'border-zinc-200'}`}
                  >
                    <input type="radio" name="goi" className="sr-only" checked={maGoi === g.ma} onChange={() => setMaGoi(g.ma)} />
                    <span className="font-semibold">{g.ten}</span>
                    <span className="block text-sm text-zinc-500">
                      {g.soGio} giờ · {ghiTien(g.giaMotKg)}/kg
                    </span>
                  </label>
                ))}
              </fieldset>
              <label className="block">
                Số kg ước tính (dưới {BANG_GIA.donToiThieuKg} kg tính {BANG_GIA.donToiThieuKg} kg)
                <input type="number" min={1} step={1} value={kgUoc} onChange={(e) => setKgUoc(Number(e.target.value))} className={o} />
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={doTrang} onChange={(e) => setDoTrang(e.target.checked)} />
                Giặt riêng đồ trắng (+{ghiTien(BANG_GIA.giatRiengDoTrang)})
              </label>
            </>
          )}

          {buoc === 2 && (
            <label className="block">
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
                <label htmlFor="sdt">Số điện thoại di động (để shipper gọi khi tới nhận đồ)</label>
                <div className="mt-1 flex gap-2">
                  <select aria-label="Đầu số quốc gia" value={dauSo} onChange={(e) => setDauSo(e.target.value as MaDauSo)} className="rounded-lg border border-zinc-300 px-2 py-2">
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
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2"
                  />
                </div>
              </div>
              <label className="block">
                Ghi chú (không bắt buộc)
                <textarea value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} rows={3} className={o} />
              </label>
            </>
          )}

          {(loiGui || loiTucThi) && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{loiGui ?? loiTucThi}</p>
          )}

          <div className="flex gap-3">
            {buoc > 1 && (
              <button type="button" onClick={() => setBuoc(buoc - 1)} className="rounded-lg border border-zinc-300 px-5 py-2">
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
                className="rounded-lg bg-brand px-5 py-2 font-semibold text-white"
              >
                Tiếp
              </button>
            ) : (
              <button type="button" onClick={datNgay} className="rounded-lg bg-brand px-5 py-2 font-semibold text-white" disabled={dangGui}>
                {dangGui ? 'Đang gửi...' : 'Đặt ngay'}
              </button>
            )}
          </div>
        </section>

        {/* Tạm tính: bên phải ở màn rộng, dưới form ở điện thoại */}
        <aside className="h-fit rounded-xl border border-zinc-200 p-5">
          <h2 className="font-semibold">Tạm tính</h2>
          {tt ? <BangTien tt={tt} /> : <p className="mt-2 text-sm text-zinc-500">Chọn gói và khu vực để xem giá.</p>}
        </aside>
      </div>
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
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
      <h1 className="text-2xl font-bold">Tóm tắt đơn</h1>
      <p className="mt-2 text-sm text-zinc-600">Mã đơn: <b>{maDon}</b></p>
      <ul className="mt-4 space-y-1">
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
      <BangTien tt={tt} />
      <Link href="/" className="mt-6 inline-block text-brand underline">
        ← Về trang chủ
      </Link>
    </main>
  );
}
