import Image from "next/image";

interface BrandLogoProps {
  variant?: "light" | "dark";
  size?: "sm" | "md";
  showByline?: boolean;
  priority?: boolean;
  className?: string;
}

/**
 * Horizontal brand lockup pairing the Hotel Ambarish red monogram emblem
 * with crisp serif typography for compact headers, mobile drawers, and vouchers.
 */
export default function BrandLogo({
  variant = "dark",
  size = "sm",
  showByline = false,
  priority = false,
  className = "",
}: BrandLogoProps) {
  const isLightOnDark = variant === "light";

  const emblemSize =
    size === "md"
      ? "h-10 w-[57px] sm:h-11 sm:w-[63px]"
      : "h-8 w-[46px] sm:h-9 sm:w-[51px]";

  const titleClass =
    size === "md"
      ? "text-base sm:text-lg tracking-[0.13em]"
      : "text-[15px] sm:text-[17px] tracking-[0.12em]";

  const subtitleClass =
    size === "md"
      ? "text-[9px] sm:text-[10px] tracking-[0.22em]"
      : "text-[8px] sm:text-[9px] tracking-[0.2em]";

  return (
    <div className={`inline-flex items-center gap-2 sm:gap-2.5 ${className}`}>
      <div
        className={`relative shrink-0 overflow-hidden rounded-[3px] bg-[#B30D25] transition-transform duration-200 group-hover:scale-[1.02] ${emblemSize} ${
          isLightOnDark
            ? "shadow-[0_2px_10px_rgba(0,0,0,0.55)] ring-1 ring-white/20"
            : "shadow-sm ring-1 ring-[#24231F]/10"
        }`}
      >
        <Image
          src="/images/logo-emblem.png"
          alt="Hotel Ambarish Grand Residency emblem"
          fill
          sizes="(max-width: 640px) 46px, 63px"
          className="object-contain"
          priority={priority}
        />
      </div>

      <div className="flex flex-col justify-center min-w-0">
        <span
          className={`font-serif font-semibold uppercase leading-none whitespace-nowrap ${titleClass} ${
            isLightOnDark
              ? "text-[#FAF8F5] drop-shadow-[0_1px_6px_rgba(0,0,0,0.7)]"
              : "text-[#24231F]"
          }`}
        >
          Ambarish
        </span>
        <span
          className={`mt-1 font-sans font-semibold uppercase leading-none whitespace-nowrap ${subtitleClass} ${
            isLightOnDark
              ? "text-[#E9C97B] drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]"
              : "text-[#735723]"
          }`}
        >
          Grand Residency
        </span>
        {showByline && (
          <span
            className={`mt-0.5 font-serif italic text-[11px] leading-none whitespace-nowrap ${
              isLightOnDark ? "text-[#FAF8F5]/85" : "text-[#5C5549]"
            }`}
          >
            by Divine View
          </span>
        )}
      </div>
    </div>
  );
}
