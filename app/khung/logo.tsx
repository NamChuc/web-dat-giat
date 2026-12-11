/** Logo chữ "giatmoi" + biểu tượng giọt nước (SVG tự vẽ, không dùng hình của ai). */
export default function Logo() {
  return (
    <span className="inline-flex items-center gap-2 text-xl font-bold tracking-tight text-brand">
      <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true">
        <circle cx="12" cy="12" r="11" fill="currentColor" />
        <path d="M12 5.5c2.4 3 3.8 5 3.8 6.9a3.8 3.8 0 0 1-7.6 0c0-1.9 1.4-3.9 3.8-6.9Z" fill="#fff" />
      </svg>
      giatmoi
    </span>
  );
}
