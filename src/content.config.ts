import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

export const collections = {
  notes: defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/notes' }),
    schema: z.object({
      title: z.string(),
      description: z.string().optional(),
      /** 写作日期，决定排序与 RSS 时间 */
      date: z.coerce.date(),
      /** 修订日期，文章页会显示「更新于」 */
      updated: z.coerce.date().optional(),
      /** 归入哪个分类，左侧与文末导航按它分组 */
      category: z.string().default('随手记'),
      tags: z.array(z.string()).default([]),
      /** draft: true 只在本地 dev 可见，构建时会被剔除 */
      draft: z.boolean().default(false),
      /** featured: true 会出现在首页「精选」 */
      featured: z.boolean().default(false),
    }),
  }),
};