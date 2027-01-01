import Link from "next/link";

export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <rect width="44" height="44" rx="5" fill="#142C3B" />
      <path d="M8 12h28M8 22h28M8 32h28M14 7v30M29 7v30" stroke="#48C6CE" strokeOpacity=".18" strokeWidth=".8" />
      <path d="M11 8v12.5C11 27.4 16.6 33 24.5 33H34" stroke="white" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M19 8v8.5c0 5.2 3.8 9 9 9h7" stroke="#48C6CE" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M11 8v5M19 8v4M34 28v5" stroke="#F39B35" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="34" cy="33" r="3" fill="#F39B35" />
    </svg>
  );
}

export function Logo({ light = false, href = "/" }: { light?: boolean; href?: string }) {
  return (
    <Link href={href} className="logo-lockup inline-flex min-w-0 items-center gap-2 sm:gap-3" aria-label="SmartDrain Zambia home">
      <LogoMark className="h-9 w-9 shrink-0 sm:h-10 sm:w-10" />
      <span className="min-w-0 leading-none">
        <span className={`logo-name block font-display text-[18px] font-extrabold tracking-[-0.04em] sm:text-[19px] ${light ? "text-white" : "text-navy"}`}>
          SmartDrain
        </span>
        <span className={`logo-subtitle mt-1 block text-[9px] font-bold uppercase tracking-[0.2em] ${light ? "text-aqua" : "text-teal"}`}>
          Zambia · Living City
        </span>
      </span>
    </Link>
  );
}
