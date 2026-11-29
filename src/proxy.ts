import createMiddleware from 'next-intl/middleware';

import { routing } from '@/i18n/routing';

export default createMiddleware(routing);

export const config = {
  // A missing document under /vi still needs its locale, even when its URL contains a dot.
  matcher: ['/((?!api|og|trpc|_next|_vercel|.*\\..*).*)', '/vi/:path*'],
};
