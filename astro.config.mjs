import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// 部署到 https://ljjer.github.io （GitHub Actions 会通过 SITE_URL 覆盖它）
const SITE = process.env.SITE_URL ?? 'https://ljjer.github.io';

export default defineConfig({
  site: SITE,
  integrations: [sitemap()],
  markdown: {
    // 亮/暗两套代码高亮，两种主题都输出成 CSS 变量，由样式表按 data-theme 切换
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
      defaultColor: false,
      wrap: true,
    },
  },
  build: { inlineStylesheets: 'auto' },
});