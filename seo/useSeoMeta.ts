import { useEffect } from 'react';
import { SEO_PAGES } from './pagesData.mjs';

export type SeoRoutePath = keyof typeof SEO_PAGES;

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/**
 * Synchronizes document title, meta description, canonical URL, Open Graph,
 * Twitter tags, and JSON-LD structured data for the active route.
 */
export function useSeoMeta(routePath: string) {
  useEffect(() => {
    const page = SEO_PAGES[routePath as SeoRoutePath] ?? SEO_PAGES['/'];

    document.title = page.title;

    upsertMeta('name', 'description', page.description);
    upsertMeta('property', 'og:title', page.ogTitle);
    upsertMeta('property', 'og:description', page.ogDescription);
    upsertMeta('property', 'og:url', page.canonical);
    upsertMeta('name', 'twitter:title', page.ogTitle);
    upsertMeta('name', 'twitter:description', page.ogDescription);
    upsertMeta('name', 'twitter:url', page.canonical);

    let canonicalEl = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', page.canonical);

    let ldEl = document.head.querySelector<HTMLScriptElement>('script[type="application/ld+json"]');
    if (!ldEl) {
      ldEl = document.createElement('script');
      ldEl.setAttribute('type', 'application/ld+json');
      document.head.appendChild(ldEl);
    }
    ldEl.textContent = JSON.stringify(page.jsonLd);
  }, [routePath]);
}
