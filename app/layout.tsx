// app/layout.tsx — khung chung bọc MỌI trang: ngôn ngữ, phông chữ, tiêu đề tab, menu + chân trang (bài 5b).
// Menu và chân trang tự ẩn ở /quan-tri và /dev (xem app/khung/thanh-menu.tsx).
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import ThanhMenu from './khung/thanh-menu';
import ChanTrang from './khung/chan-trang';
import './globals.css';

// Inter có bộ chữ tiếng Việt ("vietnamese") → dấu hiện đúng, không bị phông dự phòng
const inter = Inter({ subsets: ['latin', 'vietnamese'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'giatmoi · Giặt sấy giao tận nơi',
  description: 'Giặt sấy giao tận nơi tại TP.HCM (bản học).',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="vi" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <ThanhMenu />
        {children}
        <ChanTrang />
      </body>
    </html>
  );
}
