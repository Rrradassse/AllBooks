const BASE_URL = 'https://en.wiktionary.org/api/rest_v1/page/definition';

export interface WordDefinition {
  word: string;
  language: string;
  definitions: {
    partOfSpeech: string;
    definitions: string[];
    examples?: string[];
  }[];
}

const cache = new Map<string, WordDefinition | null>();

export async function lookupWord(word: string, lang = 'en'): Promise<WordDefinition | null> {
  const key = `${lang}:${word.toLowerCase()}`;
  if (cache.has(key)) return cache.get(key) ?? null;

  try {
    const response = await fetch(`${BASE_URL}/${encodeURIComponent(word)}`, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      cache.set(key, null);
      return null;
    }
    const data: Record<string, unknown> = await response.json();
    const langData = (data[lang] ?? data['en'] ?? Object.values(data)[0]) as Array<Record<string, unknown>>;

    if (!Array.isArray(langData)) {
      cache.set(key, null);
      return null;
    }

    const result: WordDefinition = {
      word,
      language: lang,
      definitions: langData.map((entry) => ({
        partOfSpeech: String(entry.partOfSpeech ?? ''),
        definitions: (entry.definitions as Array<{ definition: string; examples?: string[] }>)
          ?.slice(0, 3)
          .map((d) => stripHtml(d.definition)) ?? [],
        examples: (entry.definitions as Array<{ definition: string; examples?: string[] }>)
          ?.flatMap((d) => (d.examples ?? []).map(stripHtml))
          .slice(0, 2),
      })).filter((e) => e.definitions.length > 0),
    };

    cache.set(key, result);
    return result;
  } catch {
    cache.set(key, null);
    return null;
  }
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
}

export function clearDictionaryCache(): void {
  cache.clear();
}
