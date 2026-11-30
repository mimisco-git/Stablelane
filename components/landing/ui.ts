/** Shared class strings for the landing page's product mockups. */

export const panel =
  "rounded-[22px] border border-white/[0.08] bg-[linear-gradient(180deg,rgba(255,255,255,0.055),rgba(255,255,255,0.018))] shadow-[0_40px_100px_-30px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.07)] backdrop-blur-xl";

// Figures use Inter tabular numerals (aligned columns, no slashed zero), matching the app.
export const mono = "num";

export const eyebrow = "text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-[#7d8a82]";

export const container = "mx-auto w-[min(calc(100%-40px),1200px)]";

export const sectionTitle =
  "font-display text-[clamp(2.4rem,5vw,4.25rem)] leading-[0.95] tracking-[-0.045em] text-balance text-[#f1f5ef]";

export const body = "text-[1rem] leading-[1.75] text-[#97a39c]";

export const usd = (n: number, decimals = 2) =>
  n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
