/** Trang nào KHÔNG hiện menu + chân trang của khách: quản trị (nhân viên) và trang dev. */
export function anKhung(duongDan: string): boolean {
  return duongDan.startsWith('/quan-tri') || duongDan.startsWith('/dev');
}
