import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const siteConfig = JSON.parse(
  readFileSync(new URL('./src/config/site.config.json', import.meta.url), 'utf8')
);

const base = siteConfig.basePath && siteConfig.basePath !== '/'
  ? siteConfig.basePath.replace(/\/+$/, '')
  : '/';

function loadGuideDates() {
  const map = new Map();
  let latest = siteConfig.siteLastmod || '2026-12-26T00:00:00.000Z';
  try {
    const dir = new URL('./src/content/guides/', import.meta.url);
    for (const file of readdirSync(dir)) {
      if (!file.endsWith('.md')) continue;
      const raw = readFileSync(new URL(file, dir), 'utf8');
      const fm = raw.startsWith('---') ? raw.split('---')[1] || '' : '';
      const up = fm.match(/updatedDate:\s*["']?(\d{4}-\d{2}-\d{2})/);
      const pub = fm.match(/publishDate:\s*["']?(\d{4}-\d{2}-\d{2})/);
      const d = (up && up[1]) || (pub && pub[1]);
      if (d) {
        const iso = `${d}T00:00:00.000Z`;
        map.set(file.replace(/\.md$/, ''), iso);
        if (iso > latest) latest = iso;
      }
    }
  } catch {}
  return { map, latest };
}

const { map: guideDates, latest: latestSiteDate } = loadGuideDates();
const staticLastmod = siteConfig.siteLastmod || '2026-12-26T00:00:00.000Z';

function rehypePrefixBase() {
  return (tree) => {
    if (!base || base === '/') return;
    const walk = (node) => {
      if (node && node.type === 'element') {
        const attr = node.tagName === 'a' ? 'href' : (node.tagName === 'img' ? 'src' : '');
        if (attr && typeof node.properties?.[attr] === 'string') {
          const value = node.properties[attr];
          if (value.startsWith('/') && !value.startsWith('//') && !value.startsWith(base + '/') && value !== base) {
            node.properties[attr] = `${base}${value}`;
          }
        }
      }
      if (node && node.type === 'raw' && typeof node.value === 'string') {
        node.value = node.value.replace(new RegExp(`(href|src)="(/(?!/|${base.slice(1)}/)[^"]+)"`, 'g'), `$1="${base}$2"`);
      }
      if (Array.isArray(node?.children)) node.children.forEach(walk);
    };
    walk(tree);
  };
}

export default defineConfig({
  site: siteConfig.siteUrl,
  base,
  trailingSlash: 'always',
  markdown: {
    rehypePlugins: [rehypePrefixBase],
  },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404/') && !page.endsWith('/404'),
      serialize(item) {
        const m = item.url.match(/\/guides\/([^/]+)\/?$/);
        if (m && guideDates.has(m[1])) {
          item.lastmod = guideDates.get(m[1]);
        } else if (/\/guides\/?$/.test(item.url) || item.url.endsWith(`${base === '/' ? '' : base}/`)) {
          item.lastmod = latestSiteDate;
        } else {
          item.lastmod = staticLastmod;
        }
        return item;
      },
    }),
  ],
});
