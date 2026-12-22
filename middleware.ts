/**
 * proxy.ts — chạy TRƯỚC mọi request khớp `matcher` (Next 16 đổi tên "middleware" thành "proxy").
 * ANH VIẾT phần TODO b8 (tầng 1). Docs: node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md
 *
 * Việc DUY NHẤT: vào /quan-tri mà KHÔNG có cookie phiên → chuyển sang /dang-nhap (ca Q1).
 * KHÔNG tra Redis ở đây (proxy chạy cả khi Next tải trước trang → chậm). Kiểm thật nằm ở lib/xac-thuc.ts.
 *
 * Dòng import cần dùng (bỏ dấu // khi bắt đầu viết):
 * import { TEN_COOKIE } from '@/lib/ten-cookie';
 */
import { TEN_COOKIE } from '@/lib/ten-cookie';
import { NextResponse, type NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
  // TODO b8a: không có req.cookies.get(TEN_COOKIE) → return NextResponse.redirect(new URL('/dang-nhap', req.nextUrl))
  if (!req.cookies.get(TEN_COOKIE)) {
    return NextResponse.redirect(new URL('/dang-nhap', req.nextUrl));
  }
  void req;
  return NextResponse.next();
}

// Chỉ chạy proxy cho /quan-tri và mọi trang con của nó
export const config = {
  matcher: ['/quan-tri/:path*'],
};
