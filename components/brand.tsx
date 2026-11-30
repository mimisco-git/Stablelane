import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Stablelane brand. The mark is the three-lane symbol from the logo artwork
 * (public/brand/stablelane-logo-original.png); the wordmark follows the logo's
 * bold geometric type with "lane" in the brand cyan. On dark UI, "Stable" is set
 * light instead of the artwork's navy so it stays legible.
 */
export function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <Image
      src="/brand/stablelane-mark.png"
      alt=""
      width={size}
      height={size}
      priority
      className={cn("shrink-0 select-none", className)}
      style={{ width: size, height: size }}
    />
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-bold leading-none tracking-[-0.035em] text-[#eaf2ff]", className)}>
      Stable
      <span className="bg-[linear-gradient(90deg,#00b4db,#00e8ed)] bg-clip-text text-transparent">lane</span>
    </span>
  );
}

/** Mark + wordmark, sized together. */
export function BrandLockup({ size = 32, textClassName, className }: { size?: number; textClassName?: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <BrandMark size={size} className="-my-2.5 -ml-1.5" />
      <Wordmark className={cn("text-[1.25rem]", textClassName)} />
    </span>
  );
}
