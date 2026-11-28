/**
 * 收件箱转换器
 * 把 inbox/ 里的 Word（.docx）、Markdown（.md）、纯文本（.txt）转成站内笔记。
 *
 * 用法：node scripts/inbox.mjs
 * 结果：写入 src/content/notes/<文件名>.md，原文件移到 inbox/已处理/
 */
import { mkdir, readdir, readFile, rename, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import mammoth from 'mammoth';
import TurndownService from 'turndown';
import turndownPluginGfm from 'turndown-plugin-gfm';

const ROOT = process.cwd();
const INBOX = path.join(ROOT, 'inbox');
const DONE = path.join(INBOX, '已处理');
const NOTES = path.join(ROOT, 'src', 'content', 'notes');
const IMAGES = path.join(ROOT, 'public', 'images');

const SUPPORTED = new Set(['.docx', '.md', '.markdown', '.txt']);

/** 说明文件、以及下划线/点开头的文件不参与转换 */
const IGNORED = /^(说明\.(txt|md)$|[._])/i;

const today = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD，本地时区

/** 文件名 → URL 用的 slug：去掉非法字符、空白变短横线 */
function slugify(name) {
  return name
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .toLowerCase();
}

/** YAML 字符串安全写法 */
function yamlStr(value) {
  const s = String(value ?? '').trim();
  if (!s) return "''";
  return `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function splitFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { meta: {}, body: text };

  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const at = line.indexOf(':');
    if (at === -1) continue;
    const key = line.slice(0, at).trim();
    let value = line.slice(at + 1).trim();
    if (/^\[.*\]$/.test(value)) {
      meta[key] = value
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean);
    } else {
      meta[key] = value.replace(/^['"]|['"]$/g, '');
    }
  }
  return { meta, body: text.slice(match[0].length) };
}

/** HTML 实体还原 */
function decodeEntities(text) {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

/**
 * Word 的表格没有表头单元格，GFM 规则匹配不上，会退化成原始 HTML。
 * 这里把第一个行当作表头，重写成标准 Markdown 表格。
 */
function tablesToMarkdown(markdown) {
  return markdown.replace(/<table>[\s\S]*?<\/table>/g, (block) => {
    const rows = [...block.matchAll(/<tr>([\s\S]*?)<\/tr>/g)]
      .map((row) =>
        [...row[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((cell) =>
          decodeEntities(cell[1].replace(/<[^>]+>/g, ' '))
            .replace(/\s+/g, ' ')
            .trim()
            .replace(/\|/g, '\\|'),
        ),
      )
      .filter((row) => row.length > 0);

    if (rows.length === 0) return block;

    const width = Math.max(...rows.map((row) => row.length));
    const pad = (row) => [...row, ...Array(width - row.length).fill('')];
    const head = pad(rows[0]);
    const body = rows.slice(1).map(pad);

    const lines = [
      `| ${head.join(' | ')} |`,
      `| ${head.map(() => '---').join(' | ')} |`,
      ...body.map((row) => `| ${row.join(' | ')} |`),
    ];
    return `\n\n${lines.join('\n')}\n\n`;
  });
}

/** 列表符号后统一成一个空格 */
function normalizeLists(markdown) {
  return markdown.replace(/^(\s*)([-*+])\s{2,}/gm, '$1$2 ');
}

/** 处理 Word：提取标题层级、表格、图片 */
async function convertDocx(file, slug) {
  const turndown = new TurndownService({
    headingStyle: 'atx',
    codeBlockStyle: 'fenced',
    bulletListMarker: '-',
    emDelimiter: '*',
  });
  turndown.use(turndownPluginGfm.gfm);

  const imageDir = path.join(IMAGES, slug);
  let imageCount = 0;
  let usedImages = false;

  const result = await mammoth.convertToHtml(
    { path: file },
    {
      convertImage: mammoth.images.imgElement(async (image) => {
        usedImages = true;
        imageCount += 1;
        const ext = (image.contentType || 'image/png').split('/')[1].replace('jpeg', 'jpg');
        await mkdir(imageDir, { recursive: true });
        const name = `img-${imageCount}.${ext}`;
        await writeFile(path.join(imageDir, name), await image.read('base64'), 'base64');
        return { src: `/images/${slug}/${name}`, alt: `图 ${imageCount}` };
      }),
    },
  );

  const html = result.value || '';
  const markdown = normalizeLists(tablesToMarkdown(turndown.turndown(html)));
  return { markdown, imageCount: usedImages ? imageCount : 0, warnings: result.messages ?? [] };
}

/** 挑出标题：frontmatter 有就用，否则第一个 # 标题，否则文件名 */
function pickTitle(meta, markdown, fallback) {
  if (meta.title) return { title: String(meta.title), body: markdown };
  const match = markdown.match(/^\s*#\s+(.+?)\s*$/m);
  if (match) {
    return {
      title: match[1].trim(),
      body: markdown.replace(match[0], '').replace(/^\s*\n/, ''),
    };
  }
  return { title: fallback, body: markdown };
}

function normalizeBody(text) {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * 结构体检：脚本只会机械转换，判断不了「这句其实是标题」。
 * 发现明显的结构异常就提醒人工看一眼，避免转出一坨没人看的东西。
 */
function structureCheck(markdown) {
  const problems = [];

  const headings = [...markdown.matchAll(/^#{1,6}\s+\S/gm)].length;
  const orderedItems = [...markdown.matchAll(/^\s*\d+[.)]\s+/gm)].length;
  const bulletItems = [...markdown.matchAll(/^\s*[-*+]\s+/gm)].length;
  const boldOnlyLines = markdown
    .split('\n')
    .filter((line) => /^\s*\*\*[^*]+\*\*\s*$/.test(line)).length;

  // 一长串编号，但几乎没有标题：典型是「用编号+加粗当标题」
  if (orderedItems >= 6 && headings <= 1) {
    problems.push(
      `正文里有 ${orderedItems} 个编号条目，但只有 ${headings} 个标题——像是把标题写成编号列表了`,
    );
  }

  // 大量独立的加粗行，通常是本该做成标题的地方
  if (boldOnlyLines >= 4) {
    problems.push(`有 ${boldOnlyLines} 行是"整行加粗"，很可能本该是小标题`);
  }

  // 连续标题中间没有内容（空章节）
  if (/^#{1,6}\s.*\n(?:#{1,6}\s)/m.test(markdown)) {
    problems.push('出现了空章节（两个标题紧挨着，中间没内容）');
  }

  // 内容太短
  const plain = markdown.replace(/[#>*_`\-\[\]()!|\s]/g, '');
  if (plain.length > 0 && plain.length < 80) {
    problems.push(`正文只有 ${plain.length} 个字，可能转换丢了内容`);
  }

  if (bulletItems + orderedItems === 0 && headings === 0) {
    problems.push('没有识别出任何标题或列表，整篇是一段连贯文本');
  }

  return problems;
}

