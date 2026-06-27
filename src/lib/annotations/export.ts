import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Book, Highlight, Bookmark, MarginNote } from '../../types';
import { formatDate } from '../utils';

export async function exportAnnotationsMarkdown(
  book: Book,
  highlights: Highlight[],
  bookmarks: Bookmark[],
  marginNotes: MarginNote[]
): Promise<void> {
  const lines: string[] = [
    `# Annotations — ${book.title}`,
    `**Author:** ${book.author}`,
    `**Exported:** ${formatDate(new Date().toISOString())}`,
    '',
  ];

  if (highlights.length > 0) {
    lines.push('## Highlights', '');
    const sorted = [...highlights].sort((a, b) => a.cfi.localeCompare(b.cfi));
    for (const h of sorted) {
      const cat = h.category ? ` _(${h.category})_` : '';
      lines.push(`> ${h.text}${cat}`);
      if (h.chapter) lines.push(`> *Chapter: ${h.chapter}*`);
      if (h.note) lines.push(`> **Note:** ${h.note}`);
      lines.push('');
    }
  }

  if (bookmarks.length > 0) {
    lines.push('## Bookmarks', '');
    for (const bm of bookmarks) {
      lines.push(`- ${bm.label || '(bookmark)'} — ${bm.chapter ?? ''} _(${formatDate(bm.createdAt)})_`);
    }
    lines.push('');
  }

  if (marginNotes.length > 0) {
    lines.push('## Notes', '');
    for (const n of marginNotes) {
      lines.push(`**${n.chapter ?? 'Note'}** _(${formatDate(n.createdAt)})_`);
      lines.push(n.text, '');
    }
  }

  const content = lines.join('\n');
  const filename = `${book.title.replace(/[^a-z0-9]/gi, '_')}_annotations.md`;
  const path = `${FileSystem.cacheDirectory}${filename}`;
  await FileSystem.writeAsStringAsync(path, content, { encoding: FileSystem.EncodingType.UTF8 });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(path, { mimeType: 'text/markdown', dialogTitle: 'Export Annotations' });
  }
}

export async function exportAnnotationsText(
  book: Book,
  highlights: Highlight[],
  bookmarks: Bookmark[],
  marginNotes: MarginNote[]
): Promise<string> {
  const lines: string[] = [
    `ANNOTATIONS — ${book.title} by ${book.author}`,
    `Exported: ${formatDate(new Date().toISOString())}`,
    '='.repeat(60),
    '',
  ];

  if (highlights.length > 0) {
    lines.push('HIGHLIGHTS', '-'.repeat(40));
    for (const h of highlights) {
      lines.push(`[${h.color.toUpperCase()}/${h.category}] "${h.text}"`);
      if (h.note) lines.push(`  Note: ${h.note}`);
      lines.push('');
    }
  }

  if (bookmarks.length > 0) {
    lines.push('BOOKMARKS', '-'.repeat(40));
    for (const bm of bookmarks) {
      lines.push(`• ${bm.label || bm.chapter || '(bookmark)'}`);
    }
    lines.push('');
  }

  if (marginNotes.length > 0) {
    lines.push('NOTES', '-'.repeat(40));
    for (const n of marginNotes) {
      lines.push(`[${n.chapter ?? ''}] ${n.text}`);
      lines.push('');
    }
  }

  return lines.join('\n');
}
