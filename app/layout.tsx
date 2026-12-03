// app/layout.tsx — khung chung bọc MỌI trang: ngôn ngữ, phông chữ, tiêu đề tab trình duyệt.
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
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
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
