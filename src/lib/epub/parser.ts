import * as FileSystem from 'expo-file-system';
import { XMLParser } from 'fast-xml-parser';
import { Book } from '../../types';
import { generateId } from '../utils';

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });

export interface EpubMetadata {
  title: string;
  author: string;
  description?: string;
  language?: string;
  publisher?: string;
  publishDate?: string;
  identifier?: string;
  coverBase64?: string;
}

export async function parseEpubMetadata(filePath: string): Promise<EpubMetadata> {
  try {
    // Read the EPUB as base64 and extract OPF via JSZip logic
    // Since we can't use JSZip in native context without WebView,
    // we use a lightweight approach: read ZIP local file headers to find OPF
    const base64 = await FileSystem.readAsStringAsync(filePath, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // Extract metadata from the epub using manual ZIP parsing
    return await extractMetadataFromBase64(base64);
  } catch {
    // Fallback: infer title from filename
    const filename = filePath.split('/').pop()?.replace('.epub', '') ?? 'Unknown';
    return { title: filename, author: 'Unknown Author' };
  }
}

async function extractMetadataFromBase64(base64: string): Promise<EpubMetadata> {
  // Decode base64 to binary
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  // Find container.xml (EPUB 2/3) in ZIP
  const containerXml = findFileInZip(bytes, 'META-INF/container.xml');
  if (!containerXml) return { title: 'Unknown', author: 'Unknown Author' };

  const containerParsed = parser.parse(containerXml);
  const rootfile = containerParsed?.container?.rootfiles?.rootfile;
  const opfPath = rootfile?.['@_full-path'] || (Array.isArray(rootfile) ? rootfile[0]?.['@_full-path'] : null);

  if (!opfPath) return { title: 'Unknown', author: 'Unknown Author' };

  const opfXml = findFileInZip(bytes, opfPath);
  if (!opfXml) return { title: 'Unknown', author: 'Unknown Author' };

  return parseOpf(opfXml, bytes, opfPath);
}

function parseOpf(opfXml: string, zipBytes: Uint8Array, opfPath: string): EpubMetadata {
  const parsed = parser.parse(opfXml);
  const metadata = parsed?.package?.metadata || parsed?.['opf:package']?.['opf:metadata'] || {};
  const manifest = parsed?.package?.manifest || {};

  const title = extractText(metadata['dc:title'] ?? metadata['title'] ?? '');
  const author = extractText(metadata['dc:creator'] ?? metadata['creator'] ?? 'Unknown Author');
  const description = extractText(metadata['dc:description'] ?? metadata['description'] ?? undefined);
  const language = extractText(metadata['dc:language'] ?? metadata['language'] ?? undefined);
  const publisher = extractText(metadata['dc:publisher'] ?? metadata['publisher'] ?? undefined);
  const publishDate = extractText(metadata['dc:date'] ?? metadata['date'] ?? undefined);
  const identifier = extractText(metadata['dc:identifier'] ?? metadata['identifier'] ?? undefined);

  // Try to find cover image
  let coverBase64: string | undefined;
  try {
    const items: Array<Record<string, string>> = Array.isArray(manifest?.item)
      ? manifest.item
      : manifest?.item
      ? [manifest.item]
      : [];

    const coverItem = items.find(
      (i) => i['@_id'] === 'cover' || i['@_id'] === 'cover-image' || i['@_media-type']?.startsWith('image/')
    );

    if (coverItem?.['@_href']) {
      const opfDir = opfPath.split('/').slice(0, -1).join('/');
      const coverPath = opfDir ? `${opfDir}/${coverItem['@_href']}` : coverItem['@_href'];
      const coverBytes = findFileInZip(zipBytes, coverPath);
      if (coverBytes) {
        coverBase64 = btoa(coverBytes);
      }
    }
  } catch {
    // ignore cover extraction errors
  }

  return {
    title: title || 'Unknown',
    author: author || 'Unknown Author',
    description,
    language,
    publisher,
    publishDate,
    identifier,
    coverBase64,
  };
}

function extractText(value: unknown): string | undefined {
  if (!value) return undefined;
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (typeof value === 'object' && value !== null) {
    const obj = value as Record<string, unknown>;
    return (obj['#text'] as string) || (obj['_'] as string) || Object.values(obj)[0] as string;
  }
  return undefined;
}

// Minimal ZIP local file header parser to extract specific files
function findFileInZip(bytes: Uint8Array, filename: string): string | null {
  const target = filename.toLowerCase();
  let i = 0;
  while (i < bytes.length - 4) {
    // Local file header signature: 0x04034b50
    if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x03 && bytes[i + 3] === 0x04) {
      const compressionMethod = bytes[i + 8] | (bytes[i + 9] << 8);
      const compressedSize = readUint32(bytes, i + 18);
      const filenameLength = bytes[i + 26] | (bytes[i + 27] << 8);
      const extraLength = bytes[i + 28] | (bytes[i + 29] << 8);
      const headerSize = 30 + filenameLength + extraLength;

      const entryFilename = decodeURIComponent(
        Array.from(bytes.slice(i + 30, i + 30 + filenameLength))
          .map((b) => String.fromCharCode(b))
          .join('')
      ).toLowerCase();

      if (entryFilename === target) {
        const data = bytes.slice(i + headerSize, i + headerSize + compressedSize);
        if (compressionMethod === 0) {
          // Stored (no compression)
          return Array.from(data).map((b) => String.fromCharCode(b)).join('');
        }
        // For deflate-compressed files we return null (need JSZip for full support)
        return null;
      }
      i += headerSize + compressedSize;
    } else {
      i++;
    }
  }
  return null;
}

function readUint32(bytes: Uint8Array, offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24);
}

function atob(base64: string): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = '';
  let i = 0;
  const str = base64.replace(/[^A-Za-z0-9+/]/g, '');
  while (i < str.length) {
    const a = chars.indexOf(str[i++]);
    const b = chars.indexOf(str[i++]);
    const c = chars.indexOf(str[i++]);
    const d = chars.indexOf(str[i++]);
    result += String.fromCharCode((a << 2) | (b >> 4));
    if (c !== -1) result += String.fromCharCode(((b & 0xf) << 4) | (c >> 2));
    if (d !== -1) result += String.fromCharCode(((c & 0x2) << 6) | d);
  }
  return result;
}

function btoa(binary: string): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = '';
  let i = 0;
  while (i < binary.length) {
    const a = binary.charCodeAt(i++);
    const b = binary.charCodeAt(i++);
    const c = binary.charCodeAt(i++);
    result += chars[a >> 2];
    result += chars[((a & 3) << 4) | (b >> 4)];
    result += isNaN(b) ? '=' : chars[((b & 0xf) << 2) | (c >> 6)];
    result += isNaN(c) ? '=' : chars[c & 0x3f];
  }
  return result;
}

export async function createBookFromFile(filePath: string): Promise<Book> {
  const meta = await parseEpubMetadata(filePath);
  return {
    id: generateId(),
    title: meta.title,
    author: meta.author,
    description: meta.description,
    language: meta.language,
    publisher: meta.publisher,
    publishDate: meta.publishDate,
    identifier: meta.identifier,
    coverBase64: meta.coverBase64,
    localPath: filePath,
    status: 'to_read',
    collections: [],
    addedAt: new Date().toISOString(),
  };
}
