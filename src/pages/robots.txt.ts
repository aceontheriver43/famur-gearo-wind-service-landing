import { absUrl, IS_TEST_ENV } from '@/lib/content';
export const GET = () => {
  const body = IS_TEST_ENV
    ? `User-agent: *\nDisallow: /\n# Środowisko testowe: nie indeksować. Uwaga: to nie jest zabezpieczenie dostępu.\n`
    : `User-agent: *\nAllow: /\nSitemap: ${absUrl('sitemap.xml')}\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
