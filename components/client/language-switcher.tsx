"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Globe } from "lucide-react";
import { LOCALES, LOCALE_COOKIE } from "@/lib/i18n";

/** Lets a visitor pick the page language; remembered for a year. */
export function LanguageSwitcher() {
  const locale = useLocale();
  const t = useTranslations("client.common");
  const router = useRouter();
  return (
    <label className="relative inline-flex items-center gap-1.5 text-[0.78rem] text-[#a9b8ad]">
      <Globe className="size-3.5" aria-hidden />
      <span className="sr-only">{t("language")}</span>
      <select
        value={locale}
        onChange={(e) => {
          document.cookie = `${LOCALE_COOKIE}=${e.target.value}; path=/; max-age=31536000; samesite=lax`;
          router.refresh();
        }}
        className="cursor-pointer appearance-none rounded-full border border-white/[0.08] bg-white/[0.03] py-1.5 pe-3 ps-2 text-[0.78rem] text-[#e4ebe4] outline-none transition hover:border-white/[0.14] focus-visible:ring-2 focus-visible:ring-[rgba(208,251,103,.5)]"
      >
        {LOCALES.map((l) => (
          <option key={l.code} value={l.code} lang={l.code} className="bg-[#0b130e]">
            {l.name}
          </option>
        ))}
      </select>
    </label>
  );
}
