import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE } from '../consts';
import { getNotes } from '../lib/notes';

export async function GET(context: APIContext) {
  const notes = await getNotes();

  return rss({
    title: SITE.title,
    description: SITE.description,
    site: context.site ?? 'https://example.com',
    items: notes.map((note) => ({
      title: note.data.title,
      pubDate: note.data.date,
      description: note.data.description ?? '',
      link: `/notes/${note.id}/`,
      categories: [note.data.category, ...note.data.tags],
    })),
    customData: '<language>zh-CN</language>',
  });
}