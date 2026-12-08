import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";

// Part of the sign-up funnel: no search value. robots.txt lets crawlers fetch
// the page so that this tag can be read.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** Onboarding is part of the multilingual Phase 2 surface (with the auth
 *  funnel): resolve the locale here and hand messages to the wizard. */
export default async function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  return (
    <NextIntlClientProvider>
      <div lang={locale} className="contents">
        {children}
      </div>
    </NextIntlClientProvider>
  );
}
