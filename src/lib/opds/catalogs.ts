import { OpdsCatalog } from '../../types';

export const BUILT_IN_CATALOGS: OpdsCatalog[] = [
  {
    id: 'gutenberg',
    name: 'Project Gutenberg',
    url: 'https://gutenberg.org/ebooks.opds/',
    description: 'Over 70,000 free ebooks — classics and public domain works',
    language: 'en',
    isBuiltIn: true,
  },
  {
    id: 'feedbooks',
    name: 'Feedbooks (Public Domain)',
    url: 'https://www.feedbooks.com/catalog.atom',
    description: 'Public domain books curated by Feedbooks',
    language: 'multi',
    isBuiltIn: true,
  },
  {
    id: 'gallica',
    name: 'Gallica / BnF',
    url: 'https://gallica.bnf.fr/opds',
    description: 'Bibliothèque nationale de France — millions of digitized documents',
    language: 'fr',
    isBuiltIn: true,
  },
  {
    id: 'standardebooks',
    name: 'Standard Ebooks',
    url: 'https://standardebooks.org/feeds/opds',
    description: 'Carefully typeset, beautifully formatted public domain ebooks',
    language: 'en',
    isBuiltIn: true,
  },
  {
    id: 'openlibrary',
    name: 'Open Library',
    url: 'https://openlibrary.org/catalog.opds',
    description: 'Internet Archive Open Library — millions of books',
    language: 'multi',
    isBuiltIn: true,
  },
  {
    id: 'bnr',
    name: 'Bibliothèque numérique romande',
    url: 'https://www.ebooks-bnr.com/opds/',
    description: 'Livres numériques en langue française gratuits',
    language: 'fr',
    isBuiltIn: true,
  },
];
