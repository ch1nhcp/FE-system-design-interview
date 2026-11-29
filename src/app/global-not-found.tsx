import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

import { ThemeProvider } from '@/components/theme-provider';
import { Button } from '@/components/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { localePath } from '@/lib/seo/metadata';

import { geistSans } from './fonts';

import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('NotFound');
  const tSite = await getTranslations('Site');
  return { title: `${t('title')} | ${tSite('name')}`, description: t('description') };
}

/** Unknown URLs bypass the locale layout, so resolve their locale from the proxy request. */
export default async function GlobalNotFound() {
  const locale = await getLocale();
  const t = await getTranslations('NotFound');

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className={geistSans.variable}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <main className="flex min-h-svh items-center justify-center p-4">
            <Empty>
              <EmptyHeader>
                <p className="text-muted-foreground text-sm">404</p>
                <EmptyTitle className="text-2xl font-semibold sm:text-3xl">
                  <h1>{t('title')}</h1>
                </EmptyTitle>
                <EmptyDescription>{t('description')}</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button asChild>
                  {/* A document navigation: this page has no locale layout for the client router to reuse. */}
                  <a href={localePath('/', locale)}>{t('home')}</a>
                </Button>
              </EmptyContent>
            </Empty>
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
