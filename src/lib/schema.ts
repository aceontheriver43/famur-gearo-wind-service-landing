import { absUrl, config } from './content';
import type { Content } from './content';

/** Dane strukturalne (JSON-LD): Organization, Service, FAQPage. Tylko fakty z treści strony. */
export function buildJsonLd(c: Content) {
  const { t, lang } = c;
  const page = absUrl(`${lang}/`);
  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${absUrl('')}#organization`,
    name: t.schema.orgName,
    url: absUrl(`${lang}/`),
    email: config.email,
    telephone: config.phone,
    address: { '@type': 'PostalAddress', streetAddress: 'ul. T. Kościuszki 245', postalCode: '40-608', addressLocality: 'Katowice', addressCountry: 'PL' },
  };
  const service = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: t.schema.serviceName,
    serviceType: t.schema.serviceType,
    provider: { '@id': `${absUrl('')}#organization` },
    areaServed: t.schema.area,
    url: page,
    inLanguage: lang,
  };
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: lang,
    mainEntity: t.faq.items.map((i: any) => ({ '@type': 'Question', name: i.q, acceptedAnswer: { '@type': 'Answer', text: i.a } })),
  };
  return [org, service, faq];
}
