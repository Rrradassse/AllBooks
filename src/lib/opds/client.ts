import * as FileSystem from 'expo-file-system';
import { OpdsFeed, OpdsEntry, OpdsCatalog } from '../../types';
import { parseOpdsFeed } from './parser';

const TIMEOUT_MS = 15_000;

export async function fetchOpdsFeed(url: string, catalogId: string): Promise<OpdsFeed> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/atom+xml, application/xml, text/xml' },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const xml = await response.text();
    return parseOpdsFeed(xml, catalogId);
  } finally {
    clearTimeout(timer);
  }
}

export async function searchAllCatalogs(
  catalogs: OpdsCatalog[],
  query: string
): Promise<OpdsEntry[]> {
  const results = await Promise.allSettled(
    catalogs.map((cat) => searchCatalog(cat, query))
  );
  return results
    .filter((r): r is PromiseFulfilledResult<OpdsEntry[]> => r.status === 'fulfilled')
    .flatMap((r) => r.value);
}

export async function searchCatalog(catalog: OpdsCatalog, query: string): Promise<OpdsEntry[]> {
  const searchUrl = buildSearchUrl(catalog.url, query);
  try {
    const feed = await fetchOpdsFeed(searchUrl, catalog.id);
    return feed.entries;
  } catch {
    return [];
  }
}

function buildSearchUrl(baseUrl: string, query: string): string {
  const encoded = encodeURIComponent(query);
  // Most OPDS catalogs support ?q= or ?search=
  const separator = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${separator}q=${encoded}`;
}

export async function downloadEpub(
  entry: OpdsEntry,
  destDir: string,
  onProgress?: (progress: number) => void
): Promise<string> {
  if (!entry.downloadUrl) throw new Error('No download URL available');

  const filename = sanitizeFilename(`${entry.author ?? ''} - ${entry.title}.epub`);
  const destPath = `${destDir}${filename}`;

  const callback = onProgress
    ? ({ totalBytesWritten, totalBytesExpectedToWrite }: FileSystem.DownloadProgressData) => {
        if (totalBytesExpectedToWrite > 0) {
          onProgress(totalBytesWritten / totalBytesExpectedToWrite);
        }
      }
    : undefined;

  const downloadResumable = FileSystem.createDownloadResumable(
    entry.downloadUrl,
    destPath,
    { headers: { Accept: 'application/epub+zip' } },
    callback
  );

  const result = await downloadResumable.downloadAsync();
  if (!result?.uri) throw new Error('Download failed');
  return result.uri;
}

function sanitizeFilename(name: string): string {
  return name.replace(/[/\\?%*:|"<>]/g, '-').replace(/\s+/g, '_').slice(0, 200);
}
