import { Geist } from 'next/font/google';

/** Shared by the locale layout and the global 404, which renders its own document. */
export const geistSans = Geist({
  variable: '--font-sans',
  subsets: ['latin', 'latin-ext'],
});
