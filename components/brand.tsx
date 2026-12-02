/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils";

/**
 * Stablelane brand, from public/brand/stablelane-logo-original.png.
 * - Mark: two lanes (lime #D0FB67, green #56D68B), traced to vector: /brand/stablelane-mark.svg
 * - Wordmark: the logo's own lettering (soft white), transparent: /brand/stablelane-wordmark.webp
 * Sizes are driven by the mark height so the lockup keeps the artwork's proportions.
 */
const MARK_RATIO = 400 / 218; // viewBox of stablelane-mark.svg
const WORD_RATIO = 606 / 96; // stablelane-wordmark.webp

export function BrandMark({ size = 28, className, title }: { size?: number; className?: string; title?: string }) {
  return (
    <img
      src="/brand/stablelane-mark.svg"
      alt={title ?? ""}
      width={Math.round(size * MARK_RATIO)}
      height={size}
      className={cn("shrink-0 select-none", className)}
      draggable={false}
    />
  );
}

export function Wordmark({ height = 20, className }: { height?: number; className?: string }) {
  return (
    <img
      src="/brand/stablelane-wordmark.webp"
      alt="Stablelane"
      width={Math.round(height * WORD_RATIO)}
      height={height}
      className={cn("shrink-0 select-none", className)}
      draggable={false}
    />
  );
}

/** Mark + wordmark in the logo's proportions. `size` is the mark's height in px. */
export function BrandLockup({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center", className)} style={{ gap: Math.round(size * 0.115) }}>
      <BrandMark size={size} />
      <Wordmark height={Math.round(size * 0.734)} />
    </span>
  );
}
