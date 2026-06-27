import { XMLParser } from 'fast-xml-parser';
import { OpdsFeed, OpdsEntry } from '../../types';

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  isArray: (name) => ['entry', 'link', 'author', 'category'].includes(name),
});

export function parseOpdsFeed(xml: string, catalogId: string): OpdsFeed {
  const parsed = xmlParser.parse(xml);
  const feed = parsed?.feed ?? parsed;

  const rawEntries: Record<string, unknown>[] = feed?.entry ?? [];
  const entries: OpdsEntry[] = rawEntries.map((e) => parseEntry(e, catalogId));

  const opensearch = feed?.['opensearch:totalResults'] ?? feed?.totalResults;

  return {
    title: extractText(feed?.title) ?? '',
    entries,
    totalResults: opensearch ? Number(opensearch) : undefined,
    nextUrl: extractNextUrl(feed?.link ?? []),
  };
}

function parseEntry(e: Record<string, unknown>, catalogId: string): OpdsEntry {
  const links: Record<string, unknown>[] = Array.isArray(e.link) ? e.link : e.link ? [e.link as Record<string, unknown>] : [];

  const coverUrl = findLinkHref(links, 'http://opds-spec.org/image')
    ?? findLinkHref(links, 'http://opds-spec.org/cover')
    ?? findLinkHrefByType(links, 'image/');

  const downloadLink = findDownloadLink(links);

  const authors: Record<string, unknown>[] = Array.isArray(e.author) ? e.author : e.author ? [e.author as Record<string, unknown>] : [];
  const authorName = authors.map((a) => extractText(a.name)).filter(Boolean).join(', ');

  const categories: Record<string, unknown>[] = Array.isArray(e.category) ? e.category : e.category ? [e.category as Record<string, unknown>] : [];
  const cats = categories.map((c) => extractText(c['@_label'] ?? c['@_term'])).filter(Boolean) as string[];

  return {
    id: extractText(e.id) ?? String(Math.random()),
    title: extractText(e.title) ?? 'Unknown',
    author: authorName || undefined,
    summary: extractText(e.summary ?? e.content) ?? undefined,
    coverUrl: coverUrl ?? undefined,
    downloadUrl: downloadLink?.href ?? undefined,
    downloadFormat: downloadLink?.type ?? undefined,
    language: extractText(e['dc:language'] ?? e.language) ?? undefined,
    published: extractText(e.published ?? e.updated) ?? undefined,
    categories: cats.length ? cats : undefined,
    catalogId,
  };
}

function findLinkHref(links: Record<string, unknown>[], rel: string): string | null {
  const link = links.find((l) => String(l['@_rel'] ?? '').includes(rel));
  return link ? (link['@_href'] as string) : null;
}

function findLinkHrefByType(links: Record<string, unknown>[], typePrefix: string): string | null {
  const link = links.find((l) => String(l['@_type'] ?? '').startsWith(typePrefix));
  return link ? (link['@_href'] as string) : null;
}

function findDownloadLink(links: Record<string, unknown>[]): { href: string; type: string } | null {
  const epubLink = links.find((l) => {
    const type = String(l['@_type'] ?? '');
    const rel = String(l['@_rel'] ?? '');
    return type.includes('epub') || rel.includes('acquisition');
  });
  if (epubLink) {
    return { href: epubLink['@_href'] as string, type: epubLink['@_type'] as string };
  }
  const acquisitionLink = links.find((l) => String(l['@_rel'] ?? '').includes('acquisition'));
  if (acquisitionLink) {
    return { href: acquisitionLink['@_href'] as string, type: acquisitionLink['@_type'] as string ?? '' };
  }
  return null;
}

function extractNextUrl(links: Record<string, unknown>[]): string | undefined {
  const next = links.find((l) => String(l['@_rel'] ?? '') === 'next');
  return next ? (next['@_href'] as string) : undefined;
}

function extractText(value: unknown): string | undefined {
  if (!value) return undefined;
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return String(value);
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    return (obj['#text'] as string)?.trim() ?? String(Object.values(obj)[0] ?? '').trim() || undefined;
  }
  return undefined;
}
