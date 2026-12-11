/**
 * GET /dev/ip — xem app nhận IP khách là gì (ca H5). Chỉ máy dev, tầng 3.
 * Bản chạy thật (NODE_ENV=production) trả 404, giống /dev/sms.
 * Thử: curl -sk https://localhost/dev/ip
 */
import { ipKhach } from '@/lib/ip-khach';
import { NextResponse, type NextRequest } from 'next/server';

export function GET(request: NextRequest): Response {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ loi: 'Không tìm thấy' }, { status: 404 });
  }
  return NextResponse.json({
    ip: ipKhach(request.headers),
    xForwardedFor: request.headers.get('x-forwarded-for'),
    xRealIp: request.headers.get('x-real-ip'),
    xForwardedProto: request.headers.get('x-forwarded-proto'),
  });
}
