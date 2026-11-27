import { getCollection } from 'astro:content';

export interface NoteData {
  title: string;
  description?: string;
  date: Date;
  updated?: Date;
  category: string;
  tags: string[];
  draft: boolean;
  featured: boolean;
}

export interface Note {
  id: string;
  body?: string;
  data: NoteData;
}

const byDateDesc = (a: Note, b: Note) => b.data.date.valueOf() - a.data.date.valueOf();

/** 全部笔记，按日期倒序；草稿只在本地 dev 出现 */
export async function getNotes(): Promise<Note[]> {
  const all = (await getCollection('notes')) as unknown as Note[];
  return all.filter((n) => import.meta.env.DEV || !n.data.draft).sort(byDateDesc);
}

export interface CategoryGroup {
  name: string;
  items: Note[];
  count: number;
}

export function groupByCategory(notes: Note[]): CategoryGroup[] {
  const map = new Map<string, Note[]>();
  for (const note of notes) {
    const key = note.data.category || '随手记';
    const list = map.get(key) ?? [];
    list.push(note);
    map.set(key, list);
  }
  return [...map.entries()]
    .map(([name, items]) => ({ name, items, count: items.length }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));
}

export function tagCounts(notes: Note[]): { name: string; count: number }[] {
  const map = new Map<string, number>();
  for (const note of notes) {
    for (const tag of note.data.tags ?? []) map.set(tag, (map.get(tag) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));
}

/** 中文按字数估算，去掉代码块和 Markdown 符号 */
export function readingMinutes(body?: string): number {
  if (!body) return 1;
  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!?\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/[#>*_~|-]/g, ' ');
  return Math.max(1, Math.round(text.replace(/\s+/g, '').length / 380));
}

export function fmtDate(date: Date): string {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

export function fmtDateShort(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** 给分类名生成锚点 id：保留中文，去掉空白和标点 */
export function anchorId(name: string): string {
  return name
    .replace(/[\s/\\#?%&+.,:;'"!@$^*()\[\]{}|<>]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** 新一篇 / 旧一篇：按日期顺序前后串联 */
export function neighbours(notes: Note[], current: Note) {
  const index = notes.findIndex((n) => n.id === current.id);
  return {
    prev: index > 0 ? notes[index - 1] : undefined,
    next: index >= 0 && index < notes.length - 1 ? notes[index + 1] : undefined,
  };
}