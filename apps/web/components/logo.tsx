import Link from "next/link";

export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <rect width="44" height="44" rx="12" fill="#087E8B" />
      <path d="M12 9v11.5C12 27.4 17.6 33 25.5 33H33" stroke="white" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M20 9v8.5c0 5.2 3.8 9 9 9h5" stroke="#48C6CE" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M27 14.5c2.2 0 4 1.8 4 4s-1.8 4-4 4-4-1.8-4-4 1.8-4 4-4Z" fill="#F39B35" />
    </svg>
  );
}

export function Logo({ light = false, href = "/" }: { light?: boolean; href?: string }) {
  return (
    <Link href={href} className="inline-flex min-w-0 items-center gap-2 sm:gap-3" aria-label="SmartDrain Zambia home">
      <LogoMark className="h-9 w-9 shrink-0 sm:h-10 sm:w-10" />
      <span className="min-w-0 leading-none">
        <span className={`block font-display text-[18px] font-extrabold tracking-[-0.04em] sm:text-[19px] ${light ? "text-white" : "text-navy"}`}>
          SmartDrain
        </span>
        <span className={`mt-1 block text-[10px] font-bold uppercase tracking-[0.24em] ${light ? "text-aqua" : "text-teal"}`}>
          Zambia
        </span>
      </span>
    </Link>
  );
}