/** 把体检结果打到控制台 */
function reportStructure(file, markdown) {
  const problems = structureCheck(normalizeBody(markdown));
  if (problems.length === 0) return;
  console.log('  ⚠ 这篇的结构可能有问题：');
  for (const item of problems) console.log(`     · ${item}`);
  console.log('     → 可以让 AI 帮着重排，或在 Word 里改用「标题 1/2」样式后重新转一次。');
}

async function uniqueTarget(slug) {
  let candidate = slug;
  let n = 2;
  while (true) {
    const target = path.join(NOTES, `${candidate}.md`);
    try {
      await stat(target);
      candidate = `${slug}-${n++}`;
    } catch {
      return { slug: candidate, target };
    }
  }
}

async function moveToDone(file, name) {
  await mkdir(DONE, { recursive: true });
  const target = path.join(DONE, name);
  try {
    await stat(target);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    await rename(file, path.join(DONE, `${stamp}_${name}`));
  } catch {
    await rename(file, target);
  }
}

async function main() {
  await mkdir(INBOX, { recursive: true });
  await mkdir(NOTES, { recursive: true });

  const entries = await readdir(INBOX, { withFileTypes: true });
  const files = entries
    .filter((e) => e.isFile() && SUPPORTED.has(path.extname(e.name).toLowerCase()))
    .filter((e) => !IGNORED.test(e.name))
    .map((e) => path.join(INBOX, e.name))
    .sort();

  if (files.length === 0) {
    console.log('inbox 里没有可处理的文件。');
    console.log('把 Word / .md / .txt 放进 F:\\笔记\\inbox 再运行本脚本。');
    return;
  }

  let ok = 0;
  let failed = 0;

  for (const file of files) {
    const name = path.basename(file);
    const stem = name.replace(/\.[^.]+$/, '');
    const ext = path.extname(name).toLowerCase();

    try {
      let markdown = '';
      let imageCount = 0;
      let fixedSlug = null;

      if (ext === '.docx') {
        // 先定 slug 再转换，图片才能落到对应目录
        const reserved = await uniqueTarget(slugify(stem) || 'note');
        fixedSlug = reserved.slug;
        const converted = await convertDocx(file, fixedSlug);
        markdown = converted.markdown;
        imageCount = converted.imageCount;
      } else if (ext === '.md' || ext === '.markdown' || ext === '.txt') {
        const raw = await readFile(file, 'utf8');
        const { meta, body } = splitFrontmatter(raw);
        const picked = pickTitle(meta, body, stem);
        const target = await uniqueTarget(slugify(stem) || 'note');
        const tags = Array.isArray(meta.tags) ? meta.tags : [];
        const frontmatter = [
          '---',
          `title: ${yamlStr(picked.title)}`,
          ...(meta.description ? [`description: ${yamlStr(meta.description)}`] : []),
          `date: ${/^\d{4}-\d{2}-\d{2}$/.test(meta.date || '') ? meta.date : today()}`,
          `category: ${yamlStr(meta.category || '随笔')}`,
          `tags: [${tags.join(', ')}]`,
          ...(meta.featured === 'true' ? ['featured: true'] : []),
          ...(meta.draft === 'true' ? ['draft: true'] : []),
          '---',
        ].join('\n');

        await writeFile(target.target, `${frontmatter}\n\n${normalizeBody(picked.body)}\n`, 'utf8');
        await moveToDone(file, name);
        console.log(`✓ ${name}\n  → src/content/notes/${target.slug}.md`);
        reportStructure(file, picked.body);
        ok += 1;
        continue;
      } else {
        throw new Error(`不支持的类型：${ext}`);
      }

      const { meta, body } = splitFrontmatter(markdown);
      const picked = pickTitle(meta, body, stem);
      const slug = fixedSlug ?? (await uniqueTarget(slugify(stem) || 'note')).slug;
      const target = path.join(NOTES, `${slug}.md`);

      const frontmatter = [
        '---',
        `title: ${yamlStr(picked.title)}`,
        ...(meta.description ? [`description: ${yamlStr(meta.description)}`] : []),
        `date: ${/^\d{4}-\d{2}-\d{2}$/.test(meta.date || '') ? meta.date : today()}`,
        `category: ${yamlStr(meta.category || '随笔')}`,
        `tags: []`,
        '---',
      ].join('\n');

      await writeFile(target, `${frontmatter}\n\n${normalizeBody(picked.body)}\n`, 'utf8');
      await moveToDone(file, name);
      console.log(
        `✓ ${name}\n  → src/content/notes/${slug}.md${imageCount ? `（含 ${imageCount} 张图片）` : ''}`,
      );
      reportStructure(file, picked.body);
      ok += 1;
    } catch (error) {
      failed += 1;
      console.error(`✗ ${name} 转换失败：${error.message}`);
    }
  }

  console.log(`\n完成：${ok} 篇成功${failed ? `，${failed} 篇失败` : ''}。`);
  if (failed > 0) {
    process.exitCode = 1;
    console.log('有文件没转成功，先处理上面标 ✗ 的问题。');
    return;
  }
  if (ok > 0) {
    console.log('原文件已移到 inbox/已处理/。');
    console.log('下一步：打开预览看效果，确认后运行「发布.cmd」。');
  }
}

main().catch((error) => {
  console.error('脚本出错：', error);
  process.exitCode = 1;
});