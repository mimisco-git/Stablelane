import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import type { ReactNode } from "react";
import { directionOf, isLocale } from "@/lib/i18n";
import { LocaleScope } from "@/components/client/client-ui";

/** Wraps a client-facing page in the visitor's language (see i18n/request.ts). */
export async function ClientIntl({ children }: { children: ReactNode }) {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  const dir = isLocale(locale) ? directionOf(locale) : "ltr";
  return (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="UTC">
      {/* lang/dir on the wrapper so screen readers and right-to-left scripts follow the page language. */}
      <div lang={locale} dir={dir}>
        <LocaleScope locale={locale}>{children}</LocaleScope>
      </div>
    </NextIntlClientProvider>
  );
}
