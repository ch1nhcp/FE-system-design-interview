'use client';

import { Languages, LoaderCircle } from 'lucide-react';
import type { Locale } from 'next-intl';
import { hasLocale, useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getPathname, usePathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

const localeLabels: Record<Locale, string> = {
  en: 'EN',
  vi: 'VI',
};

export function LocaleSwitcher() {
  const t = useTranslations('LocaleSwitcher');
  const activeLocale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function switchLocale(value: string) {
    if (isPending || value === activeLocale || !hasLocale(routing.locales, value)) {
      return;
    }

    // Read at click time so the static page needs no Suspense boundary,
    // and the hash survives too (useSearchParams can't see it).
    const { search, hash } = window.location;
    const destination = getPathname({ href: pathname, locale: value });
    startTransition(() => {
      // Locale detection is disabled, so the canonical URL can select the locale directly.
      router.replace(`${destination}${search}${hash}`);
    });
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground sr-only text-sm @min-[40rem]/site-header:not-sr-only">{t('label')}</span>
      <DropdownMenu open={open} onOpenChange={(nextOpen) => setOpen(nextOpen && !isPending)}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" aria-disabled={isPending}>
            {isPending ? (
              <LoaderCircle aria-hidden="true" data-icon="inline-start" className="motion-safe:animate-spin" />
            ) : (
              <Languages aria-hidden="true" data-icon="inline-start" />
            )}
            {localeLabels[activeLocale]}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuRadioGroup value={activeLocale} onValueChange={switchLocale}>
            {routing.locales.map((locale) => (
              <DropdownMenuRadioItem key={locale} value={locale}>
                {localeLabels[locale]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <span aria-live="polite" aria-atomic="true" className="sr-only">
        {isPending ? t('switching') : null}
      </span>
    </div>
  );
}
