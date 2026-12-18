import { absUrl } from '@/lib/content';
export const GET = () => {
  const urls = ['pl/', 'en/'];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls
    .map((u) => `  <url>\n    <loc>${absUrl(u)}</loc>\n    <xhtml:link rel="alternate" hreflang="pl" href="${absUrl('pl/')}"/>\n    <xhtml:link rel="alternate" hreflang="en" href="${absUrl('en/')}"/>\n  </url>`)
    .join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
