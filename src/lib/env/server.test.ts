// @vitest-environment node

import { afterEach, beforeEach, expect, it, vi } from 'vitest';

beforeEach(() => {
  vi.stubEnv('VERCEL', undefined);
  vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it('requires a canonical origin before building production metadata', async () => {
  vi.resetModules();
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('SITE_URL', undefined);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await expect(import('./server')).rejects.toThrow();
});

it('uses a local origin during development', async () => {
  vi.resetModules();
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('SITE_URL', undefined);
  expect((await import('./server')).serverEnv.SITE_URL).toBe('http://localhost:3000');
});

it.each(['https://study.example/topics', 'https://user:pass@study.example', 'https://study.example?preview=true'])(
  'rejects a non-origin SITE_URL: %s',
  async (value) => {
    vi.resetModules();
    vi.stubEnv('SITE_URL', value);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(import('./server')).rejects.toThrow();
  },
);

it('uses the Vercel production domain for preview metadata when SITE_URL is absent', async () => {
  vi.resetModules();
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('SITE_URL', undefined);
  vi.stubEnv('VERCEL', '1');
  vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'fe-system-design-interview.vercel.app');
  expect((await import('./server')).serverEnv.SITE_URL).toBe('https://fe-system-design-interview.vercel.app');
});

it('prefers an explicit canonical origin to the Vercel production domain', async () => {
  vi.resetModules();
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('SITE_URL', 'https://study.example.org');
  vi.stubEnv('VERCEL', '1');
  vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'fe-system-design-interview.vercel.app');
  expect((await import('./server')).serverEnv.SITE_URL).toBe('https://study.example.org');
});

it('requires an explicit origin outside Vercel even if a platform hostname is present', async () => {
  vi.resetModules();
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('SITE_URL', undefined);
  vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'fe-system-design-interview.vercel.app');
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await expect(import('./server')).rejects.toThrow();
});

it('validates the managed production domain as an origin', async () => {
  vi.resetModules();
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('SITE_URL', undefined);
  vi.stubEnv('VERCEL', '1');
  vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'fe-system-design-interview.vercel.app/path');
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await expect(import('./server')).rejects.toThrow();
});
