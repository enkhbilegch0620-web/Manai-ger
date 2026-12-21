// Манай гэрийн лого: байшин доторх «хийсэн» тэмдэг. app/icon.svg-тэй ижил зураг.
export default function Logo({ className = "size-7" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 64 64" className={`shrink-0 ${className}`}>
      <rect width="64" height="64" rx="15" fill="#27272a" />
      <path d="M13 30.5 32 14l19 16.5V47a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4Z" fill="#fff" />
      <path d="m23 36.5 6.5 6.5L42 30.5" fill="none" stroke="#27272a" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
