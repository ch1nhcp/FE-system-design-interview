import type { I18nConfig } from 'fumadocs-core/i18n';
import { loader } from 'fumadocs-core/source';
import { defineDocs } from 'fumadocs-mdx/macro';
import type { Locale } from 'next-intl';

import { routing } from '@/i18n/routing';
import type { SectionSlug, TopicSlug } from '@/lib/topics/registry';

import { sectionFrontmatterSchema, topicFrontmatterSchema } from './topic-frontmatter';

const topics = defineDocs({
  dir: 'content/topics',
  docs: { schema: topicFrontmatterSchema, postprocess: { includeMDAST: true } },
});

const sections = defineDocs({
  dir: 'content/sections',
  docs: { schema: sectionFrontmatterSchema },
});

const i18n: I18nConfig<Locale> = {
  languages: [...routing.locales],
  defaultLanguage: routing.defaultLocale,
  // `websockets.mdx` is English, `websockets.vi.mdx` is its Vietnamese translation.
  parser: 'dot',
};

const sectionSource = loader({
  baseUrl: '/sections',
  source: sections.toFumadocsSource(),
  i18n,
});

const topicSource = loader({
  baseUrl: '/topics',
  source: topics.toFumadocsSource(),
  i18n,
});

export type TopicPage = NonNullable<ReturnType<typeof topicSource.getPage>>;

export type TopicContent = {
  page: TopicPage;
};

function assertTranslation(
  page: { data: unknown },
  englishPage: { data: unknown } | undefined,
  locale: Locale,
  filePath: string,
) {
  // Fumadocs preserves the requested locale even when it supplies English data.
  if (locale !== routing.defaultLocale && page.data === englishPage?.data) {
    throw new Error(`Missing ${locale} translation: ${filePath}.${locale}.mdx`);
  }
}

/**
 * Every registered topic is published in every locale, so a missing translation fails the build
 * instead of silently serving English under a translated URL.
 */
export function getTopicContent(slug: TopicSlug, locale: Locale): TopicContent | null {
  const page = topicSource.getPage([slug], locale);
  if (!page) {
    return null;
  }

  assertTranslation(page, topicSource.getPage([slug], routing.defaultLocale), locale, `content/topics/${slug}`);

  return { page };
}

export type SectionOverview = NonNullable<ReturnType<typeof sectionSource.getPage>>;

/** Registered section overview, published in every locale. */
export function getSectionOverview(slug: SectionSlug, locale: Locale): SectionOverview | null {
  const page = sectionSource.getPage([slug], locale);
  if (!page) return null;
  assertTranslation(page, sectionSource.getPage([slug], routing.defaultLocale), locale, `content/sections/${slug}`);
  return page;
}
